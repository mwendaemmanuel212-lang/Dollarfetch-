
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";

const allowedPackages = [0.76, 1.00, 1.50, 2.00, 5.00, 7.00];

export async function POST(request: NextRequest) {
  let admin: any = null;
  let passId: string | null = null;

  try {
    // Validate login session.
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Please log in again." },
        { status: 401 }
      );
    }

    // Validate selected package.
    const body = await request.json();
    const amount = Number(body.package_usd);

    if (!allowedPackages.includes(amount)) {
      return NextResponse.json(
        { success: false, error: "Invalid proxy package." },
        { status: 400 }
      );
    }

    // Supabase configuration.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new Error("Supabase server configuration is missing.");
    }

    // Verify the authenticated member.
    const authClient = createClient(supabaseUrl, anonKey);

    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { success: false, error: "Invalid login session." },
        { status: 401 }
      );
    }

    admin = createClient<any>(supabaseUrl, serviceKey);

    // Read credentials from Cloudflare Worker bindings.
    let apiKey: string | undefined;
    let shopId: string | undefined;

    try {
      const cloudflareContext =
        await getCloudflareContext({ async: true });

      const bindings = cloudflareContext.env as Record<
        string,
        unknown
      >;

      const key = bindings.BLUPAY_API_KEY;
      const shop = bindings.BLUPAY_SHOP_ID;

      if (typeof key === "string" && key.trim()) {
        apiKey = key.trim();
      }

      if (typeof shop === "string" && shop.trim()) {
        shopId = shop.trim();
      }
    } catch (contextError) {
      console.error(
        "Could not read Cloudflare Worker context:",
        contextError
      );
    }

    // Fallback to process environment variables.
    apiKey = apiKey || process.env.BLUPAY_API_KEY?.trim();
    shopId = shopId || process.env.BLUPAY_SHOP_ID?.trim();

    if (!apiKey || !shopId) {
      throw new Error(
        `BluPay credentials unavailable. API key: ${!!apiKey}, Shop ID: ${!!shopId}`
      );
    }

    // Create proxy access pass.
    const { data: pass, error: passError } = await admin
      .from("task_access_passes")
      .insert({
        user_id: authData.user.id,
        package_usd: amount,
        amount_kes: null,
        status: "pending"
      })
      .select("id")
      .single();

    if (passError || !pass) {
      throw new Error(
        passError?.message || "Could not create access pass."
      );
    }

    passId = pass.id;

    // Record BluPay proxy order.
    const { error: orderError } = await admin
      .from("blupay_proxy_orders")
      .insert({
        user_id: authData.user.id,
        task_access_pass_id: pass.id,
        package_usd: amount,
        currency_amount: amount.toFixed(2),
        currency_symbol: "USD",
        status: "pending"
      });

    if (orderError) {
      throw new Error(orderError.message);
    }

    // Create BluPay invoice.
    let invoiceResponse: Response;

    try {
      invoiceResponse = await fetch(
        "https://blupay.me/api/v1/invoices/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": apiKey,
            "Idempotency-Key": pass.id
          },
          body: JSON.stringify({
            currencyAmount: amount.toFixed(2),
            currencySymbol: "USD",
            shopId,
            orderId: pass.id,
            orderDescription: `GigNest Proxy Plan $${amount.toFixed(2)}`,
            customerEmail: authData.user.email,
            redirectUrl:
              "https://gignest.bwk.workers.dev/dashboard",
            webhookUrl:
              "https://gignest.bwk.workers.dev/api/blupay/webhook",
            timeForPayment: 60
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(20000)
        }
      );
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error(
          "BluPay did not respond within 20 seconds. Please try again later."
        );
      }

      throw new Error(
        error instanceof Error
          ? `Could not contact BluPay: ${error.message}`
          : "Could not contact BluPay."
      );
    }

    const responseText = await invoiceResponse.text();
    let invoiceResult: any;

    try {
      invoiceResult = JSON.parse(responseText);
    } catch {
      throw new Error(
        `BluPay returned an invalid response (HTTP ${invoiceResponse.status}).`
      );
    }

    if (!invoiceResponse.ok || invoiceResult.error) {
      throw new Error(
        invoiceResult.message?.message ||
        invoiceResult.message ||
        `BluPay rejected the request (HTTP ${invoiceResponse.status}).`
      );
    }

    const invoice = invoiceResult.message;

    if (!invoice?.link || !invoice?.paymentUrl) {
      throw new Error("BluPay did not return a valid payment link.");
    }

    // Save invoice details.
    const { error: updateError } = await admin
      .from("blupay_proxy_orders")
      .update({
        invoice_link: invoice.link,
        payment_url: invoice.paymentUrl
      })
      .eq("task_access_pass_id", pass.id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return NextResponse.json({
      success: true,
      paymentUrl: invoice.paymentUrl,
      invoiceLink: invoice.link
    });

  } catch (error) {
    console.error("BluPay invoice error:", error);

    if (admin && passId) {
      await admin
        .from("blupay_proxy_orders")
        .update({ status: "failed" })
        .eq("task_access_pass_id", passId)
        .eq("status", "pending");

      await admin
        .from("task_access_passes")
        .update({ status: "failed" })
        .eq("id", passId)
        .eq("status", "pending");
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Could not create BluPay invoice."
      },
      { status: 500 }
    );
  }
        }
