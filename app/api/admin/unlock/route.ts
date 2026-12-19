
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminPassword,
} from "@/lib/admin-panel-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    const password =
      typeof body.password === "string" ? body.password : "";

    const valid = await verifyAdminPassword(password);

    if (!valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Incorrect admin password. Try again.",
        },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const token = await createAdminSessionToken();

    const response = NextResponse.json(
      { success: true },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error("GigNest admin unlock error:", error);

    const message =
      error instanceof Error &&
      error.message.includes("ADMIN_PANEL_PASSWORD")
        ? "Admin password secret is missing from this Worker environment."
        : "Admin verification failed. Check the Worker logs.";

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
