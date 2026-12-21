
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIPAWIN_URL = "https://lipawin.com/api/stk_push.php";
const BUSINESS_ID = 403;

function normalizePhone(value: string): string {
  let phone = value.replace(/\D/g, "");
  if (phone.startsWith("0")) phone = "254" + phone.slice(1);
  else if (phone.startsWith("7") || phone.startsWith("1")) phone = "254" + phone;
  return phone;
}

export async function POST(request: NextRequest) {
  let admin: any = null;
  let paymentId: string | null = null;
  let passId: string | null = null;

  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "").trim();

    if (!token) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    const body = await request.json();
    const phone = normalizePhone(String(body.phone || ""));
    const purpose = String(body.purpose || "activation");

    if (!/^254[17]\d{8}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid Kenyan M-PESA number." }, { status: 400 });
    }

    if (!["activation", "deposit", "task_access"].includes(purpose)) {
      return NextResponse.json({ error: "Invalid payment purpose." }, { status: 400 });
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
      return NextResponse.json({ error: "Invalid login session." }, { status: 401 });
    }

    admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;
    const apiKey = String(env.LIPAWIN_API_KEY || "").trim();

    if (!apiKey) throw new Error("LipaWin API key is missing.");

    let amount = 99;
    let usdAmount = 0.76;
    let depositRequestId: string | null = null;

    if (purpose === "deposit") {
      depositRequestId = String(body.deposit_request_id || "");

      if (!depositRequestId) {
        return NextResponse.json({ error: "Deposit request is required." }, { status: 400 });
      }

      const { data: deposit, error } = await admin
        .from("deposit_requests")
        .select("id,user_id,amount,status")
        .eq("id", depositRequestId)
        .eq("user_id", authData.user.id)
        .maybeSingle();

      if (error || !deposit || deposit.status !== "pending") {
        return NextResponse.json({ error: "Pending deposit request was not found." }, { status: 404 });
      }

      usdAmount = Number(deposit.amount);
      amount = Math.ceil(usdAmount * 130);
    }

    if (purpose === "task_access") {
      const packageUsd = Number(body.package_usd);
      const allowed = [0.76, 1, 1.5, 2, 5, 7, 8, 9, 10, 15];

      if (!allowed.includes(packageUsd)) {
        return NextResponse.json({ error: "Invalid access package." }, { status: 400 });
      }

      usdAmount = packageUsd;
      amount = Math.ceil(packageUsd * 130);

      const { data: pass, error } = await admin
        .from("task_access_passes")
        .insert({
          user_id: authData.user.id,
          package_usd: packageUsd,
          status: "pending",
        })
        .select("id")
        .single();

      if (error || !pass) throw new Error(error?.message || "Could not create access pass.");
      passId = pass.id;
    }

    if (!Number.isFinite(amount) || amount < 1) {
      throw new Error("Invalid payment amount.");
    }

    const { data: payment, error: insertError } = await admin
      .from("mpesa_stk_payments")
      .insert({
        user_id: authData.user.id,
        phone,
        amount,
        status: "initiating",
        purpose,
        deposit_request_id: depositRequestId,
        task_access_pass_id: passId,
      })
      .select("id")
      .single();

    if (insertError || !payment) {
      throw new Error(insertError?.message || "Could not create payment record.");
    }

    paymentId = payment.id;

    const reference = `GN${String(payment.id).replace(/[^a-zA-Z0-9]/g, "")}`.slice(0, 20);

    const response = await fetch(LIPAWIN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({
        amount,
        msisdn: phone,
        business_id: BUSINESS_ID,
        reference,
        description: "GigNest payment",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success !== true || !result.transaction_id) {
      const message = String(result.error || result.message || `LipaWin rejected the request (${response.status}).`);

      await admin.from("mpesa_stk_payments").update({
        status: "failed",
        result_description: message,
        updated_at: new Date().toISOString(),
      }).eq("id", paymentId);

      if (passId) {
        await admin.from("task_access_passes")
          .update({ status: "failed" }).eq("id", passId);
      }

      return NextResponse.json({ success: false, error: message }, { status: 502 });
    }

    const { error: updateError } = await admin
      .from("mpesa_stk_payments")
      .update({
        status: "pending",
        checkout_request_id: String(result.transaction_id),
        result_description: "LipaWin STK prompt accepted.",
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentId);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      purpose,
      amount,
      currency: "KES",
      usdAmount,
      paymentId: result.transaction_id,
      status: result.status || "Pending",
      message: result.message || "STK prompt sent. Check your phone and enter your M-PESA PIN.",
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment request failed.";

    if (admin && paymentId) {
      await admin.from("mpesa_stk_payments").update({
        status: "failed",
        result_description: message,
        updated_at: new Date().toISOString(),
      }).eq("id", paymentId);
    }

    if (admin && passId) {
      await admin.from("task_access_passes")
        .update({ status: "failed" }).eq("id", passId);
    }

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
      }
