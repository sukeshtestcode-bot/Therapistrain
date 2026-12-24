import { NextResponse } from 'next/server';
import { DEV_SESSION_COOKIE, isSupabaseConfigured } from '@/lib/env';
import {
  getConfiguredOwnerPhone,
  getSessionCookieOptions,
  signDevSession,
} from '@/lib/dev-session';
import { registerLocalConsumerAccount } from '@/lib/data';
import { normalizeOtpCode, normalizePhoneE164 } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Use Supabase Phone OTP signup in production mode.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    phone?: string;
    displayName?: string;
    pin?: string;
  };

  const phone = normalizePhoneE164(String(body.phone ?? ''));
  const displayName = String(body.displayName ?? '').trim();
  const pin = normalizeOtpCode(String(body.pin ?? ''));

  if (!displayName || displayName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your name (at least 2 characters).' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
    return NextResponse.json(
      { error: 'Enter a valid phone number (e.g. +1XXXXXXXXXX).' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (pin.length !== 6) {
    return NextResponse.json(
      { error: 'Choose a 6-digit numeric login code.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Never allow consumer signup to claim the private owner Super-Admin phone
  const ownerPhone = getConfiguredOwnerPhone();
  if (ownerPhone && phone === ownerPhone) {
    return NextResponse.json(
      {
        error:
          'An account with this phone number already exists. Please sign in.',
      },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const profile = await registerLocalConsumerAccount({
      phone,
      displayName,
      pin,
    });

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
        phone: profile.phone_number ?? phone,
        role: profile.role,
        isBanned: profile.is_banned,
        displayName: profile.display_name ?? undefined,
      }),
      getSessionCookieOptions(request)
    );

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create account.' },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
