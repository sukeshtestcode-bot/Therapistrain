import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/data';

export const dynamic = 'force-dynamic';

/**
 * Creates a Stripe Customer Billing Portal session so Pro subscribers can
 * update cards, view invoices, switch plans, or cancel subscriptions.
 */
export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in to manage billing.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeSecret) {
    return NextResponse.json(
      { error: 'STRIPE_SECRET_KEY is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const stripeEntitlement = session.entitlements.find(
    (e) =>
      e.source === 'stripe_web' &&
      e.external_customer_id &&
      e.external_customer_id.startsWith('cus_')
  );

  let customerId = stripeEntitlement?.external_customer_id ?? null;

  // Fallback: look up Stripe customer by user's verified email
  if (!customerId && session.profile.email) {
    const searchRes = await fetch(
      `https://api.stripe.com/v1/customers?email=${encodeURIComponent(session.profile.email)}&limit=1`,
      {
        headers: { Authorization: `Bearer ${stripeSecret}` },
      }
    );
    const searchJson = (await searchRes.json().catch(() => ({}))) as {
      data?: Array<{ id: string }>;
    };
    customerId = searchJson.data?.[0]?.id ?? null;
  }

  if (!customerId) {
    return NextResponse.json(
      {
        error:
          'No Stripe billing profile found for this account yet. Subscribe via a Pro plan below first.',
      },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const origin =
    request.headers.get('origin') ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://admin-web-rho-tan.vercel.app');

  const params = new URLSearchParams();
  params.set('customer', customerId);
  params.set('return_url', `${origin}/pro`);

  const portalRes = await fetch(
    'https://api.stripe.com/v1/billing_portal/sessions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    }
  );

  const portalJson = (await portalRes.json().catch(() => ({}))) as {
    url?: string;
    error?: { message?: string };
  };

  if (!portalRes.ok || !portalJson.url) {
    return NextResponse.json(
      {
        error:
          portalJson.error?.message ??
          'Unable to open Stripe Billing Portal. Enable Customer Portal in Stripe Dashboard → Settings → Billing → Customer portal.',
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { ok: true, url: portalJson.url },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
