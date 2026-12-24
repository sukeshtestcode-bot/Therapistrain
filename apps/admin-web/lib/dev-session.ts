import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { GameMode, TrainingSession } from './database.types';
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

export interface CompactLocalSession {
  id: string;
  m: GameMode;
  d: number;
  sp: number;
  sc: number;
  ac: number | null;
  rt: number | null;
  di?: 1;
  bl?: number;
  bc?: number;
  at: string;
}

export interface LocalProgressSnapshot {
  /** User ID this progress belongs to */
  u: string;
  /** UTC YYYY-MM-DD date for `ts` */
  dt: string;
  /** Exact cumulative training seconds completed on `dt` */
  ts: number;
  /** Current streak days */
  cs: number;
  /** Longest streak days */
  ls: number;
  /** Last training date (YYYY-MM-DD) */
  ld: string | null;
  /** Recent sessions (capped to keep cookie well under 4 KB) */
  s: CompactLocalSession[];
}

export function toCompactLocalSession(
  s: TrainingSession
): CompactLocalSession {
  const compact: CompactLocalSession = {
    id: s.id,
    m: s.mode,
    d: s.duration_seconds,
    sp: s.speed_setting,
    sc: s.score,
    ac: s.accuracy_pct,
    rt: s.avg_reaction_ms,
    at: s.completed_at,
  };
  if (s.dichoptic_mode_used) compact.di = 1;
  if (s.blink_count_total !== null) compact.bl = s.blink_count_total;
  if (s.blink_completeness_pct !== null) compact.bc = s.blink_completeness_pct;
  return compact;
}

export function fromCompactLocalSession(
  userId: string,
  c: CompactLocalSession
): TrainingSession {
  return {
    id: c.id,
    user_id: userId,
    mode: c.m,
    duration_seconds: c.d,
    speed_setting: c.sp,
    score: c.sc,
    accuracy_pct: c.ac,
    avg_reaction_ms: c.rt,
    dichoptic_mode_used: Boolean(c.di),
    max_prism_diopter: null,
    arkit_enabled: false,
    avg_viewing_distance_cm: null,
    blink_count_total: c.bl ?? null,
    blink_completeness_pct: c.bc ?? null,
    completed_at: c.at,
  };
}

export function signDevProgress(snapshot: LocalProgressSnapshot): string {
  const body = Buffer.from(JSON.stringify(snapshot), 'utf-8').toString(
    'base64url'
  );
  return `${body}.${sign(body)}`;
}

export function verifyDevProgress(
  raw: string | undefined
): LocalProgressSnapshot | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return null;

  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(body);

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf-8')
    ) as Partial<LocalProgressSnapshot>;
    if (!parsed.u || !parsed.dt || !Array.isArray(parsed.s)) return null;
    return {
      u: String(parsed.u),
      dt: String(parsed.dt),
      ts: Math.max(0, Number(parsed.ts ?? 0) || 0),
      cs: Math.max(0, Number(parsed.cs ?? 0) || 0),
      ls: Math.max(0, Number(parsed.ls ?? 0) || 0),
      ld: parsed.ld ? String(parsed.ld) : null,
      s: parsed.s.slice(0, 12),
    };
  } catch {
    return null;
  }
}

export interface LocalFavoritesSnapshot {
  u: string;
  m: string[];
}

export function signDevFavorites(snapshot: LocalFavoritesSnapshot): string {
  const body = Buffer.from(JSON.stringify(snapshot), 'utf-8').toString(
    'base64url'
  );
  return `${body}.${sign(body)}`;
}

export function verifyDevFavorites(
  raw: string | undefined
): LocalFavoritesSnapshot | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return null;

  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(body);

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf-8')
    ) as Partial<LocalFavoritesSnapshot>;
    if (!parsed.u || !Array.isArray(parsed.m)) return null;
    return {
      u: String(parsed.u),
      m: parsed.m.filter((x): x is string => typeof x === 'string').slice(0, 40),
    };
  } catch {
    return null;
  }
}
