
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("254") && digits.length === 12) {
    return digits;
  }

  if (digits.startsWith("0") && digits.length === 10) {
    return "254" + digits.slice(1);
  }

  if (digits.length === 9 && /^[17]/.test(digits)) {
    return "254" + digits;
  }

  return null;
}

export async function POST(request: NextRequest) {
  let admin: any = null;
  let paymentId: number | null = null;
  let taskAccessPassId: string | null = null;

  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "")
      .trim();

    if (!token) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    const cfEnv = getCloudflareContext().env as unknown as
      Record<string, string | undefined>;

    const productToken = cfEnv.FITYPAY_PRODUCT_TOKEN || "";

    if (!url || !anon || !service || !productToken) {
      return NextResponse.json(
        {
          error:
            "FityPay or Supabase payment configuration is incomplete.",
        },
        { status: 500 }
      );
    }

    const auth = createClient(url, anon, {
      auth: { persistSession: false },
    });

    const { data, error: authError } = await auth.auth.getUser(token);

    if (authError || !data.user) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const phone = normalizePhone(String(body.phone || ""));

    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid Kenyan M-PESA number." },
        { status: 400 }
      );
    }

    const purpose =
      body.purpose === "deposit"
        ? "deposit"
        : body.purpose === "task_access"
        ? "task_access"
        : "activation";

    let usdAmount: number | null = null;
    let packageUsd: number | null = null;
    let amount = 99;
    let depositRequestId: string | null = null;

    admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    if (purpose === "deposit" || purpose === "task_access") {
      if (purpose === "deposit") {
        depositRequestId = String(body.deposit_request_id || "");

        if (!depositRequestId) {
          return NextResponse.json(
            { error: "Deposit request ID is required." },
            { status: 400 }
          );
        }

        const { data: deposit, error: depositError } = await admin
          .from("deposit_requests")
          .select("id, amount, currency, method, status")
          .eq("id", depositRequestId)
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (depositError) throw depositError;

        if (
          !deposit ||
          deposit.status !== "pending" ||
          deposit.currency !== "USD" ||
          deposit.method !== "M-PESA"
        ) {
          return NextResponse.json(
            {
              error:
                "Pending M-PESA deposit could not be verified.",
            },
            { status: 400 }
          );
        }

        usdAmount = Number(deposit.amount);
      } else {
        packageUsd = Number(body.package_usd);

        if (![0.76, 1, 1.5, 2, 5, 7].includes(packageUsd)) {
          return NextResponse.json(
            { error: "Invalid proxy amount selected." },
            { status: 400 }
          );
        }

        usdAmount = packageUsd;
      }

      if (
        usdAmount === null ||
        !Number.isFinite(usdAmount) ||
        usdAmount <= 0
      ) {
        return NextResponse.json(
          { error: "Invalid USD amount." },
          { status: 400 }
        );
      }

      const fx = await fetch(
        "https://open.er-api.com/v6/latest/USD",
        { cache: "no-store" }
      );

      const fxData = await fx.json();
      const rate = Number(fxData?.rates?.KES);

      if (
        !fx.ok ||
        fxData?.result !== "success" ||
        !Number.isFinite(rate) ||
        rate <= 0
      ) {
        throw new Error("KES exchange rate unavailable.");
      }

      amount = Math.ceil(usdAmount * rate);

      if (purpose === "task_access") {
        const { data: pass, error: passError } = await admin
          .from("task_access_passes")
          .insert({
            user_id: data.user.id,
            package_usd: packageUsd,
            amount_kes: amount,
            status: "pending",
          })
          .select("id")
          .single();

        if (passError || !pass) {
          throw new Error(
            passError?.message ||
              "Proxy purchase could not be created."
          );
        }

        taskAccessPassId = pass.id;
      }
    }

    const { data: payment, error: insertError } = await admin
      .from("mpesa_stk_payments")
      .insert({
        user_id: data.user.id,
        phone,
        amount,
        status: "initiating",
        purpose,
        deposit_request_id: depositRequestId,
        task_access_pass_id: taskAccessPassId,
      })
      .select("id")
      .single();

    if (insertError || !payment) {
      throw new Error(
        insertError?.message || "Payment record failed."
      );
    }

    paymentId = payment.id;

    const webhookUrl =
      "https://gignest.bwk.workers.dev/api/fitypay/webhook";

    const description =
      purpose === "activation"
        ? "GigNest activation"
        : purpose === "deposit"
        ? "GigNest deposit"
        : `GigNest proxy access $${packageUsd?.toFixed(2)}`;

    const requestBody = {
      phone,
      amount,
      webhook_url: webhookUrl,
      reference: "GigNest",
      description,
    };

        const response = await fetch(
      "https://api.kinaracloud.co.ke/v1/start",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${productToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const responseText = await response.text();

    let result: Record<string, unknown> = {};

    try {
      result = JSON.parse(responseText);
    } catch {
      result = {
        message: responseText || `Provider returned HTTP ${response.status}`,
      };
    }
    const checkoutRequestId = String(
      result.checkout_request_id || ""
    );

    if (
      !response.ok ||
      result.success !== true ||
      !checkoutRequestId
    ) {
      const message = String(
        result.message ||
          result.error ||
          "FityPay STK Push request failed."
      );

      await admin
        .from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_description: message,
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.id);

      if (taskAccessPassId) {
        await admin
          .from("task_access_passes")
          .update({ status: "failed" })
          .eq("id", taskAccessPassId);
      }

      return NextResponse.json(
        { error: message },
        { status: 502 }
      );
    }

    const { error: updateError } = await admin
      .from("mpesa_stk_payments")
      .update({
        status: "pending",
        checkout_request_id: checkoutRequestId,
        result_description: "FityPay STK request accepted.",
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      purpose,
      amount,
      currency: "KES",
      usdAmount,
      packageUsd,
      paymentId: checkoutRequestId,
      message:
        result.message ||
        "STK prompt sent. Check your phone and enter your M-PESA PIN.",
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Payment error.";

    if (admin && paymentId !== null) {
      await admin
        .from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_description: errorMessage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", paymentId);
    }

    if (admin && taskAccessPassId) {
      await admin
        .from("task_access_passes")
        .update({ status: "failed" })
        .eq("id", taskAccessPassId);
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
  
