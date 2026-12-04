
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";

function verifySignature(
  timestamp: string,
  rawBody: Buffer,
  signature: string,
  secret: string
): boolean {
  const expected = createHmac("sha256", secret)
    .update(timestamp, "utf8")
    .update(rawBody)
    .digest("hex");

  if (!/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(signature, "hex")
  );
}

export async function POST(request: NextRequest) {
  let admin: ReturnType<typeof createClient> | null = null;
  let eventId = "";

  try {
    const { env } = await getCloudflareContext();

    const secret = env.BLUPAY_WEBHOOK_SECRET;
    const apiKey = env.BLUPAY_API_KEY;

    if (!secret || !apiKey) {
      throw new Error("BluPay webhook configuration is missing.");
    }

    const timestamp = request.headers.get("X-BluPay-Timestamp") || "";
    const signature = request.headers.get("X-BluPay-Signature") || "";
    const headerEventId = request.headers.get("X-BluPay-Event-Id") || "";

    const timestampNumber = Number(timestamp);

    if (
      !timestamp ||
      !signature ||
      !headerEventId ||
      !Number.isFinite(timestampNumber) ||
      Math.abs(Date.now() - timestampNumber) > 5 * 60 * 1000
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired webhook." },
        { status: 401 }
      );
    }

    const rawBody = Buffer.from(await request.arrayBuffer());

    if (!verifySignature(timestamp, rawBody, signature, secret)) {
      return NextResponse.json(
        { success: false, error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody.toString("utf8"));

    eventId = String(payload.event_id || "");
    const eventType = String(payload.event_type || "");
    const data = payload.data || {};
    const invoiceLink = String(data.invoice_link || "");

    if (!eventId || eventId !== headerEventId) {
      return NextResponse.json(
        { success: false, error: "Event ID mismatch." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Supabase server configuration is missing.");
    }

    admin = createClient(supabaseUrl, serviceKey);

    // Save the webhook event and prevent duplicate fulfilment.
    const { error: insertError } = await admin
      .from("blupay_webhook_events")
      .insert({
        event_id: eventId,
        event_type: eventType,
        invoice_link: invoiceLink || null,
        processing_status: "received"
      });

    if (insertError && insertError.code !== "23505") {
      throw new Error(insertError.message);
    }

    if (insertError?.code === "23505") {
      const { data: existing, error: existingError } = await admin
        .from("blupay_webhook_events")
        .select("processing_status")
        .eq("event_id", eventId)
        .single();

      if (existingError) {
        throw new Error(existingError.message);
      }

      if (
        existing?.processing_status === "processed" ||
        existing?.processing_status === "ignored"
      ) {
        return NextResponse.json({
          success: true,
          duplicate: true
        });
      }
    }

    // Ignore events that are not successful invoice payments.
    if (eventType !== "invoice.paid" || !invoiceLink) {
      await admin
        .from("blupay_webhook_events")
        .update({
          processing_status: "ignored",
          processed_at: new Date().toISOString()
        })
        .eq("event_id", eventId);

      return NextResponse.json({
        success: true,
        ignored: true
      });
    }

    // Find the matching GigNest order.
    const { data: order, error: orderError } = await admin
      .from("blupay_proxy_orders")
      .select("*")
      .eq("invoice_link", invoiceLink)
      .single();

    if (orderError || !order) {
      throw new Error("No matching GigNest proxy order was found.");
    }

    // Verify payment independently with BluPay.
    const invoiceResponse = await fetch(
      `https://blupay.me/api/v1/invoices/${encodeURIComponent(invoiceLink)}/`,
      {
        method: "GET",
        headers: {
          "X-API-Key": apiKey
        },
        cache: "no-store"
      }
    );

    const invoiceResult = await invoiceResponse.json();
    const invoice = invoiceResult.message;

    if (!invoiceResponse.ok || invoiceResult.error || !invoice) {
      throw new Error("Could not independently verify the BluPay invoice.");
    }

    // Validate both the webhook event and the invoice details.
    const eventStatus = String(data.status || "").toLowerCase();
    const eventOrderId = String(data.order_id || "");
    const eventCurrency = String(data.currency_symbol || "").toUpperCase();
    const eventAmount = Number(data.currency_amount);

    const invoiceStatus = String(invoice.status || "").toLowerCase();
    const invoiceOrderId = String(invoice.orderId || "");
    const invoiceCurrency = String(invoice.currencySymbol || "").toUpperCase();
    const invoiceAmount = Number(invoice.currencyAmount);
    const orderAmount = Number(order.currency_amount);

    if (
      eventStatus !== "paid" ||
      invoiceStatus !== "paid" ||
      String(invoice.link || "") !== invoiceLink ||
      eventOrderId !== order.task_access_pass_id ||
      invoiceOrderId !== order.task_access_pass_id ||
      eventCurrency !== "USD" ||
      invoiceCurrency !== "USD" ||
      !Number.isFinite(eventAmount) ||
      !Number.isFinite(invoiceAmount) ||
      !Number.isFinite(orderAmount) ||
      eventAmount !== orderAmount ||
      invoiceAmount !== orderAmount
    ) {
      throw new Error("BluPay payment details do not match the order.");
    }

    // Only mark an order paid if it is still pending.
    const { data: updatedOrder, error: updateOrderError } = await admin
      .from("blupay_proxy_orders")
      .update({
        status: "paid",
        event_id: eventId,
        paid_at: new Date().toISOString()
      })
      .eq("id", order.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (updateOrderError) {
      throw new Error(updateOrderError.message);
    }

    // A previously paid order must not be fulfilled twice.
    if (!updatedOrder) {
      await admin
        .from("blupay_webhook_events")
        .update({
          processing_status: "processed",
          processed_at: new Date().toISOString()
        })
        .eq("event_id", eventId);

      return NextResponse.json({
        success: true,
        alreadyProcessed: true
      });
    }

    // Activate the proxy access pass after verified payment.
    const { data: activatedPass, error: passError } = await admin
      .from("task_access_passes")
      .update({
        status: "active",
        activated_at: new Date().toISOString()
      })
      .eq("id", order.task_access_pass_id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (passError || !activatedPass) {
      // Restore pending order status so payment processing can be retried.
      await admin
        .from("blupay_proxy_orders")
        .update({
          status: "pending",
          event_id: null,
          paid_at: null
        })
        .eq("id", order.id);

      throw new Error(
        passError?.message || "Could not activate the proxy pass."
      );
    }

    // Mark the webhook event as successfully processed.
    await admin
      .from("blupay_webhook_events")
      .update({
        processing_status: "processed",
        processed_at: new Date().toISOString(),
        error_message: null
      })
      .eq("event_id", eventId);

    return NextResponse.json({
      success: true,
      activated: true
    });

  } catch (error) {
    console.error("BluPay webhook error:", error);

    if (admin && eventId) {
      await admin
        .from("blupay_webhook_events")
        .update({
          processing_status: "failed",
          error_message:
            error instanceof Error
              ? error.message
              : "Webhook processing failed."
        })
        .eq("event_id", eventId);
    }

    return NextResponse.json(
      {
        success: false,
        error: "Webhook processing failed."
      },
      { status: 500 }
    );
  }
}
