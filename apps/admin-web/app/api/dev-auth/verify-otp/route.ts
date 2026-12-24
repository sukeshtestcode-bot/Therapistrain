import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { DEV_SESSION_COOKIE, isSupabaseConfigured } from '@/lib/env';
import {
  getSessionCookieOptions,
  readLocalOwnerConfig,
  signDevSession,
} from '@/lib/dev-session';
import {
  signInLocalOwnerAccount,
  verifyAndSignInLocalConsumer,
} from '@/lib/data';
import { normalizeOtpCode, normalizePhoneE164 } from '@/lib/phone';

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
      { error: 'Local auth is disabled when Supabase is configured.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    phone?: string;
    token?: string;
  };
  const phone = normalizePhoneE164(String(body.phone ?? ''));
  const token = normalizeOtpCode(String(body.token ?? ''));

  if (!phone || token.length !== 6) {
    return NextResponse.json(
      { error: 'Invalid phone number or verification code.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { phone: ownerPhone, otp: ownerOtp } = readLocalOwnerConfig();

  if (!ownerPhone || !ownerOtp) {
    console.warn(
      '[auth] LOCAL_OWNER_PHONE / LOCAL_OWNER_OTP are not configured in this environment. ' +
        'Owner login is disabled until they are set in the hosting provider and the app is redeployed.'
    );
  }

  const cookieOptions = getSessionCookieOptions(request);

  // 1. Private Owner Super-Admin authentication
  if (ownerPhone && safeEqual(phone, ownerPhone)) {
    if (!ownerOtp || !safeEqual(token, ownerOtp)) {
      return NextResponse.json(
        { error: 'Invalid phone number or verification code.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const profile = await signInLocalOwnerAccount(ownerPhone);
    if (profile.is_banned) {
      return NextResponse.json(
        { error: 'This account is currently restricted.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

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
        phone: profile.phone_number ?? ownerPhone,
        role: profile.role,
        isBanned: profile.is_banned,
        displayName: profile.display_name ?? undefined,
      }),
      cookieOptions
    );
    return response;
  }

  // 2. Registered consumer account sign-in (created via Sign Up)
  try {
    const consumer = await verifyAndSignInLocalConsumer(phone, token);
    if (!consumer) {
      return NextResponse.json(
        { error: 'Invalid phone number or verification code.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        role: consumer.role,
        userId: consumer.id,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    response.cookies.set(
      DEV_SESSION_COOKIE,
      signDevSession({
        userId: consumer.id,
        phone: consumer.phone_number ?? phone,
        role: consumer.role,
        isBanned: consumer.is_banned,
        displayName: consumer.display_name ?? undefined,
      }),
      cookieOptions
    );
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to sign in.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
