import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { DEV_EMAIL_OTP_COOKIE, isSupabaseConfigured } from '@/lib/env';
import {
  getSessionCookieOptions,
  hashEmailOtpCode,
  isValidEmail,
  normalizeEmail,
  sendOtpEmail,
  signEmailOtpChallenge,
} from '@/lib/dev-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Use Supabase Email OTP in Supabase mode.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    displayName?: string;
  };

  const email = normalizeEmail(String(body.email ?? ''));
  const displayName = String(body.displayName ?? '').trim();

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address (e.g. you@example.com).' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Generate cryptographically random 6-digit OTP
  const code = String(crypto.randomInt(100000, 1000000));

  const delivery = await sendOtpEmail({
    to: email,
    code,
    displayName: displayName || undefined,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      {
        error:
          delivery.error ||
          'Unable to send verification email right now. Please try again.',
        provider: delivery.provider,
      },
      {
        status: delivery.provider === 'unconfigured' ? 503 : 502,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  // Store a 10-minute HMAC-signed challenge cookie so verification works across
  // any Vercel serverless instance without shared /tmp state.
  const challenge = signEmailOtpChallenge({
    email,
    displayName: displayName || undefined,
    codeHash: hashEmailOtpCode(email, code),
    exp: Date.now() + 10 * 60 * 1000,
  });

  const response = NextResponse.json(
    {
      ok: true,
      email,
      message: `We sent a 6-digit verification code to ${email}. Check your inbox (and spam folder) and enter it below.`,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  response.cookies.set(DEV_EMAIL_OTP_COOKIE, challenge, {
    ...getSessionCookieOptions(request),
    maxAge: 60 * 10,
  });

  return response;
}
