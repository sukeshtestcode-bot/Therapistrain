import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { normalizePhoneE164 } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Local auth is disabled when Supabase is configured.' },
      { status: 404 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { phone?: string };
  const phone = normalizePhoneE164(String(body.phone ?? ''));

  if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
    return NextResponse.json(
      { error: 'Enter a valid phone number (e.g. +1XXXXXXXXXX).' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    normalizedPhone: phone,
    message: 'Enter your 6-digit verification code to continue.',
  });
}
