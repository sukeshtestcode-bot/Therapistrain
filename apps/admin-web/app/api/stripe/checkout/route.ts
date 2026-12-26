import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';
import type { PlanTier } from '@/lib/database.types';

export const dynamic = 'force-dynamic';

type PaidTier = Exclude<PlanTier, 'free'>;

interface StripeTierSpec {
  name: string;
  description: string;
  unitAmountCents: number;
  mode: 'subscription' | 'payment';
  interval?: 'month' | 'year';
  intervalCount?: number;
  envPriceKey: string;
}

const STRIPE_TIERS: Record<PaidTier, StripeTierSpec> = {
  pro_quarterly: {
    name: 'TherapiStrain Pro Quarterly',
    description:
      'All 23 dynamic vision & color-contrast drills, 1.7x speed, guided coaching recordings, and full research library (billed every 3 months).',
    unitAmountCents: 1499,
    mode: 'subscription',
    interval: 'month',
    intervalCount: 3,
    envPriceKey: 'STRIPE_PRICE_PRO_QUARTERLY',
  },
  pro_yearly: {
    name: 'TherapiStrain Pro Yearly',
    description:
      'Best value annual unlock for all 23 dynamic vision & color-contrast drills, 1.7x speed, guided coaching recordings, and full research library.',
    unitAmountCents: 3999,
    mode: 'subscription',
    interval: 'year',
    intervalCount: 1,
    envPriceKey: 'STRIPE_PRICE_PRO_YEARLY',
  },
  pro_lifetime: {
    name: 'TherapiStrain Pro Lifetime',
    description:
      'One-time permanent Pro unlock synced across Web, Android, and iOS.',
    unitAmountCents: 4999,
    mode: 'payment',
    envPriceKey: 'STRIPE_PRICE_PRO_LIFETIME',
  },
};

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in before purchasing TherapiStrain Pro.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    plan_tier?: string;
  };
  const tier = body.plan_tier as PaidTier;
  if (!tier || !(tier in STRIPE_TIERS)) {
    return NextResponse.json(
      { error: 'Invalid plan tier selected.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeSecret) {
    return NextResponse.json(
      {
        needsSetup: true,
        error:
          'Stripe checkout is ready in code — add STRIPE_SECRET_KEY (sk_test_... or sk_live_...) in Vercel Environment Variables to launch live Stripe Checkout.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const spec = STRIPE_TIERS[tier];
  const origin =
    request.headers.get('origin') ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://admin-web-rho-tan.vercel.app');

  const params = new URLSearchParams();
  params.set('mode', spec.mode);
  params.set('success_url', `${origin}/pro?checkout=success&tier=${tier}`);
  params.set('cancel_url', `${origin}/pro?checkout=cancelled`);
  params.set('client_reference_id', session.userId);
  params.set('metadata[user_id]', session.userId);
  params.set('metadata[plan_tier]', tier);
  if (session.profile.email) {
    params.set('customer_email', session.profile.email);
  }

  const explicitPriceId = process.env[spec.envPriceKey]?.trim();
  if (explicitPriceId) {
    params.set('line_items[0][price]', explicitPriceId);
    params.set('line_items[0][quantity]', '1');
    if (spec.mode === 'subscription') {
      params.set('subscription_data[metadata][user_id]', session.userId);
      params.set('subscription_data[metadata][plan_tier]', tier);
    }
  } else {
    params.set('line_items[0][quantity]', '1');
    params.set('line_items[0][price_data][currency]', 'usd');
    params.set(
      'line_items[0][price_data][unit_amount]',
      String(spec.unitAmountCents)
    );
    params.set('line_items[0][price_data][product_data][name]', spec.name);
    params.set(
      'line_items[0][price_data][product_data][description]',
      spec.description
    );
    params.set(
      'line_items[0][price_data][product_data][tax_code]',
      'txcd_10103000'
    );
    if (spec.mode === 'subscription' && spec.interval) {
      params.set(
        'line_items[0][price_data][recurring][interval]',
        spec.interval
      );
      if (spec.intervalCount && spec.intervalCount > 1) {
        params.set(
          'line_items[0][price_data][recurring][interval_count]',
          String(spec.intervalCount)
        );
      }
      params.set('subscription_data[metadata][user_id]', session.userId);
      params.set('subscription_data[metadata][plan_tier]', tier);
    }
  }

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeSecret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const stripeData = (await stripeRes.json().catch(() => ({}))) as {
    url?: string;
    id?: string;
    error?: { message?: string };
  };

  if (!stripeRes.ok || !stripeData.url) {
    return NextResponse.json(
      {
        error:
          stripeData.error?.message ??
          'Unable to create Stripe Checkout session.',
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { ok: true, url: stripeData.url, sessionId: stripeData.id },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
