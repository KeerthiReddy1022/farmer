import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { SessionFarmer } from "@/types/database";

/**
 * AUTHENTICATION NOTE (MVP Identity Mechanism):
 * KrishiKhata currently uses Name + 10-digit Mobile Number without OTP/password
 * for frictionless MVP onboarding. This does NOT verify phone ownership.
 * All sessions are stored in a server-signed HTTP-only cookie using AUTH_SECRET,
 * and every protected API route derives farmer_id strictly from the verified
 * server session (never from client-supplied IDs).
 *
 * Future upgrade path: Add an OTP verification step before calling setSessionCookie().
 */

export const SESSION_COOKIE_NAME = "krishikhata_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

interface SessionPayload extends SessionFarmer {
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.trim().length >= 16) {
    return secret;
  }
  // Fallback only for local development when .env.local hasn't been customized yet
  return "krishikhata_local_fallback_secret_key_2026";
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signData(data: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(data).digest("base64url");
}

export function createSessionToken(farmer: SessionFarmer): string {
  const payload: SessionPayload = {
    id: farmer.id,
    name: farmer.name,
    phone: farmer.phone,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionFarmer | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSignature = signData(encoded);
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);

  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!parsed.id || !parsed.phone || !parsed.name || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      id: parsed.id,
      name: parsed.name,
      phone: parsed.phone,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionFarmer | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(farmer: SessionFarmer): Promise<void> {
  const cookieStore = await cookies();
  const token = createSessionToken(farmer);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
