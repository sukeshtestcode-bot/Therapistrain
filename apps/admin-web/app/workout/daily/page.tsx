import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import DailyRoutineRunner from '@/components/daily-routine-runner';
import { getCurrentSession } from '@/lib/data';
import { GAME_SPEC_MAP, GUEST_FREE_MODE } from '@/lib/games';

export const dynamic = 'force-dynamic';

export default async function DailyWorkoutPage() {
  const session = await getCurrentSession();

  if (!session) {
    const guestSpec = GAME_SPEC_MAP[GUEST_FREE_MODE];
    return (
      <ConsumerShell activeNav="home">
        <div className="max-w-xl mx-auto rounded-3xl glass-panel border-teal-400/30 p-8 text-center space-y-5 animate-fade-up">
          <span className="inline-block rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
            Sign In Required
          </span>
          <h1 className="text-2xl font-bold text-white">
            Sign In to Start the 3-Minute Daily Routine
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Without an account, you can try 1 free preview game ({guestSpec.name}). Sign in to unlock the full 3-drill guided routine and track your daily streak.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/login?next=/workout/daily"
              className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            >
              Sign In to Unlock &rarr;
            </Link>
            <Link
              href={`/workout/${GUEST_FREE_MODE}`}
              className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-5 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/20 transition"
            >
              Play Free Guest Game ({guestSpec.shortName})
            </Link>
          </div>
        </div>
      </ConsumerShell>
    );
  }

  return (
    <ConsumerShell activeNav="home">
      <DailyRoutineRunner
        isPro={Boolean(session.isPro)}
        initialSpeedPreset={session.profile.preferred_speed_preset ?? 'standard'}
      />
    </ConsumerShell>
  );
}
