import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import DailyRoutineRunner from '@/components/daily-routine-runner';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { readLocalDb } from '@/lib/local-store';
import {
  createDefaultWeeklyPlan,
  DAYS_OF_WEEK,
  getTodayDayKey,
  sanitizeWeeklyPlan,
  type DayOfWeek,
} from '@/lib/weekly-plan';

export default async function RunWeeklyPlanDayPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { day } = await searchParams;
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);

  const validDayKeys = new Set<string>(DAYS_OF_WEEK.map((d) => d.key));
  const selectedDay: DayOfWeek =
    day && validDayKeys.has(day) ? (day as DayOfWeek) : getTodayDayKey();
  const dayLabel =
    DAYS_OF_WEEK.find((d) => d.key === selectedDay)?.full ?? 'Today';

  let plan = createDefaultWeeklyPlan(isPro);
  if (session && !isSupabaseConfigured()) {
    const db = readLocalDb();
    const saved = db.weekly_plans?.[session.userId];
    if (saved) {
      plan = sanitizeWeeklyPlan(saved, isPro);
    }
  }

  const dayPlan = plan.days[selectedDay];

  return (
    <ConsumerShell activeNav="plan">
      {dayPlan.isRestDay || dayPlan.drills.length === 0 ? (
        <div className="max-w-xl mx-auto rounded-3xl glass-panel p-8 text-center space-y-4">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            {plan.planName} &middot; {dayLabel}
          </p>
          <h1 className="text-2xl font-bold text-white">
            {dayLabel} is a Rest &amp; Recovery Day
          </h1>
          <p className="text-sm text-slate-300">
            Enjoy gentle outdoor far-gaze breaks today, or edit your weekly plan to add drills for {dayLabel}.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/plan"
              className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            >
              Edit Weekly Plan
            </Link>
            <Link
              href="/"
              className="rounded-full border border-white/[0.1] px-5 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
            >
              Back to Workouts
            </Link>
          </div>
        </div>
      ) : (
        <DailyRoutineRunner
          isPro={isPro}
          initialSpeedPreset={plan.speedPreset}
          sequence={dayPlan.drills}
          routineLabel={`${plan.planName} · ${dayLabel}`}
          routineSubtitle={`${dayPlan.drills.length} Planned Drills${
            dayPlan.note ? ` · ${dayPlan.note}` : ''
          }`}
        />
      )}
    </ConsumerShell>
  );
}
