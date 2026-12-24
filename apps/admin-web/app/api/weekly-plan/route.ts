import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import {
  createDefaultWeeklyPlan,
  sanitizeWeeklyPlan,
} from '@/lib/weekly-plan';

export async function GET() {
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);

  if (!session || isSupabaseConfigured()) {
    return NextResponse.json({
      plan: createDefaultWeeklyPlan(isPro),
      source: 'default',
    });
  }

  const db = readLocalDb();
  const stored = db.weekly_plans?.[session.userId];
  return NextResponse.json({
    plan: stored ? sanitizeWeeklyPlan(stored, isPro) : createDefaultWeeklyPlan(isPro),
    source: stored ? 'saved' : 'default',
  });
}

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);
  const body = await request.json().catch(() => null);
  const sanitized = sanitizeWeeklyPlan(body, isPro);
  sanitized.updatedAt = new Date().toISOString();

  if (session && !isSupabaseConfigured()) {
    const db = readLocalDb();
    if (!db.weekly_plans) db.weekly_plans = {};
    db.weekly_plans[session.userId] = sanitized;
    writeLocalDb(db);
    return NextResponse.json({ ok: true, saved: 'server', plan: sanitized });
  }

  return NextResponse.json({ ok: true, saved: 'local', plan: sanitized });
}
