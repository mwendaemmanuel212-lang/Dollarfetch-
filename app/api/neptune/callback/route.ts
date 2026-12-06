
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizePhone(value: unknown): string {
  let phone = String(value || "").replace(/\D/g, "");

  if (phone.startsWith("0")) {
    phone = "254" + phone.slice(1);
  }

  if (phone.startsWith("7") || phone.startsWith("1")) {
    phone = "254" + phone;
  }

  return phone;
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    const timestamp =
      request.headers.get("x-neptune-timestamp-v2") || "";

    const suppliedSignature = (
      request.headers.get("x-neptune-signature-v2") || ""
    )
      .replace(/^sha256=/i, "")
      .trim()
      .toLowerCase();

    const timestampNumber = Number(timestamp);

    if (
      !timestamp ||
      !Number.isFinite(timestampNumber) ||
      Math.abs(Math.floor(Date.now() / 1000) - timestampNumber) >= 300
    ) {
      return NextResponse.json(
        { error: "Invalid or expired webhook timestamp." },
        { status: 401 }
      );
    }

    // Read Neptune secret from Cloudflare Worker environment.
    const cf = await getCloudflareContext({ async: true });
    const cfEnv = cf.env as Record<string, unknown>;
    const secretKey = String(cfEnv.NEPTUNE_SECRET_KEY || "").trim();

    if (!secretKey || !/^[a-f0-9]{64}$/i.test(suppliedSignature)) {
      return NextResponse.json(
        { error: "Webhook configuration or signature missing." },
        { status: 401 }
      );
    }

    // Neptune v2 signature: timestamp + "." + raw request body.
    const expectedSignature = createHmac("sha256", secretKey)
      .update(timestamp + "." + rawBody)
      .digest();

    const receivedSignature = Buffer.from(suppliedSignature, "hex");

    if (
      expectedSignature.length !== receivedSignature.length ||
      !timingSafeEqual(expectedSignature, receivedSignature)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);

    const event = String(payload.event || "");
    const providerPaymentId = String(payload.paymentId || "");
    const paymentStatus = String(payload.status || "").toLowerCase();

    if (!providerPaymentId) {
      return NextResponse.json(
        { error: "Payment ID missing." },
        { status: 400 }
      );
    }

    if (
      event !== "payment.success" &&
      event !== "payment.failed"
    ) {
      return NextResponse.json({ received: true });
    }

    if (
      (event === "payment.success" && paymentStatus !== "success") ||
      (event === "payment.failed" && paymentStatus !== "failed")
    ) {
      return NextResponse.json(
        { error: "Webhook event and payment status do not match." },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || "";

    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Supabase server configuration missing.");
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data: payment, error: lookupError } = await admin
      .from("mpesa_stk_payments")
      .select("*")
      .eq("checkout_request_id", providerPaymentId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!payment) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 }
      );
    }

    if (payment.status === "completed") {
      return NextResponse.json({
        received: true,
        duplicate: true,
      });
    }

    if (event === "payment.failed") {
      const { error: failedError } = await admin
        .from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_code: "failed",
          result_description: String(
            payload.failureKind || "Neptune payment failed."
          ),
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.id);

      if (failedError) throw failedError;

      if (
        payment.purpose === "task_access" &&
        payment.task_access_pass_id
      ) {
        const { error } = await admin
          .from("task_access_passes")
          .update({ status: "failed" })
          .eq("id", payment.task_access_pass_id)
          .eq("user_id", payment.user_id)
          .eq("status", "pending");

        if (error) throw error;
      }

      return NextResponse.json({ received: true });
    }

    // Verify payment amount and phone before granting access.
    const receivedAmount = Number(payload.amount);

    if (
      !Number.isFinite(receivedAmount) ||
      receivedAmount !== Number(payment.amount)
    ) {
      return NextResponse.json(
        { error: "Payment amount mismatch." },
        { status: 400 }
      );
    }

    const receivedPhone = normalizePhone(payload.phone);
    const storedPhone = normalizePhone(payment.phone);

    if (receivedPhone && receivedPhone !== storedPhone) {
      return NextResponse.json(
        { error: "Payment phone number mismatch." },
        { status: 400 }
      );
    }

    const receipt = String(payload.mpesaReceiptNumber || "");
    const now = new Date().toISOString();

    if (payment.purpose === "deposit") {
      if (!payment.deposit_request_id) {
        throw new Error("Deposit request ID missing.");
      }

      const { error } = await admin
        .from("deposit_requests")
        .update({
          payment_reference: receipt || providerPaymentId,
          sender_phone: payment.phone,
          status: "pending",
        })
        .eq("id", payment.deposit_request_id)
        .eq("user_id", payment.user_id);

      if (error) throw error;

    } else if (payment.purpose === "activation") {
      const { error } = await admin
        .from("activation_requests")
        .upsert(
          {
            user_id: payment.user_id,
            amount: 0.76,
            currency: "USD",
            status: "approved",
          },
          { onConflict: "user_id" }
        );

      if (error) throw error;

    } else if (payment.purpose === "task_access") {
      if (!payment.task_access_pass_id) {
        throw new Error("Task access pass ID missing.");
      }

      const { data: pass, error: passError } = await admin
        .from("task_access_passes")
        .update({
          status: "active",
          activated_at: now,
        })
        .eq("id", payment.task_access_pass_id)
        .eq("user_id", payment.user_id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (passError) throw passError;

      if (!pass) {
        throw new Error("Pending task access pass not found.");
      }

    } else {
      throw new Error("Unsupported payment purpose.");
    }

    // Complete the payment after its requested action succeeds.
    const { error: updateError } = await admin
      .from("mpesa_stk_payments")
      .update({
        status: "completed",
        result_code: "0",
        result_description: "Neptune payment successful.",
        mpesa_receipt_number: receipt || null,
        updated_at: now,
      })
      .eq("id", payment.id);

    if (updateError) throw updateError;

    return NextResponse.json({ received: true });

  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Webhook processing failed.",
      },
      { status: 500 }
    );
  }
      }
