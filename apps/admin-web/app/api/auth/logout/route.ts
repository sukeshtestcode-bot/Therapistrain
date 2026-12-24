import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { DEV_SESSION_COOKIE, isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } else {
    const cookieStore = await cookies();
    cookieStore.delete(DEV_SESSION_COOKIE);
  }

  return NextResponse.json({ ok: true });
}
