
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const token = (request.headers.get("authorization") || "")
      .replace(/^Bearer /i, "").trim();

    if (!token) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

    if (!url || !anon || !service) {
      return NextResponse.json({ error: "Server configuration is incomplete." }, { status: 500 });
    }

    const auth = createClient(url, anon, {
      auth: { persistSession: false }
    });

    const { data, error } = await auth.auth.getUser(token);

    if (error || !data.user) {
      return NextResponse.json({ error: "Invalid login session." }, { status: 401 });
    }

    const user = data.user;
    const admin = createClient(url, service, {
      auth: { persistSession: false }
    });

    const { data: setting, error: settingError } = await admin
      .from("platform_settings")
      .select("setting_value")
      .eq("setting_key", "payout_confirmation_enabled")
      .maybeSingle();

    if (settingError) throw settingError;

    const payoutConfirmationEnabled =
      setting?.setting_value !== false;

    const { data: existing, error: readError } = await admin
      .from("payout_method_verifications")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (readError) throw readError;

    let record = existing;

    if (!record) {
      const { data: created, error: createError } = await admin
        .from("payout_method_verifications")
        .insert({
          user_id: user.id,
          registration_time: user.created_at
        })
        .select("*")
        .single();

      if (createError) throw createError;
      record = created;
    }

    const phone = String(
      user.phone ||
      user.user_metadata?.phone ||
      user.user_metadata?.phone_number ||
      ""
    ).replace(/[\s()-]/g, "");

    const isKenyan = phone.startsWith("+254") || phone.startsWith("254");

    const registeredAt = new Date(record.registration_time).getTime();
    const accessUntil = registeredAt + 120000;

    const confirmed =
      record.confirmation_status === "confirmed" &&
      record.payment_status === "paid";

    return NextResponse.json({
      success: true,
      payout_confirmation_enabled: payoutConfirmationEnabled,
      methods: isKenyan
        ? ["PayPal", "M-PESA", "Spenda", "Crypto"]
        : ["PayPal", "Spenda", "Crypto"],
      access_until: new Date(accessUntil).toISOString(),
      grace_period_active: Date.now() < accessUntil,
      dashboard_locked:
        payoutConfirmationEnabled &&
        Date.now() >= accessUntil &&
        !confirmed,
      confirmation: record
    });

  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error
        ? error.message
        : "Could not load payout confirmation status."
    }, { status: 500 });
  }
}
