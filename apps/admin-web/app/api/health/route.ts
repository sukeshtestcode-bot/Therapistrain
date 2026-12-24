import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

/**
 * Non-sensitive deployment diagnostics. Reports only booleans and the
 * deployed commit; never returns phone numbers, codes, or keys.
 */
export async function GET() {
  const supabase = isSupabaseConfigured();
  return NextResponse.json({
    ok: true,
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown').slice(0, 7),
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'unknown',
    authMode: supabase ? 'supabase_phone_otp' : 'local_owner_and_pin',
    ownerLogin: {
      phoneConfigured: Boolean(process.env.LOCAL_OWNER_PHONE?.trim()),
      codeConfigured: Boolean(process.env.LOCAL_OWNER_OTP?.trim()),
    },
  });
}
