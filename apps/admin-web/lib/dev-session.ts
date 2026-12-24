import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  decodeDevSession,
  encodeDevSession,
  type DevSessionPayload,
} from './env';
import { normalizeOtpCode, normalizePhoneE164 } from './phone';

function stripQuotes(val: string | undefined | null): string | null {
  if (!val) return null;
  const cleaned = val.trim().replace(/^["']|["']$/g, '').trim();
  return cleaned || null;
}

/**
 * Single source of truth for reading private local owner credentials.
 * Reads process.env first (stripping accidental quotes/whitespace), and
 * falls back to .env.local in local development if needed.
 */
export function readLocalOwnerConfig(): {
  phone: string | null;
  otp: string | null;
  sessionSecret: string | null;
} {
  let phone = stripQuotes(process.env.LOCAL_OWNER_PHONE);
  let otp = stripQuotes(process.env.LOCAL_OWNER_OTP);
  let sessionSecret = stripQuotes(process.env.LOCAL_SESSION_SECRET);

  if (!phone || !otp || !sessionSecret) {
    try {
      const envPath = path.join(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf-8');
        for (const line of content.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const eqIdx = trimmed.indexOf('=');
          if (eqIdx === -1) continue;
          const key = trimmed.slice(0, eqIdx).trim();
          const val = stripQuotes(trimmed.slice(eqIdx + 1));
          if (key === 'LOCAL_OWNER_PHONE' && !phone) phone = val;
          if (key === 'LOCAL_OWNER_OTP' && !otp) otp = val;
          if (key === 'LOCAL_SESSION_SECRET' && !sessionSecret) {
            sessionSecret = val;
          }
        }
      }
    } catch {
      // Ignore fs read errors on serverless runtimes
    }
  }

  return {
    phone: phone ? normalizePhoneE164(phone) : null,
    otp: otp ? normalizeOtpCode(otp) : null,
    sessionSecret,
  };
}

/**
 * Server-only HMAC signing for the local-mode session cookie, so a visitor
 * cannot hand-craft a cookie to impersonate another user (or the owner).
 */
function getSessionSecret(): string {
  const { phone, otp, sessionSecret } = readLocalOwnerConfig();
  if (sessionSecret) return sessionSecret;

  if (phone || otp) {
    return crypto
      .createHash('sha256')
      .update(`therapistrain-session:${phone ?? ''}:${otp ?? ''}`)
      .digest('hex');
  }

  return 'therapistrain-local-dev-session-secret';
}

function sign(body: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest('base64url');
}

export function signDevSession(payload: DevSessionPayload): string {
  const body = encodeDevSession(payload);
  return `${body}.${sign(body)}`;
}

export function verifyDevSession(
  raw: string | undefined
): DevSessionPayload | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return null;

  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(body);

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  return decodeDevSession(body);
}

/** Configured private owner phone (E.164), if any. */
export function getConfiguredOwnerPhone(): string | null {
  return readLocalOwnerConfig().phone;
}

/** Cookie options shared by all local-mode auth route handlers. */
export function getSessionCookieOptions(request: Request) {
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim();
  const isHttps =
    forwardedProto === 'https' || request.url.startsWith('https://');
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
}

/**
 * Deterministic owner profile id derived from the phone number, so every
 * serverless instance agrees on the same id even with ephemeral storage.
 */
export function ownerProfileIdForPhone(phone: string): string {
  const hex = crypto
    .createHash('sha256')
    .update(`therapistrain-owner:${phone}`)
    .digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}
