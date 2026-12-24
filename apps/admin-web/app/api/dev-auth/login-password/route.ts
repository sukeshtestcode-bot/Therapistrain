import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  DEV_ACCOUNT_VAULT_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import {
  getSessionCookieOptions,
  isValidEmail,
  normalizeEmail,
  readOwnerPasswordConfig,
  signDevSession,
  verifyAccountVault,
  verifyPasswordScrypt,
} from '@/lib/dev-session';
import { signInOrCreateLocalEmailAccount } from '@/lib/data';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import type { Profile } from '@/lib/database.types';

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
      { error: 'Use Supabase email & password sign-in in Supabase mode.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const email = normalizeEmail(String(body.email ?? ''));
  const password = String(body.password ?? '');

  if (!isValidEmail(email) || !password) {
    return NextResponse.json(
      { error: 'Invalid email address or password.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const cookieOpts = getSessionCookieOptions(request);

  // 1. Optional private owner Email + Password access
  const ownerCfg = readOwnerPasswordConfig();
  if (ownerCfg.email && safeEqual(email, ownerCfg.email)) {
    if (!ownerCfg.password || !safeEqual(password, ownerCfg.password)) {
      return NextResponse.json(
        { error: 'Invalid email address or password.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const profile = await signInOrCreateLocalEmailAccount({
      email,
      displayName: 'Owner (Super Admin)',
      isOwner: true,
    });

    const response = NextResponse.json(
      { ok: true, role: profile.role, userId: profile.id },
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
    return response;
  }

  // 2. Registered consumer account in local DB
  const db = readLocalDb();
  let profile: Profile | undefined = db.profiles.find(
    (p) => p.email && normalizeEmail(p.email) === email
  );
  let verified = false;

  if (profile) {
    const storedHash = db.local_passwords?.[profile.id];
    if (storedHash && verifyPasswordScrypt(password, storedHash)) {
      verified = true;
    }
  }

  // 3. Serverless cold-instance fallback via HMAC-signed account vault cookie
  if (!verified) {
    const cookieStore = await cookies();
    const vault = verifyAccountVault(
      cookieStore.get(DEV_ACCOUNT_VAULT_COOKIE)?.value
    );
    const entry = vault.find((v) => v.e === email);
    if (entry && verifyPasswordScrypt(password, entry.h)) {
      verified = true;
      if (!profile) {
        const now = new Date().toISOString();
        profile = {
          id: entry.u,
          phone_number: entry.p ?? null,
          email: entry.e,
          display_name: entry.n,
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
      }
      if (!db.local_passwords) db.local_passwords = {};
      db.local_passwords[profile.id] = entry.h;
      writeLocalDb(db);
    }
  }

  if (!verified || !profile) {
    return NextResponse.json(
      { error: 'Invalid email address or password.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (profile.is_banned) {
    return NextResponse.json(
      { error: 'This account is currently restricted.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const response = NextResponse.json(
    { ok: true, role: profile.role, userId: profile.id },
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

  return response;
}
