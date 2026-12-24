import ConsumerShell from '@/components/consumer-shell';
import WeeklyPlanBuilder from '@/components/weekly-plan-builder';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';
import { readLocalDb } from '@/lib/local-store';
import {
  createDefaultWeeklyPlan,
  sanitizeWeeklyPlan,
} from '@/lib/weekly-plan';

export default async function WeeklyPlanPage() {
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);

  let initialPlan = createDefaultWeeklyPlan(isPro);
  let hasServerSavedPlan = false;

  if (session && !isSupabaseConfigured()) {
    const db = readLocalDb();
    const saved = db.weekly_plans?.[session.userId];
    if (saved) {
      initialPlan = sanitizeWeeklyPlan(saved, isPro);
      hasServerSavedPlan = true;
    }
  }

  return (
    <ConsumerShell activeNav="plan">
      <WeeklyPlanBuilder
        initialPlan={initialPlan}
        isPro={isPro}
        hasServerSavedPlan={hasServerSavedPlan}
      />
    </ConsumerShell>
  );
}
