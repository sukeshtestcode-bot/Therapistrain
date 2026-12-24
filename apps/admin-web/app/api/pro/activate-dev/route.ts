import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import type { PlanTier } from '@/lib/database.types';

const VALID_TIERS: readonly PlanTier[] = [
  'pro_quarterly',
  'pro_yearly',
  'pro_lifetime',
] as const;

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          'Direct dev activation is disabled when Supabase is connected. Complete checkout via Stripe Web or Apple StoreKit 2.',
      },
      { status: 400 }
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  if (process.env.NODE_ENV !== 'development' && !session.isSuperAdmin) {
    return NextResponse.json(
      {
        error:
          'Upgrade to TherapiStrain Pro inside the iOS app via Apple In-App Purchase (StoreKit 2) or Stripe Web Checkout.',
      },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    plan_tier?: string;
  };
  const tier = body.plan_tier as PlanTier;
  if (!tier || !VALID_TIERS.includes(tier)) {
    return NextResponse.json({ error: 'Invalid plan tier' }, { status: 400 });
  }

  const db = readLocalDb();
  const now = new Date().toISOString();
  const durationDays =
    tier === 'pro_quarterly' ? 90 : tier === 'pro_yearly' ? 365 : null;
  const expiresAt = durationDays
    ? new Date(Date.now() + durationDays * 86_400_000).toISOString()
    : null;

  db.user_entitlements.push({
    id: crypto.randomUUID(),
    user_id: session.userId,
    source: 'stripe_web',
    plan_tier: tier,
    status: 'active',
    external_customer_id: `dev_cus_${session.userId.slice(0, 8)}`,
    external_subscription_id: `dev_sub_${crypto.randomUUID()}`,
    is_trial: false,
    expires_at: expiresAt,
    granted_by_admin_id: null,
    notes: `Activated ${tier} via Local Dev web checkout preview`,
    created_at: now,
    updated_at: now,
  });

  writeLocalDb(db);

  return NextResponse.json({
    ok: true,
    plan_tier: tier,
    expires_at: expiresAt,
  });
}
