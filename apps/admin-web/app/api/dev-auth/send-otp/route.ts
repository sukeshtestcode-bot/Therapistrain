import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Local dev auth is disabled when Supabase is configured.' },
      { status: 404 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { phone?: string };
  const phone = String(body.phone ?? '').trim();

  if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
    return NextResponse.json(
      { error: 'Enter a valid E.164 phone number (e.g. +15550109999).' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Local Dev OTP ready. Enter test code 123456 below.',
  });
}
