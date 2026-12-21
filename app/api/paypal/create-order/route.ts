
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedPackages = [0.76, 1, 1.5, 2, 5, 7, 8, 9, 10, 15];

async function getPayPalToken(clientId: string, secret: string) {
  const response = await fetch(
    "https://api-m.paypal.com/v1/oauth2/token",
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + btoa(clientId + ":" + secret),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error("PayPal authentication failed.");
  }

  return data.access_token as string;
}

export async function POST(request: NextRequest) {
  let admin: any = null;
  let passId: string | null = null;
  let orderRowId: string | null = null;

  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "").trim();

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const amount = Number(body.package_usd);

    if (!allowedPackages.includes(amount)) {
      return NextResponse.json(
        { success: false, error: "Invalid proxy package." },
        { status: 400 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!url || !anon || !service) {
      throw new Error("Supabase configuration is missing.");
    }

    const auth = createClient(url, anon, {
      auth: { persistSession: false },
    });

    const { data: authData, error: authError } =
      await auth.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { success: false, error: "Invalid login session." },
        { status: 401 }
      );
    }

    admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;

    const clientId = String(env.PAYPAL_CLIENT_ID || "").trim();
    const secret = String(env.PAYPAL_CLIENT_SECRET || "").trim();
    const mode = String(env.PAYPAL_MODE || "").trim().toLowerCase();

    if (!clientId || !secret || mode !== "live") {
      throw new Error("PayPal Live credentials are not configured.");
    }

    const { data: pass, error: passError } = await admin
      .from("task_access_passes")
      .insert({
        user_id: authData.user.id,
        package_usd: amount,
        amount_kes: null,
        status: "pending",
      })
      .select("id")
      .single();

    if (passError || !pass) {
      throw new Error(passError?.message || "Could not create proxy pass.");
    }

    passId = pass.id;

    const { data: orderRow, error: rowError } = await admin
      .from("paypal_proxy_orders")
      .insert({
        user_id: authData.user.id,
        task_access_pass_id: pass.id,
        package_usd: amount,
        currency_symbol: "USD",
        status: "pending",
      })
      .select("id")
      .single();

    if (rowError || !orderRow) {
      throw new Error(rowError?.message || "Could not record PayPal order.");
    }

    orderRowId = orderRow.id;

    const accessToken = await getPayPalToken(clientId, secret);

    const paypalResponse = await fetch(
      "https://api-m.paypal.com/v2/checkout/orders",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
          "PayPal-Request-Id": pass.id,
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [{
            reference_id: pass.id,
            custom_id: pass.id,
            description: `GigNest proxy plan $${amount.toFixed(2)}`,
            amount: {
              currency_code: "USD",
              value: amount.toFixed(2),
            },
          }],
          application_context: {
            brand_name: "GigNest",
            user_action: "PAY_NOW",
            return_url:
              "https://gignest.bwk.workers.dev/dashboard?paypal=return",
            cancel_url:
              "https://gignest.bwk.workers.dev/dashboard?paypal=cancel",
          },
        }),
        cache: "no-store",
      }
    );

    const paypalOrder = await paypalResponse.json();

    if (!paypalResponse.ok || !paypalOrder.id) {
      throw new Error(
        paypalOrder.message || "PayPal could not create the order."
      );
    }

    const approvalUrl = paypalOrder.links?.find(
      (link: any) => link.rel === "approve"
    )?.href;

    if (!approvalUrl || !approvalUrl.startsWith("https://")) {
      throw new Error("PayPal approval link was not returned.");
    }

    const { error: updateError } = await admin
      .from("paypal_proxy_orders")
      .update({ paypal_order_id: paypalOrder.id })
      .eq("id", orderRow.id);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      approvalUrl,
      orderId: paypalOrder.id,
    });

  } catch (error) {
    console.error("PayPal create order error:", error);

    if (admin && orderRowId) {
      await admin.from("paypal_proxy_orders")
        .update({ status: "failed" })
        .eq("id", orderRowId)
        .eq("status", "pending");
    }

    if (admin && passId) {
      await admin.from("task_access_passes")
        .update({ status: "failed" })
        .eq("id", passId)
        .eq("status", "pending");
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Could not start PayPal checkout.",
      },
      { status: 500 }
    );
  }
    }
  
