import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createOrSignInLocalDevUser } from '@/lib/data';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Local dev auth is disabled when Supabase is configured.' },
      { status: 404 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    phone?: string;
    token?: string;
  };
  const phone = String(body.phone ?? '').trim();
  const token = String(body.token ?? '').trim();

  if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
    return NextResponse.json(
      { error: 'Invalid phone number format.' },
      { status: 400 }
    );
  }

  if (token !== '123456') {
    return NextResponse.json(
      { error: 'Invalid verification code. In Local Dev Mode, use 123456.' },
      { status: 401 }
    );
  }

  const profile = await createOrSignInLocalDevUser(phone);

  if (profile.is_banned) {
    return NextResponse.json(
      { error: 'This account is currently restricted.' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    role: profile.role,
    userId: profile.id,
  });
}
