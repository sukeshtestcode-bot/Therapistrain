import Link from 'next/link';
import { notFound } from 'next/navigation';
import ConsumerShell from '@/components/consumer-shell';
import { GameEmblem } from '@/components/game-emblem';
import VisionGamePlayer from '@/components/vision-game-player';
import { getCurrentSession } from '@/lib/data';
import {
  GAME_SPEC_MAP,
  GUEST_FREE_MODE,
  isGuestPlayable,
  type PlayableMode,
} from '@/lib/games';

export const dynamic = 'force-dynamic';

export default async function WorkoutModePage({
  params,
}: {
  params: Promise<{ mode: string }>;
}) {
  const { mode } = await params;
  if (!(mode in GAME_SPEC_MAP)) {
    notFound();
  }

  const playableMode = mode as PlayableMode;
  const spec = GAME_SPEC_MAP[playableMode];
  const session = await getCurrentSession();
  const isPro = Boolean(session?.isPro);

  // Strict server-side Login Gate: guests can ONLY play the 1 free guest game
  if (!session && !isGuestPlayable(playableMode)) {
    const guestSpec = GAME_SPEC_MAP[GUEST_FREE_MODE];
    return (
      <ConsumerShell activeNav="home">
        <div className="max-w-2xl mx-auto animate-fade-up">
          <div className="relative overflow-hidden rounded-3xl glass-panel border-teal-400/35 p-7 sm:p-10 space-y-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl"
            />

            <div className="relative flex items-start gap-4">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-teal-400/35 bg-teal-500/15 text-teal-300">
                <GameEmblem mode={playableMode} className="h-7 w-7" />
              </span>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-200">
                  {spec.isProOnly ? 'Sign In & Pro Required' : 'Sign In Required'}
                </span>
                <h1 className="text-2xl font-bold text-white">{spec.name}</h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {spec.description}
                </p>
              </div>
            </div>

            <div className="relative rounded-2xl border border-white/[0.08] bg-slate-950/65 p-5 space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p className="font-semibold text-white">
                Only 1 free preview game ({guestSpec.name}) is playable without an account.
              </p>
              <p>
                Sign in to unlock all 12 Regular Dynamic games, 2 Free Color Blindness drills, Calm Screen Recovery, Weekly Vision Plans, and saved streak tracking.
              </p>
            </div>

            <div className="relative flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/login?mode=signup&next=/workout/${playableMode}`}
                className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              >
                Create Free Account &rarr;
              </Link>
              <Link
                href={`/login?next=/workout/${playableMode}`}
                className="rounded-full border border-white/[0.14] bg-slate-900/80 px-5 py-2.5 text-sm font-medium text-white hover:border-teal-400/45 transition"
              >
                Sign In
              </Link>
              <Link
                href={`/workout/${GUEST_FREE_MODE}`}
                className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-5 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/20 transition"
              >
                Play Free Guest Game ({guestSpec.shortName})
              </Link>
            </div>
          </div>
        </div>
      </ConsumerShell>
    );
  }

  // Strict server-side Pro entitlement gate for Pro-exclusive drills
  if (spec.isProOnly && !isPro) {
    return (
      <ConsumerShell activeNav="home">
        <div className="max-w-2xl mx-auto animate-fade-up">
          <div className="relative overflow-hidden rounded-3xl glass-panel border-amber-400/35 p-7 sm:p-10 space-y-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl"
            />

            <div className="relative flex items-start gap-4">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
                <GameEmblem mode={playableMode} className="h-7 w-7" />
              </span>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  TherapiStrain Pro Exclusive
                </span>
                <h1 className="text-2xl font-bold text-white">{spec.name}</h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {spec.description}
                </p>
              </div>
            </div>

            <div className="relative rounded-2xl border border-white/[0.08] bg-slate-950/65 p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Included with TherapiStrain Pro
              </p>
              <ul className="space-y-2 text-xs text-slate-300">
                <li>&bull; 4 Pro Dynamic Vision drills (Color-Word Reflex, Dichoptic Orbit Chase, Split-Field Dual Focus, Rapid Sequence Matrix)</li>
                <li>&bull; 3 Pro Color Vision drills (Chromatic Gradient Sort, Blue-Yellow Tritan Radar, Chromatic Camouflage Hunt)</li>
                <li>&bull; Pro Reflex (1.7x) high-speed preset &amp; full Details of Vision Pro research library</li>
                <li>&bull; Unified entitlement across Pro Quarterly, Pro Yearly &amp; Pro Lifetime</li>
              </ul>
            </div>

            <div className="relative flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/pro"
                className="rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-[0_10px_28px_-10px_rgba(251,191,36,0.7)] hover:brightness-110 transition"
              >
                Compare Pro Plans &amp; Unlock &rarr;
              </Link>
              <Link
                href={spec.category === 'color_vision' ? '/?tab=color' : '/?tab=pro'}
                className="rounded-full border border-white/[0.12] bg-slate-900/70 px-5 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
              >
                &larr; Back to {spec.category === 'color_vision' ? 'Color Blindness Tab' : 'Pro Tab'}
              </Link>
            </div>
          </div>
        </div>
      </ConsumerShell>
    );
  }

  return (
    <ConsumerShell activeNav="home">
      <div className="max-w-4xl mx-auto">
        <VisionGamePlayer
          mode={playableMode}
          isPro={isPro}
          isSignedIn={Boolean(session)}
          initialSpeedPreset={session?.profile.preferred_speed_preset ?? 'standard'}
        />
      </div>
    </ConsumerShell>
  );
}
