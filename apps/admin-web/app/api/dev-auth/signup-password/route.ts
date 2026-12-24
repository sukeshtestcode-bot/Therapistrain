import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  DEV_ACCOUNT_VAULT_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import {
  getConfiguredOwnerPhone,
  getSessionCookieOptions,
  hashPasswordScrypt,
  isValidEmail,
  normalizeEmail,
  profileIdForEmail,
  readOwnerPasswordConfig,
  signAccountVault,
  signDevSession,
  verifyAccountVault,
} from '@/lib/dev-session';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { normalizePhoneE164 } from '@/lib/phone';
import type { Profile } from '@/lib/database.types';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Use Supabase email & password signup in Supabase mode.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    displayName?: string;
    email?: string;
    password?: string;
    phone?: string;
  };

  const displayName = String(body.displayName ?? '').trim();
  const email = normalizeEmail(String(body.email ?? ''));
  const password = String(body.password ?? '');
  const rawPhone = String(body.phone ?? '').trim();
  const normalizedPhone = rawPhone ? normalizePhoneE164(rawPhone) : null;

  if (!displayName || displayName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your name (at least 2 characters).' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address (e.g. you@example.com).' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters long.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (normalizedPhone && !/^\+[1-9]\d{6,14}$/.test(normalizedPhone)) {
    return NextResponse.json(
      {
        error:
          'Optional phone number must be valid (e.g. +1XXXXXXXXXX) or left blank.',
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const ownerCfg = readOwnerPasswordConfig();
  const ownerPhone = getConfiguredOwnerPhone();
  if (
    (ownerCfg.email && email === ownerCfg.email) ||
    (ownerPhone && normalizedPhone && normalizedPhone === ownerPhone)
  ) {
    return NextResponse.json(
      { error: 'An account with these credentials already exists. Please sign in.' },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const cookieStore = await cookies();
  const vault = verifyAccountVault(
    cookieStore.get(DEV_ACCOUNT_VAULT_COOKIE)?.value
  );

  const db = readLocalDb();
  const alreadyExists =
    db.profiles.some(
      (p) =>
        (p.email && normalizeEmail(p.email) === email) ||
        (normalizedPhone && p.phone_number === normalizedPhone)
    ) || vault.some((v) => v.e === email);

  if (alreadyExists) {
    return NextResponse.json(
      {
        error:
          'An account with this email or phone number already exists. Please sign in.',
      },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const now = new Date().toISOString();
  const userId = profileIdForEmail(email);
  const passwordHash = hashPasswordScrypt(password);

  const profile: Profile = {
    id: userId,
    phone_number: normalizedPhone,
    email,
    display_name: displayName,
    role: 'free_user',
    is_banned: false,
    wellness_disclaimer_accepted_at: now,
    daily_goal_minutes: 3,
    preferred_speed_preset: 'standard',
    current_streak_days: 0,
    longest_streak_days: 0,
    last_training_date: null,
    created_at: now,
    updated_at: now,
  };

  db.profiles.unshift(profile);
  if (!db.local_passwords) db.local_passwords = {};
  db.local_passwords[userId] = passwordHash;
  writeLocalDb(db);

  const nextVault = [
    {
      u: userId,
      e: email,
      h: passwordHash,
      n: displayName,
      ...(normalizedPhone ? { p: normalizedPhone } : {}),
    },
    ...vault.filter((v) => v.e !== email),
  ];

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
      phone: normalizedPhone ?? '',
      email,
      role: profile.role,
      isBanned: profile.is_banned,
      displayName,
    }),
    cookieOpts
  );

  response.cookies.set(DEV_ACCOUNT_VAULT_COOKIE, signAccountVault(nextVault), {
    ...cookieOpts,
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
