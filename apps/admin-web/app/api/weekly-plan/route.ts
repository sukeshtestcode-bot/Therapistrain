import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { createClient } from '@/lib/supabase/server';
import {
  createDefaultWeeklyPlan,
  sanitizeWeeklyPlan,
} from '@/lib/weekly-plan';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);

  if (!session) {
    return NextResponse.json(
      {
        plan: createDefaultWeeklyPlan(false),
        source: 'default',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from('weekly_plans')
      .select('plan_json')
      .eq('user_id', session.userId)
      .maybeSingle();

    const stored = data?.plan_json;
    return NextResponse.json(
      {
        plan: stored
          ? sanitizeWeeklyPlan(stored, isPro)
          : createDefaultWeeklyPlan(isPro),
        source: stored ? 'supabase' : 'default',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const db = readLocalDb();
  const stored = db.weekly_plans?.[session.userId];
  return NextResponse.json(
    {
      plan: stored
        ? sanitizeWeeklyPlan(stored, isPro)
        : createDefaultWeeklyPlan(isPro),
      source: stored ? 'saved' : 'default',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);
  const body = await request.json().catch(() => null);
  const sanitized = sanitizeWeeklyPlan(body, isPro);
  sanitized.updatedAt = new Date().toISOString();

  if (session && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.from('weekly_plans').upsert(
      {
        user_id: session.userId,
        plan_json: sanitized,
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { ok: true, saved: 'supabase', plan: sanitized },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (session && !isSupabaseConfigured()) {
    const db = readLocalDb();
    if (!db.weekly_plans) db.weekly_plans = {};
    db.weekly_plans[session.userId] = sanitized;
    writeLocalDb(db);
    return NextResponse.json(
      { ok: true, saved: 'server', plan: sanitized },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { ok: true, saved: 'local', plan: sanitized },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
