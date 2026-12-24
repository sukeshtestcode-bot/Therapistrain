import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  DEV_EMAIL_OTP_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import {
  getSessionCookieOptions,
  hashEmailOtpCode,
  normalizeEmail,
  readEmailProviderConfig,
  signDevSession,
  verifyEmailOtpChallenge,
} from '@/lib/dev-session';
import { signInOrCreateLocalEmailAccount } from '@/lib/data';
import { normalizeOtpCode } from '@/lib/phone';

export const dynamic = 'force-dynamic';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Use Supabase Email OTP in Supabase mode.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    token?: string;
    displayName?: string;
  };

  const email = normalizeEmail(String(body.email ?? ''));
  const token = normalizeOtpCode(String(body.token ?? ''));

  if (!email || token.length !== 6) {
    return NextResponse.json(
      { error: 'Enter your email address and the 6-digit code from your inbox.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const cookieStore = await cookies();
  const challenge = verifyEmailOtpChallenge(
    cookieStore.get(DEV_EMAIL_OTP_COOKIE)?.value
  );

  if (!challenge || challenge.email !== email) {
    return NextResponse.json(
      {
        error:
          'Verification code expired or not found. Please request a new email code.',
      },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const expectedHash = hashEmailOtpCode(email, token);
  if (!safeEqual(expectedHash, challenge.codeHash)) {
    return NextResponse.json(
      { error: 'Invalid verification code. Please check your email and try again.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const emailCfg = readEmailProviderConfig();
    const isOwner = Boolean(
      emailCfg.ownerEmail && safeEqual(email, emailCfg.ownerEmail)
    );

    const profile = await signInOrCreateLocalEmailAccount({
      email,
      displayName: body.displayName?.trim() || challenge.displayName,
      isOwner,
    });

    const cookieOpts = getSessionCookieOptions(request);
    const response = NextResponse.json(
      {
        ok: true,
        role: profile.role,
        userId: profile.id,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    response.cookies.set(
      DEV_SESSION_COOKIE,
      signDevSession({
        userId: profile.id,
        phone: profile.phone_number ?? '',
        email,
        role: profile.role,
        isBanned: profile.is_banned,
        displayName: profile.display_name ?? undefined,
      }),
      cookieOpts
    );

    // Clear one-time challenge cookie after successful login
    response.cookies.set(DEV_EMAIL_OTP_COOKIE, '', {
      ...cookieOpts,
      maxAge: 0,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to sign in.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
