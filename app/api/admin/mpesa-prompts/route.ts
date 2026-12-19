import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hasValidAdminSession } from "@/lib/admin-panel-auth";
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

async function authorizeAdmin(request: NextRequest) {
    if (!(await hasValidAdminSession(request))) {
    return {
      response: NextResponse.json(
        { error: "Unlock the GigNest Admin panel first." },
        { status: 401 }
      ),
    };
    }
  const token = (request.headers.get("authorization") || "")
    .replace(/^Bearer /i, "").trim();

  if (!token) {
    return { response: NextResponse.json({ error: "Please log in again." }, { status: 401 }) };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!url || !anon || !service) {
    return { response: NextResponse.json({ error: "Supabase configuration is missing." }, { status: 500 }) };
  }
const auth = createClient(url, anon, {
  global: {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  },
  auth: { persistSession: false },
});
  const { data, error } = await auth.auth.getUser(token);

  if (error || !data.user) {
    return { response: NextResponse.json({ error: "Invalid login session." }, { status: 401 }) };
  }

  const { error: adminError } = await auth.rpc("admin_list_activation_requests");

  if (adminError) {
    return { response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  }

  const db = createClient(url, service, {
    auth: { persistSession: false },
  });

  return { db, user: data.user };
}

export async function GET(request: NextRequest) {
  try {
    const access = await authorizeAdmin(request);
    if ("response" in access) return access.response;

    const { data, error } = await access.db
      .from("mpesa_stk_payments")
      .select("id,phone,amount,status,checkout_request_id,result_description,mpesa_receipt_number,prompt_reference,prompt_description,created_at,updated_at")
      .eq("user_id", access.user.id)
      .eq("purpose", "admin_prompt")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      payments: data || [],
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error
        ? error.message
        : "Could not load payment history.",
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let db: any = null;
  let paymentId: number | null = null;

  try {
    const access = await authorizeAdmin(request);
    if ("response" in access) return access.response;

    db = access.db;

    const body = await request.json();

    const phone = normalizePhone(String(body.phone || ""));
    const amount = Number(body.amount);
    const reference = String(body.reference || "GIGNEST").trim();
    const description = String(body.description || "GigNest payment").trim();

    if (!/^254[17]\d{8}$/.test(phone)) {
      return NextResponse.json({
        error: "Enter a valid Kenyan M-PESA number, e.g. 0712345678.",
      }, { status: 400 });
    }

    if (!Number.isInteger(amount) || amount < 1 || amount > 250000) {
      return NextResponse.json({
        error: "Amount must be a whole number between KES 1 and KES 250,000.",
      }, { status: 400 });
    }

    if (!reference || reference.length > 20 ||
        !/^[a-zA-Z0-9 ._-]+$/.test(reference)) {
      return NextResponse.json({
        error: "Reference must be 1–20 letters, numbers, spaces, dots, underscores or hyphens.",
      }, { status: 400 });
    }

    if (!description || description.length > 20) {
      return NextResponse.json({
        error: "Description must be between 1 and 20 characters.",
      }, { status: 400 });
    }

    const { data: payment, error: insertError } = await db
      .from("mpesa_stk_payments")
      .insert({
        user_id: access.user.id,
        phone,
        amount,
        status: "initiating",
        purpose: "admin_prompt",
        prompt_reference: reference,
        prompt_description: description,
      })
      .select("id")
      .single();

    if (insertError || !payment) {
      throw new Error(insertError?.message || "Could not create payment record.");
    }

    paymentId = Number(payment.id);

    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;
    const apiKey = String(env.LIPAWIN_API_KEY || "").trim();

    if (!apiKey) {
      throw new Error("LipaWin API key is missing from Cloudflare.");
    }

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
        description,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success !== true || !result.transaction_id) {
      const message = String(
        result.error || result.message ||
        "LipaWin did not accept the STK request."
      );

      await db.from("mpesa_stk_payments").update({
        status: "failed",
        result_description: message,
        updated_at: new Date().toISOString(),
      }).eq("id", paymentId);

      return NextResponse.json({
        success: false,
        error: message,
      }, { status: 502 });
    }

    const { error: updateError } = await db
      .from("mpesa_stk_payments")
      .update({
        status: "pending",
        checkout_request_id: String(result.transaction_id),
        result_description: "LipaWin accepted the STK prompt.",
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentId);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      paymentId: result.transaction_id,
      phone,
      amount,
      currency: "KES",
      status: result.status || "Pending",
      message: result.message ||
        "STK prompt accepted. The recipient should check their phone.",
    });

  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "STK request failed.";

    if (db && paymentId !== null) {
      await db.from("mpesa_stk_payments").update({
        status: "failed",
        result_description: message,
        updated_at: new Date().toISOString(),
      }).eq("id", paymentId);
    }

    return NextResponse.json({
      success: false,
      error: message,
    }, { status: 500 });
  }
}
