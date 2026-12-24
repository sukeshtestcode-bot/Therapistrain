import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import {
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import { signDevSession } from '@/lib/dev-session';
import {
  signInLocalOwnerAccount,
  verifyAndSignInLocalConsumer,
} from '@/lib/data';
import { normalizeOtpCode, normalizePhoneE164 } from '@/lib/phone';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function readLocalOwnerConfig(): { phone: string | null; otp: string | null } {
  let phone = process.env.LOCAL_OWNER_PHONE?.trim() ?? null;
  let otp = process.env.LOCAL_OWNER_OTP?.trim() ?? null;

  if (phone && otp) {
    return { phone: normalizePhoneE164(phone), otp: normalizeOtpCode(otp) };
  }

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
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (key === 'LOCAL_OWNER_PHONE' && !phone) phone = val;
        if (key === 'LOCAL_OWNER_OTP' && !otp) otp = val;
      }
    }
  } catch {
    // ignore fs read errors
  }

  return {
    phone: phone ? normalizePhoneE164(phone) : null,
    otp: otp ? normalizeOtpCode(otp) : null,
  };
}

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Local auth is disabled when Supabase is configured.' },
      { status: 404 }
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
      { status: 401 }
    );
  }

  const { phone: ownerPhone, otp: ownerOtp } = readLocalOwnerConfig();

  if (!ownerPhone || !ownerOtp) {
    // Server-side only (visible in hosting runtime logs); never sent to the client.
    console.warn(
      '[auth] LOCAL_OWNER_PHONE / LOCAL_OWNER_OTP are not configured in this environment. ' +
        'Owner login is disabled until they are set in the hosting provider and the app is redeployed.'
    );
  }

  // 1. Private Owner Super-Admin authentication
  if (ownerPhone && safeEqual(phone, ownerPhone)) {
    if (!ownerOtp || !safeEqual(token, ownerOtp)) {
      return NextResponse.json(
        { error: 'Invalid phone number or verification code.' },
        { status: 401 }
      );
    }

    const profile = await signInLocalOwnerAccount(ownerPhone);
    if (profile.is_banned) {
      return NextResponse.json(
        { error: 'This account is currently restricted.' },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      role: profile.role,
      userId: profile.id,
    });
    response.cookies.set(
      DEV_SESSION_COOKIE,
      signDevSession({
        userId: profile.id,
        phone: profile.phone_number ?? ownerPhone,
        role: profile.role,
        isBanned: profile.is_banned,
      }),
      {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );
    return response;
  }

  // 2. Registered consumer account sign-in (created via Sign Up)
  try {
    const consumer = await verifyAndSignInLocalConsumer(phone, token);
    if (!consumer) {
      return NextResponse.json(
        { error: 'Invalid phone number or verification code.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      role: consumer.role,
      userId: consumer.id,
    });
    response.cookies.set(
      DEV_SESSION_COOKIE,
      signDevSession({
        userId: consumer.id,
        phone: consumer.phone_number ?? phone,
        role: consumer.role,
        isBanned: consumer.is_banned,
      }),
      {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to sign in.' },
      { status: 403 }
    );
  }
}
