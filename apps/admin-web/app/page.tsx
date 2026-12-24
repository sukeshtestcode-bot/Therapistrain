import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import WorkoutTabs from '@/components/workout-tabs';
import {
  getConsumerDashboardData,
  getCurrentSession,
  getUserFavorites,
} from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const session = await getCurrentSession();
  const [dashboard, initialFavorites] = await Promise.all([
    getConsumerDashboardData(session?.userId ?? null),
    getUserFavorites(session?.userId ?? null),
  ]);

  const goalMinutes = session?.profile.daily_goal_minutes ?? 3;
  const goalSeconds = goalMinutes * 60;
  const goalPct = Math.min(
    100,
    Math.round((dashboard.todaySeconds / goalSeconds) * 100)
  );

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (goalPct / 100) * ringCircumference;

  return (
    <ConsumerShell activeNav="home">
      <div className="space-y-12">
        {/* Hero: Fluid Frosted Showcase */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl glass-panel p-7 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-gradient-to-br from-emerald-500/20 via-teal-400/15 to-sky-500/20 blur-3xl"
          />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-5 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-500/10 px-3.5 py-1 text-xs font-medium text-teal-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                3-Minute Daily Routine &middot; Eye Fatigue Relief &amp; Reaction Speed
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Keep your eyes sharp, agile, and effortlessly comfortable.
                </h1>
                <p className="text-sm sm:text-[15px] text-slate-300/90 leading-relaxed max-w-xl">
                  Train dynamic visual tracking, crisp saccadic agility,
                  peripheral awareness, and healthy blink habits in 3 calm
                  minutes a day. Zero camera recording — strictly local &amp; private.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/workout/daily"
                  className="btn-fluid-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white"
                >
                  <span>Start 3-Minute Daily Workout</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
                <Link
                  href="/plan"
                  className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-500/10 px-5 py-3 text-sm font-semibold text-teal-200 hover:bg-teal-500/20 hover:border-teal-300/50 transition-all duration-200"
                >
                  Build Weekly Plan
                </Link>
                <Link
                  href="/workout/focus_20_20_20"
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-200 hover:border-teal-400/40 hover:bg-slate-800/80 transition-all duration-200"
                >
                  Quick 20-20-20 Reset
                </Link>
                {!session && (
                  <Link
                    href="/login"
                    className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-5 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition-all duration-200"
                  >
                    Sign In to Save Streaks
                  </Link>
                )}
              </div>
            </div>

            {/* Sculpted Circular Daily Goal Ring + Streak Widget */}
            <div className="w-full lg:w-80 rounded-2xl border border-white/[0.08] bg-slate-950/65 p-5 backdrop-blur-md space-y-5 shadow-inner">
              <div className="flex items-center gap-5">
                <div className="relative h-28 w-28 shrink-0">
                  <svg
                    viewBox="0 0 112 112"
                    className="h-full w-full -rotate-90"
                    aria-label={`Daily goal ${goalPct}% complete`}
                  >
                    <defs>
                      <linearGradient
                        id="goalRingGrad"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#34d399" />
                        <stop offset="50%" stopColor="#14b8a6" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      stroke="rgba(148,163,184,0.14)"
                      strokeWidth="9"
                      fill="none"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      stroke="url(#goalRingGrad)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-700 ease-out drop-shadow-[0_0_8px_rgba(20,184,166,0.55)]"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold text-white tabular-nums">
                      {goalPct}%
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      Goal
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-teal-400 font-semibold">
                    Today&apos;s Progress
                  </p>
                  <p className="text-lg font-bold text-white tabular-nums">
                    {Math.floor(dashboard.todaySeconds / 60)}m{' '}
                    {dashboard.todaySeconds % 60}s
                  </p>
                  <p className="text-xs text-slate-400">
                    of {goalMinutes}m daily target
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-white/[0.07]">
                <div className="rounded-xl bg-slate-900/75 border border-white/[0.06] p-3">
                  <p className="text-[11px] text-slate-400">Current Streak</p>
                  <p className="text-xl font-bold text-white mt-0.5 tabular-nums">
                    {session?.profile.current_streak_days ?? 0}d
                  </p>
                </div>
                <div className="rounded-xl bg-slate-900/75 border border-white/[0.06] p-3">
                  <p className="text-[11px] text-slate-400">Best Streak</p>
                  <p className="text-xl font-bold text-emerald-400 mt-0.5 tabular-nums">
                    {session?.profile.longest_streak_days ?? 0}d
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Five Tabs: Regular, Pro, Color Blindness, Calm Screen Recovery & Favorites */}
        <WorkoutTabs
          isPro={Boolean(session?.isPro)}
          isSignedIn={Boolean(session)}
          initialFavorites={initialFavorites}
          initialTab={
            tab === 'pro'
              ? 'pro'
              : tab === 'color'
                ? 'color'
                : tab === 'recovery'
                  ? 'recovery'
                  : tab === 'favorites'
                    ? 'favorites'
                    : 'regular'
          }
        />
      </div>
    </ConsumerShell>
  );
}
