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

// ---------------------------------------------------------------------------
// Email Delivery Helpers (Stateless HMAC Challenge + Bird.com / Brevo Delivery)
// ---------------------------------------------------------------------------

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** Deterministic UUID derived from normalized email so sessions stay consistent across serverless instances. */
export function profileIdForEmail(email: string): string {
  const hex = crypto
    .createHash('sha256')
    .update(`therapistrain-email:${normalizeEmail(email)}`)
    .digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

export interface EmailOtpChallenge {
  email: string;
  displayName?: string;
  codeHash: string;
  exp: number;
}

export function hashEmailOtpCode(email: string, code: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`email-otp:${normalizeEmail(email)}:${code}`)
    .digest('hex');
}

export function signEmailOtpChallenge(challenge: EmailOtpChallenge): string {
  const body = Buffer.from(JSON.stringify(challenge), 'utf-8').toString(
    'base64url'
  );
  return `${body}.${sign(body)}`;
}

export function verifyEmailOtpChallenge(
  raw: string | undefined
): EmailOtpChallenge | null {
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
    ) as Partial<EmailOtpChallenge>;
    if (!parsed.email || !parsed.codeHash || !parsed.exp) return null;
    if (Date.now() > Number(parsed.exp)) return null;
    return {
      email: normalizeEmail(String(parsed.email)),
      displayName: parsed.displayName ? String(parsed.displayName) : undefined,
      codeHash: String(parsed.codeHash),
      exp: Number(parsed.exp),
    };
  } catch {
    return null;
  }
}

export function resolveBirdBaseUrl(apiKey: string, explicitBase?: string): string {
  if (explicitBase) {
    return explicitBase.replace(/\/+$/, '');
  }
  const match = apiKey.match(/^bk_([a-z0-9]+)_/i);
  const region = match ? match[1].toLowerCase() : 'us1';
  return `https://${region}.platform.bird.com`;
}

export function readEmailProviderConfig(): {
  provider: 'bird' | 'brevo' | 'unconfigured';
  apiKey: string | null;
  birdBaseUrl: string;
  fromEmail: string;
  ownerEmail: string | null;
} {
  let birdKey = stripQuotes(process.env.BIRD_API_KEY);
  let birdBaseUrl = stripQuotes(process.env.BIRD_API_BASE_URL);
  let brevoKey = stripQuotes(process.env.BREVO_API_KEY);
  let fromEmail = stripQuotes(process.env.EMAIL_FROM);
  let ownerEmail = stripQuotes(process.env.LOCAL_OWNER_EMAIL);

  if (!birdKey && !brevoKey) {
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
          if (key === 'BIRD_API_KEY' && !birdKey) birdKey = val;
          if (key === 'BIRD_API_BASE_URL' && !birdBaseUrl) birdBaseUrl = val;
          if (key === 'BREVO_API_KEY' && !brevoKey) brevoKey = val;
          if (key === 'EMAIL_FROM' && !fromEmail) fromEmail = val;
          if (key === 'LOCAL_OWNER_EMAIL' && !ownerEmail) ownerEmail = val;
        }
      }
    } catch {
      // ignore fs errors on serverless
    }
  }

  if (birdKey) {
    return {
      provider: 'bird',
      apiKey: birdKey,
      birdBaseUrl: resolveBirdBaseUrl(birdKey, birdBaseUrl || undefined),
      fromEmail: fromEmail || 'TherapiStrain <onboarding@messagebird.dev>',
      ownerEmail: ownerEmail ? normalizeEmail(ownerEmail) : null,
    };
  }

  if (brevoKey) {
    return {
      provider: 'brevo',
      apiKey: brevoKey,
      birdBaseUrl: 'https://us1.platform.bird.com',
      fromEmail: fromEmail || 'noreply@therapistrain.app',
      ownerEmail: ownerEmail ? normalizeEmail(ownerEmail) : null,
    };
  }

  return {
    provider: 'unconfigured',
    apiKey: null,
    birdBaseUrl: 'https://us1.platform.bird.com',
    fromEmail: fromEmail || 'TherapiStrain <onboarding@messagebird.dev>',
    ownerEmail: ownerEmail ? normalizeEmail(ownerEmail) : null,
  };
}

export async function sendOtpEmail(input: {
  to: string;
  code: string;
  displayName?: string;
}): Promise<{ ok: boolean; provider: string; error?: string }> {
  const cfg = readEmailProviderConfig();
  if (cfg.provider === 'unconfigured' || !cfg.apiKey) {
    return {
      ok: false,
      provider: 'unconfigured',
      error:
        'Email delivery is not configured yet. Add BIRD_API_KEY (from bird.com) in Vercel Environment Variables and redeploy.',
    };
  }

  const greeting = input.displayName ? `Hi ${input.displayName},` : 'Hi there,';
  const subject = `Your TherapiStrain verification code: ${input.code}`;
  const text = `${greeting} your TherapiStrain verification code is ${input.code}. This code expires in 10 minutes.`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#020617;color:#e2e8f0;padding:32px;border-radius:16px;max-width:480px;margin:0 auto;">
      <p style="color:#2dd4bf;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin:0 0 8px;">TherapiStrain · Improve Vision with Eye Yoga</p>
      <h1 style="color:#ffffff;font-size:22px;margin:0 0 16px;">Your 6-Digit Sign-In Code</h1>
      <p style="color:#cbd5e1;font-size:14px;line-height:1.6;margin:0 0 20px;">${greeting} enter the verification code below to continue signing in to TherapiStrain. This code expires in 10 minutes.</p>
      <div style="background:#0f172a;border:1px solid rgba(45,212,191,0.4);border-radius:14px;padding:18px;text-align:center;font-family:monospace;font-size:32px;font-weight:800;letter-spacing:0.3em;color:#34d399;">${input.code}</div>
      <p style="color:#64748b;font-size:12px;margin:20px 0 0;">If you didn't request this code, you can safely ignore this email.</p>
    </div>
  `.trim();

  const fromMatch = cfg.fromEmail.match(/^(.*)<([^>]+)>$/);
  const senderName = fromMatch ? fromMatch[1].trim() || 'TherapiStrain' : 'TherapiStrain';
  const senderEmail = fromMatch ? fromMatch[2].trim() : cfg.fromEmail;

  if (cfg.provider === 'bird') {
    const res = await fetch(`${cfg.birdBaseUrl}/v1/email/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: { email: senderEmail, name: senderName },
        to: [{ email: input.to }],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => 'Bird API error');
      return { ok: false, provider: 'bird', error: errText };
    }
    return { ok: true, provider: 'bird' };
  }

  // Brevo transactional email API fallback
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': cfg.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.to, name: input.displayName || input.to }],
      subject,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => 'Brevo API error');
    return { ok: false, provider: 'brevo', error: errText };
  }
  return { ok: true, provider: 'brevo' };
}

// ---------------------------------------------------------------------------
// Email + Password Auth Helpers (Salted Scrypt + Signed Serverless Vault)
// ---------------------------------------------------------------------------

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(
  password: string,
  stored: string
): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface LocalVaultAccount {
  u: string; // userId
  e: string; // normalized email
  h: string; // scrypt password hash
  n: string; // displayName
  p?: string; // optional phone (E.164)
}

export function signAccountVault(accounts: LocalVaultAccount[]): string {
  const capped = accounts.slice(0, 6);
  const body = Buffer.from(JSON.stringify(capped), 'utf-8').toString(
    'base64url'
  );
  return `${body}.${sign(body)}`;
}

export function verifyAccountVault(
  raw: string | undefined
): LocalVaultAccount[] {
  if (!raw) return [];
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return [];
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return [];
  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf-8')
    ) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is LocalVaultAccount =>
          Boolean(x && typeof x === 'object' && 'u' in x && 'e' in x && 'h' in x)
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function readOwnerPasswordConfig(): {
  email: string | null;
  password: string | null;
} {
  let email = stripQuotes(process.env.LOCAL_OWNER_EMAIL);
  let password = stripQuotes(process.env.LOCAL_OWNER_PASSWORD);
  if (!email || !password) {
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
          if (key === 'LOCAL_OWNER_EMAIL' && !email) email = val;
          if (key === 'LOCAL_OWNER_PASSWORD' && !password) password = val;
        }
      }
    } catch {
      // ignore fs errors on serverless
    }
  }
  return {
    email: email ? normalizeEmail(email) : null,
    password: password ?? null,
  };
}
