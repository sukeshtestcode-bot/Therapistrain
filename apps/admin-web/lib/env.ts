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

export type DevSessionPayload = {
  userId: string;
  phone: string;
  role: string;
  isBanned: boolean;
};

export function encodeDevSession(payload: DevSessionPayload): string {
  const json = JSON.stringify(payload);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf-8').toString('base64url');
  }
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeDevSession(raw: string | undefined): DevSessionPayload | null {
  if (!raw) return null;
  // Signed cookies look like `<body>.<hmac>`; only the body is decoded here.
  // Signature verification happens server-side in lib/dev-session.ts.
  raw = raw.split('.')[0];
  try {
    let json: string;
    if (typeof Buffer !== 'undefined') {
      json = Buffer.from(raw, 'base64url').toString('utf-8');
    } else {
      const normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      json = atob(padded);
    }
    const parsed = JSON.parse(json) as Partial<DevSessionPayload>;
    if (!parsed.userId || !parsed.role) return null;
    return {
      userId: String(parsed.userId),
      phone: String(parsed.phone ?? ''),
      role: String(parsed.role),
      isBanned: Boolean(parsed.isBanned),
    };
  } catch {
    return null;
  }
}
