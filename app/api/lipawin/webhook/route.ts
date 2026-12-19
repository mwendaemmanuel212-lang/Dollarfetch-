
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
  } else if (phone.startsWith("7") || phone.startsWith("1")) {
    phone = "254" + phone;
  }

  return phone;
}

export async function GET() {
  return NextResponse.json({
    service: "GigNest LipaWin webhook",
    status: "online",
    provider: "LipaWin",
  });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;
    const apiKey = String(env.LIPAWIN_API_KEY || "").trim();

    if (!apiKey) {
      return NextResponse.json(
        { error: "LipaWin API key missing." },
        { status: 500 }
      );
    }

    // Verify LipaWin webhook signature.
    const signature =
      request.headers.get("X-Pesaflux-Signature") || "";

    const parts = Object.fromEntries(
      signature.split(",").map((part) => {
        const [key, ...value] = part.trim().split("=");
        return [key, value.join("=")];
      })
    );

    const timestamp = String(parts.t || "");
    const supplied = String(parts.v1 || "").toLowerCase();
    const seconds = Number(timestamp);

    if (
      !timestamp ||
      !Number.isFinite(seconds) ||
      Math.abs(Math.floor(Date.now() / 1000) - seconds) >= 600 ||
      !/^[a-f0-9]{64}$/.test(supplied)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const expected = createHmac("sha256", apiKey)
      .update(`${timestamp}.${rawBody}`)
      .digest();

    const received = Buffer.from(supplied, "hex");

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      return NextResponse.json(
        { error: "Webhook signature verification failed." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);

    const transactionId = String(payload.transaction_id || "");
    const status = String(payload.status || "").toLowerCase();

    if (!transactionId) {
      return NextResponse.json(
        { error: "Transaction ID missing." },
        { status: 400 }
      );
    }

    if (payload.test === true) {
      return NextResponse.json({ received: true, test: true });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!url || !service) {
      throw new Error("Supabase configuration missing.");
    }

    const admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    const { data: payment, error } = await admin
      .from("mpesa_stk_payments")
      .select("*")
      .eq("checkout_request_id", transactionId)
      .maybeSingle();

    if (error) throw error;

    if (!payment) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 }
      );
    }

    // Prevent duplicate processing.
    if (payment.status === "completed") {
      return NextResponse.json({
        received: true,
        duplicate: true,
      });
    }

    // Handle failed or cancelled payments.
    if (status === "failed" || status === "cancelled") {
      const { error: failedError } = await admin
        .from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_code: status,
          result_description: String(
            payload.result_desc || `LipaWin payment ${status}.`
          ),
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.id);

      if (failedError) throw failedError;

      if (
        payment.purpose === "task_access" &&
        payment.task_access_pass_id
      ) {
        const { error: passError } = await admin
          .from("task_access_passes")
          .update({ status: "failed" })
          .eq("id", payment.task_access_pass_id)
          .eq("user_id", payment.user_id)
          .eq("status", "pending");

        if (passError) throw passError;
      }

      if (payment.purpose === "payout_confirmation") {
        const { error: payoutError } = await admin
          .from("payout_method_verifications")
          .update({
            payment_status: "failed",
            confirmation_status: "pending",
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", payment.user_id)
          .eq("payout_method", "M-PESA");

        if (payoutError) throw payoutError;
      }

      return NextResponse.json({ received: true });
    }

    // Leave non-final payment statuses pending.
    if (status !== "success") {
      return NextResponse.json({
        received: true,
        pending: true,
      });
    }

    // Verify the paid amount.
    if (Number(payload.amount) !== Number(payment.amount)) {
      return NextResponse.json(
        { error: "Payment amount mismatch." },
        { status: 400 }
      );
    }

    // Verify the payer's phone number when supplied.
    const receivedPhone = normalizePhone(payload.msisdn);
    const storedPhone = normalizePhone(payment.phone);

    if (receivedPhone && receivedPhone !== storedPhone) {
      return NextResponse.json(
        { error: "Payment phone mismatch." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const receipt = String(payload.mpesa_receipt || "");

    // Process the successful payment according to its purpose.
    if (payment.purpose === "admin_prompt") {
  // Admin-created prompts are tracked only; never credit or activate an account.
} else if (payment.purpose === "activation") {
      const { error: activationError } = await admin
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

      if (activationError) throw activationError;

    } else if (payment.purpose === "deposit") {
      if (!payment.deposit_request_id) {
        throw new Error("Deposit request ID missing.");
      }

      const { error: depositError } = await admin
        .from("deposit_requests")
        .update({
          payment_reference: receipt || transactionId,
          sender_phone: payment.phone,
          status: "pending",
        })
        .eq("id", payment.deposit_request_id)
        .eq("user_id", payment.user_id);

      if (depositError) throw depositError;

    } else if (payment.purpose === "task_access") {
      if (!payment.task_access_pass_id) {
        throw new Error("Access pass ID missing.");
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
        throw new Error("Pending access pass not found.");
      }

    } else if (payment.purpose === "payout_confirmation") {
      if (Number(payment.amount) !== 5) {
        throw new Error("Invalid payout confirmation amount.");
      }

      const { data: payout, error: payoutError } = await admin
        .from("payout_method_verifications")
        .update({
          payment_status: "paid",
          confirmation_status: "confirmed",
          payment_reference: receipt || transactionId,
          confirmed_at: now,
          updated_at: now,
        })
        .eq("user_id", payment.user_id)
        .eq("payout_method", "M-PESA")
        .eq("confirmation_amount", 5)
        .eq("confirmation_currency", "KES")
        .select("id")
        .maybeSingle();

      if (payoutError) throw payoutError;

      if (!payout) {
        throw new Error("Payout confirmation record not found.");
      }

    } else {
      throw new Error("Unsupported payment purpose.");
    }

    // Mark the payment completed after its purpose is processed.
    const { error: updateError } = await admin
      .from("mpesa_stk_payments")
      .update({
        status: "completed",
        result_code: "0",
        result_description: "LipaWin payment successful.",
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
            : "LipaWin webhook failed.",
      },
      { status: 500 }
    );
  }
}
