import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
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

    if (!url || !anon || !service) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const auth = createClient(url, anon, {
      auth: { persistSession: false },
    });

    const { data, error } = await auth.auth.getUser(token);

    if (error || !data.user) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const admin = createClient(url, service, {
      auth: { persistSession: false },
    });

    const { data: passes, error: passError } = await admin
      .from("task_access_passes")
      .select("id, package_usd, status, created_at, activated_at")
      .eq("user_id", data.user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (passError) throw passError;

    return NextResponse.json({
      success: true,
      passes: passes || [],
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Could not load proxy access.",
      },
      { status: 500 }
    );
  }
}
