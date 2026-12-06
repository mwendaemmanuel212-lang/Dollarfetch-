
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getPayPalToken(clientId: string, secret: string) {
  const response = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(clientId + ":" + secret),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error("PayPal authentication failed.");
  }
  return data.access_token as string;
}

export async function POST(request: NextRequest) {
  try {
    const bearer = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "").trim();

    if (!bearer) {
      return NextResponse.json(
        { success: false, error: "Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const orderId = String(body.orderId || "").trim();

    if (!orderId || orderId.length > 100) {
      return NextResponse.json(
        { success: false, error: "Invalid PayPal order." },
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
      await auth.auth.getUser(bearer);

    if (authError || !authData.user) {
      return NextResponse.json(
        { success: false, error: "Invalid login session." },
        { status: 401 }
      );
    }

    const admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    const { data: orderRow, error: rowError } = await admin
      .from("paypal_proxy_orders")
      .select("id,user_id,task_access_pass_id,paypal_order_id,package_usd,status,capture_id")
      .eq("paypal_order_id", orderId)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (rowError || !orderRow) {
      return NextResponse.json(
        { success: false, error: "PayPal order was not found for this account." },
        { status: 404 }
      );
    }

    const { data: pass, error: passError } = await admin
      .from("task_access_passes")
      .select("id,user_id,package_usd,status")
      .eq("id", orderRow.task_access_pass_id)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (
      passError ||
      !pass ||
      Number(pass.package_usd) !== Number(orderRow.package_usd)
    ) {
      throw new Error("The proxy pass does not match this PayPal order.");
    }

    if (orderRow.status === "paid" && pass.status === "active") {
      return NextResponse.json({ success: true, activated: true });
    }

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;

    const clientId = String(env.PAYPAL_CLIENT_ID || "").trim();
    const secret = String(env.PAYPAL_CLIENT_SECRET || "").trim();
    const mode = String(env.PAYPAL_MODE || "").trim().toLowerCase();

    if (!clientId || !secret || mode !== "live") {
      throw new Error("PayPal Live credentials are not configured.");
    }

    const accessToken = await getPayPalToken(clientId, secret);
    const apiBase = "https://api-m.paypal.com";

    const orderResponse = await fetch(
      `${apiBase}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
      {
        headers: { Authorization: "Bearer " + accessToken },
        cache: "no-store",
      }
    );

    const paypalOrder = await orderResponse.json();

    if (!orderResponse.ok) {
      throw new Error("Could not verify the PayPal order.");
    }

    const unit = paypalOrder.purchase_units?.[0];
    const expectedAmount = Number(orderRow.package_usd).toFixed(2);

    if (
      !unit ||
      unit.reference_id !== pass.id ||
      unit.custom_id !== pass.id ||
      unit.amount?.currency_code !== "USD" ||
      unit.amount?.value !== expectedAmount
    ) {
      throw new Error("PayPal order details do not match this proxy package.");
    }

    let completedOrder = paypalOrder;

    if (paypalOrder.status === "APPROVED") {
      const captureResponse = await fetch(
        `${apiBase}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + accessToken,
            "Content-Type": "application/json",
          },
          body: "{}",
          cache: "no-store",
        }
      );

      completedOrder = await captureResponse.json();

      if (!captureResponse.ok) {
        throw new Error(
          completedOrder.message || "PayPal could not capture the payment."
        );
      }
    }

    if (completedOrder.status !== "COMPLETED") {
      throw new Error("PayPal payment is not completed.");
    }

    const capture =
      completedOrder.purchase_units?.[0]?.payments?.captures?.find(
        (item: any) => item.status === "COMPLETED"
      );

    if (
      !capture ||
      capture.amount?.currency_code !== "USD" ||
      capture.amount?.value !== expectedAmount
    ) {
      throw new Error(
        "A completed PayPal capture for the exact amount was not found."
      );
    }

    const { error: paidError } = await admin
      .from("paypal_proxy_orders")
      .update({
        status: "paid",
        capture_id: capture.id,
        paid_at: new Date().toISOString(),
      })
      .eq("id", orderRow.id)
      .eq("user_id", authData.user.id);

    if (paidError) throw paidError;

    const { data: activatedPass, error: activateError } = await admin
      .from("task_access_passes")
      .update({
        status: "active",
        activated_at: new Date().toISOString(),
      })
      .eq("id", pass.id)
      .eq("user_id", authData.user.id)
      .select("id")
      .maybeSingle();

    if (activateError || !activatedPass) {
      throw new Error(
        activateError?.message ||
        "Payment was captured, but pass activation needs a retry."
      );
    }

    return NextResponse.json({ success: true, activated: true });
  } catch (error) {
    console.error("PayPal capture order error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Could not verify PayPal payment.",
      },
      { status: 500 }
    );
  }
      }
    
