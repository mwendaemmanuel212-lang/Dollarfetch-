
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const challenge = new URL(request.url).searchParams.get(
    "fitypay_challenge"
  );

  if (!challenge) {
    return new Response("Missing challenge", { status: 400 });
  }

  return new Response(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

function redactSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactSensitiveData);
  }

  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(
      value as Record<string, unknown>
    )) {
      if (
        /phone|mobile|msisdn|email|token|secret|password|accountnumber/i.test(
          key
        )
      ) {
        result[key] = "[REDACTED]";
      } else {
        result[key] = redactSensitiveData(item);
      }
    }

    return result;
  }

  return value;
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();

    if (
      payload?.event === "webhook.verification" &&
      typeof payload?.verification_token === "string"
    ) {
      return new Response(payload.verification_token, {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }

    console.log(
      "GIGNEST_FITYPAY_CALLBACK:",
      JSON.stringify(redactSensitiveData(payload))
    );

    return NextResponse.json({
      success: true,
      message: "Callback received for inspection.",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid callback payload." },
      { status: 400 }
    );
  }
}
