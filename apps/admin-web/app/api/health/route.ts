import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { DEV_SESSION_COOKIE, isSupabaseConfigured } from '@/lib/env';
import {
  readEmailProviderConfig,
  readLocalOwnerConfig,
  verifyDevSession,
} from '@/lib/dev-session';
import { getCurrentSession } from '@/lib/data';

export const dynamic = 'force-dynamic';

/**
 * Non-sensitive deployment & auth diagnostics. Reports only booleans,
 * role, and deployed commit; never returns phone numbers, codes, or keys.
 */
export async function GET() {
  const supabase = isSupabaseConfigured();
  const ownerConfig = readLocalOwnerConfig();
  const emailConfig = readEmailProviderConfig();
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(DEV_SESSION_COOKIE)?.value;
  const cookieSignatureValid = Boolean(verifyDevSession(rawCookie));
  const session = await getCurrentSession().catch(() => null);

  return NextResponse.json(
    {
      ok: true,
      commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown').slice(0, 7),
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'unknown',
      authMode: supabase ? 'supabase_email_password' : 'local_owner_and_pin',
      ownerLogin: {
        phoneConfigured: Boolean(ownerConfig.phone),
        codeConfigured: Boolean(ownerConfig.otp),
      },
      emailDelivery: {
        provider: emailConfig.provider,
        authMailer: supabase ? 'supabase' : emailConfig.provider,
      },
      sessionCheck: {
        hasCookie: Boolean(rawCookie),
        cookieSignatureValid,
        authenticated: Boolean(session),
        role: session?.profile.role ?? null,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
