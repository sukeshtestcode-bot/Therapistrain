import crypto from 'node:crypto';
import {
  decodeDevSession,
  encodeDevSession,
  type DevSessionPayload,
} from './env';
import { normalizePhoneE164 } from './phone';

/**
 * Server-only HMAC signing for the local-mode session cookie, so a visitor
 * cannot hand-craft a cookie to impersonate another user (or the owner).
 */
function getSessionSecret(): string {
  const explicit = process.env.LOCAL_SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const ownerPhone = process.env.LOCAL_OWNER_PHONE?.trim() ?? '';
  const ownerOtp = process.env.LOCAL_OWNER_OTP?.trim() ?? '';
  if (ownerPhone || ownerOtp) {
    return crypto
      .createHash('sha256')
      .update(`therapistrain-session:${ownerPhone}:${ownerOtp}`)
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

export function verifyDevSession(raw: string | undefined): DevSessionPayload | null {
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
  const raw = process.env.LOCAL_OWNER_PHONE?.trim();
  return raw ? normalizePhoneE164(raw) : null;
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
