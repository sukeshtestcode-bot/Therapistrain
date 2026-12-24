import { NextResponse } from 'next/server';
import {
  DEV_FAVORITES_COOKIE,
  DEV_PROGRESS_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } else {
    const clearOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0,
    };
    response.cookies.set(DEV_SESSION_COOKIE, '', clearOpts);
    response.cookies.set(DEV_PROGRESS_COOKIE, '', clearOpts);
    response.cookies.set(DEV_FAVORITES_COOKIE, '', clearOpts);
  }

  return response;
}
