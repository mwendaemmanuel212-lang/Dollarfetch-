
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIPAWIN_URL = "https://lipawin.com/api/stk_push.php";
const LIPAWIN_BUSINESS_ID = 403;

function normalizePhone(value: string): string {
  let phone = value.replace(/\D/g, "");

  if (phone.startsWith("0")) {
    phone = "254" + phone.slice(1);
  } else if (phone.startsWith("7") || phone.startsWith("1")) {
    phone = "254" + phone;
  }

  return phone;
}

export async function POST(request: NextRequest) {
  let admin: any = null;
  let paymentId: string | null = null;

  try {
    const bearer = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "").trim();

    if (!bearer) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const phone = normalizePhone(String(body.phone || ""));

    if (!/^254[17]\d{8}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid Kenyan M-PESA number." },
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
      auth: { persistSession: false }
    });

    const { data: authData, error: authError } =
      await auth.auth.getUser(bearer);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
      );
    }

    const user = authData.user;

    const registeredPhone = String(
      user.phone ||
      user.user_metadata?.phone ||
      user.user_metadata?.phone_number ||
      ""
    );

    const normalizedRegisteredPhone = normalizePhone(registeredPhone);

    if (!normalizedRegisteredPhone.startsWith("254")) {
      return NextResponse.json(
        { error: "M-PESA confirmation is only available to Kenyan registrations." },
        { status: 403 }
      );
    }

    admin = createClient(url, service, {
      auth: { persistSession: false }
    });
    const { data: payoutSetting, error: payoutSettingError } = await admin
      .from("platform_settings")
      .select("setting_value")
      .eq("setting_key", "payout_confirmation_enabled")
      .maybeSingle();

    if (payoutSettingError) throw payoutSettingError;

    if (payoutSetting?.setting_value === false) {
      return NextResponse.json(
        { error: "Payout method confirmation is currently disabled." },
        { status: 403 }
      );
    }
    const { data: existing, error: readError } = await admin
      .from("payout_method_verifications")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (readError) throw readError;

    if (
      existing?.confirmation_status === "confirmed" &&
      existing?.payment_status === "paid"
    ) {
      return NextResponse.json({
        success: true,
        message: "Your payout method is already confirmed."
      });
    }

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;
    const apiKey = String(env.LIPAWIN_API_KEY || "").trim();

    if (!apiKey) {
      throw new Error("LipaWin API key is missing.");
    }

    const { data: payment, error: insertError } = await admin
      .from("mpesa_stk_payments")
      .insert({
        user_id: user.id,
        phone,
        amount: 5,
        status: "initiating",
        purpose: "payout_confirmation"
      })
      .select("id")
      .single();

    if (insertError || !payment) {
      throw new Error(
        insertError?.message || "Could not create payment record."
      );
    }

    paymentId = payment.id;

    
    const reference = `GN${String(payment.id)
      .replace(/[^a-zA-Z0-9]/g, "")}`.slice(0, 20);

    // Save the payout confirmation record BEFORE requesting the STK push.
    const { error: payoutError } = await admin
      .from("payout_method_verifications")
      .upsert({
        user_id: user.id,
        registration_time: user.created_at,
        payout_method: "M-PESA",
        payout_details: phone,
        confirmation_amount: 5,
        confirmation_currency: "KES",
        payment_status: "pending",
        confirmation_status: "pending",
        payment_reference: reference,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (payoutError) throw payoutError;

    const response = await fetch(LIPAWIN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Api-Key": apiKey
      },
      body: JSON.stringify({
        amount: 5,
        msisdn: phone,
        business_id: LIPAWIN_BUSINESS_ID,
        reference,
        description: "GigNest payout method confirmation"
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000)
    });

    const responseText = await response.text();
    let result: Record<string, any>;

    try {
      result = JSON.parse(responseText);
    } catch {
      result = { error: responseText };
    }

    const providerPaymentId = String(result.transaction_id || "");

    if (!response.ok || result.success !== true || !providerPaymentId) {
      const message = String(
        result.error ||
        result.message ||
        "M-PESA payment request failed."
      );

      await admin.from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_description: message,
          updated_at: new Date().toISOString()
        })
        .eq("id", payment.id);

      await admin.from("payout_method_verifications")
        .update({
          payment_status: "failed",
          confirmation_status: "pending",
          updated_at: new Date().toISOString()
        })
        .eq("user_id", user.id);

      return NextResponse.json(
        { success: false, error: message },
        { status: 502 }
      );
    }

    const { error: updateError } = await admin
      .from("mpesa_stk_payments")
      .update({
        status: "pending",
        checkout_request_id: providerPaymentId,
        result_description: "Payout confirmation payment requested.",
        updated_at: new Date().toISOString()
      })
      .eq("id", payment.id);

    if (updateError) throw updateError;
    return NextResponse.json({
      success: true,
      message: "M-PESA payment prompt sent. Enter your PIN to pay KES 5.",
      paymentId: providerPaymentId
    });

  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Payout confirmation payment failed.";

    if (admin && paymentId) {
      await admin.from("mpesa_stk_payments")
        .update({
          status: "failed",
          result_description: message,
          updated_at: new Date().toISOString()
        })
        .eq("id", paymentId);
    }

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
