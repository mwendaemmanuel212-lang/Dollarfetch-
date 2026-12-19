
import { NextRequest } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const ADMIN_COOKIE_NAME = "gignest_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

async function getSecret(): Promise<string> {
  let value: unknown;

  try {
    const cf = await getCloudflareContext({ async: true });
    const env = cf.env as Record<string, unknown>;
    value = env.ADMIN_PANEL_PASSWORD;
  } catch {
    value = undefined;
  }

  if (value == null && typeof process !== "undefined") {
    value = process.env.ADMIN_PANEL_PASSWORD;
  }

  const secret = typeof value === "string" ? value.trim() : "";

  if (!secret) {
    throw new Error("ADMIN_PANEL_PASSWORD binding is unavailable.");
  }

  return secret;
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const result = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(result))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyAdminPassword(password: string) {
  const secret = await getSecret();
  const supplied = password.trim();

  if (!supplied || supplied.length > 128) return false;

  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)),
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(supplied)),
  ]);

  const x = new Uint8Array(a);
  const y = new Uint8Array(b);

  let diff = x.length ^ y.length;

  for (let i = 0; i < x.length; i++) {
    diff |= x[i] ^ y[i];
  }

  return diff === 0;
}

export async function createAdminSessionToken() {
  const secret = await getSecret();
  const time = String(Math.floor(Date.now() / 1000));

  return time + "." + await sign(time, secret);
}

export async function hasValidAdminSession(request: NextRequest) {
  try {
    const secret = await getSecret();
    const token =
      request.cookies.get(ADMIN_COOKIE_NAME)?.value || "";

    const [time, signature, extra] = token.split(".");

    if (!time || !signature || extra) return false;

    const issued = Number(time);
    const now = Math.floor(Date.now() / 1000);

    if (
      !Number.isInteger(issued) ||
      issued > now + 60 ||
      now - issued > SESSION_SECONDS
    ) return false;

    const expected = await sign(time, secret);

    if (expected.length !== signature.length) return false;

    let diff = 0;

    for (let i = 0; i < expected.length; i++) {
      diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }

    return diff === 0;
  } catch {
    return false;
  }
}

export const ADMIN_SESSION_MAX_AGE = SESSION_SECONDS;
