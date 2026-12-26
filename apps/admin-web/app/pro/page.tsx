import ConsumerShell from '@/components/consumer-shell';
import ProPlansClient from '@/components/pro-plans-client';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function ProPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; tier?: string }>;
}) {
  const [{ checkout, tier }, session] = await Promise.all([
    searchParams,
    getCurrentSession(),
  ]);

  const activeEntitlement = session?.entitlements.find(
    (e) =>
      e.plan_tier !== 'free' &&
      ['active', 'trialing', 'grace_period'].includes(e.status)
  );

  return (
    <ConsumerShell activeNav="pro">
      <ProPlansClient
        isPro={Boolean(session?.isPro)}
        isSignedIn={Boolean(session)}
        activePlanTier={activeEntitlement?.plan_tier ?? null}
        supabaseConfigured={isSupabaseConfigured()}
        checkoutStatus={checkout ?? null}
        checkoutTier={tier ?? null}
      />
    </ConsumerShell>
  );
}
