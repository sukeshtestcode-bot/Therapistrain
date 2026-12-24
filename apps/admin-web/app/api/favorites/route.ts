import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';
import {
  getSessionCookieOptions,
  signDevFavorites,
  verifyDevFavorites,
} from '@/lib/dev-session';
import { DEV_FAVORITES_COOKIE, isSupabaseConfigured } from '@/lib/env';
import { GAME_SPEC_MAP, type PlayableMode } from '@/lib/games';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';

export const dynamic = 'force-dynamic';

function sanitizeFavorites(list: unknown): PlayableMode[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<PlayableMode>();
  for (const item of list) {
    if (typeof item === 'string' && item in GAME_SPEC_MAP) {
      seen.add(item as PlayableMode);
    }
  }
  return Array.from(seen);
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { favorites: [] },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const cookieStore = await cookies();
  const fromCookie = verifyDevFavorites(
    cookieStore.get(DEV_FAVORITES_COOKIE)?.value
  );
  if (fromCookie && fromCookie.u === session.userId) {
    return NextResponse.json(
      { favorites: sanitizeFavorites(fromCookie.m) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const saved = db.user_favorites?.[session.userId] ?? [];
    return NextResponse.json(
      { favorites: sanitizeFavorites(saved) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { favorites: [] },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in or create an account to save favorites.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    favorites?: unknown;
  };
  const favorites = sanitizeFavorites(body.favorites);

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    if (!db.user_favorites) db.user_favorites = {};
    db.user_favorites[session.userId] = favorites;
    writeLocalDb(db);
  }

  const response = NextResponse.json(
    { ok: true, favorites, persisted: 'server' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set(
    DEV_FAVORITES_COOKIE,
    signDevFavorites({ u: session.userId, m: favorites }),
    getSessionCookieOptions(request)
  );
  return response;
}
