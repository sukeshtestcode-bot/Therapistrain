export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return false;
  if (url.includes('YOUR_PROJECT_REF') || key.includes('YOUR_SUPABASE_ANON_KEY')) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DEV_SESSION_COOKIE = 'vw_dev_session';
export const DEV_PROGRESS_COOKIE = 'vw_dev_progress';
export const DEV_FAVORITES_COOKIE = 'vw_dev_favorites';
export const DEV_EMAIL_OTP_COOKIE = 'vw_email_otp_challenge';
export const DEV_ACCOUNT_VAULT_COOKIE = 'vw_dev_vault';

export type DevSessionPayload = {
  userId: string;
  phone: string;
  email?: string;
  role: string;
  isBanned: boolean;
  displayName?: string;
};

export function encodeDevSession(payload: DevSessionPayload): string {
  const json = JSON.stringify(payload);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf-8').toString('base64url');
  }
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeDevSession(raw: string | undefined): DevSessionPayload | null {
  if (!raw) return null;
  // Signed cookies look like `<body>.<hmac>`; only the body is decoded here.
  // Signature verification happens server-side in lib/dev-session.ts.
  const body = raw.split('.')[0];
  if (!body) return null;
  try {
    let json: string;
    if (typeof Buffer !== 'undefined') {
      json = Buffer.from(body, 'base64url').toString('utf-8');
    } else {
      const normalized = body.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      json = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(json) as Partial<DevSessionPayload>;
    if (!parsed.userId || !parsed.role) return null;
    return {
      userId: String(parsed.userId),
      phone: String(parsed.phone ?? ''),
      email: parsed.email ? String(parsed.email) : undefined,
      role: String(parsed.role),
      isBanned: Boolean(parsed.isBanned),
      displayName: parsed.displayName ? String(parsed.displayName) : undefined,
    };
  } catch {
    return null;
  }
}
