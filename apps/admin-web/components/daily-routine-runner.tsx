'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  DAILY_WORKOUT_SEQUENCE,
  GAME_SPEC_MAP,
  type PlayableMode,
} from '@/lib/games';
import VisionGamePlayer, { type SessionResult } from './vision-game-player';

interface DailyRoutineRunnerProps {
  isPro: boolean;
  initialSpeedPreset: string;
  sequence?: readonly PlayableMode[];
  routineLabel?: string;
  routineSubtitle?: string;
  drillDurationSeconds?: number;
}

export default function DailyRoutineRunner({
  isPro,
  initialSpeedPreset,
  sequence = DAILY_WORKOUT_SEQUENCE,
  routineLabel = '3-Minute Guided Daily Workout',
  routineSubtitle = '3 Fluid Drills × 60 Seconds',
  drillDurationSeconds = 60,
}: DailyRoutineRunnerProps) {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [completedResults, setCompletedResults] = useState<SessionResult[]>([]);
  const [awaitingNext, setAwaitingNext] = useState<boolean>(false);

  const safeSequence = sequence.length > 0 ? sequence : DAILY_WORKOUT_SEQUENCE;
  const isAllDone =
    completedResults.length >= safeSequence.length && !awaitingNext;
  const currentMode = safeSequence[stepIndex] ?? safeSequence[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <div className="rounded-2xl glass-panel p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
              {routineLabel}
            </p>
            <h1 className="text-lg font-bold text-white">{routineSubtitle}</h1>
          </div>
          <span className="rounded-full border border-white/[0.08] bg-slate-950/70 px-3 py-1 text-xs font-mono text-teal-300">
            Step {Math.min(stepIndex + 1, safeSequence.length)} of{' '}
            {safeSequence.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {safeSequence.map((mode, idx) => {
            const done = idx < completedResults.length;
            const active = idx === stepIndex && !isAllDone;
            return (
              <div
                key={`${mode}-${idx}`}
                className={`rounded-xl border px-3.5 py-2 text-xs transition-all duration-300 ${
                  done
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 font-medium'
                    : active
                      ? 'border-teal-400/60 bg-teal-500/15 text-white font-semibold shadow-[0_0_20px_-8px_rgba(45,212,191,0.7)]'
                      : 'border-white/[0.07] bg-slate-950/50 text-slate-500'
                }`}
              >
                {done ? '✓ ' : `${idx + 1}. `}
                {GAME_SPEC_MAP[mode]?.shortName ?? mode}
              </div>
            );
          })}
        </div>
      </div>

      {isAllDone ? (
        <div className="animate-fade-up rounded-3xl glass-panel p-7 sm:p-9 space-y-6 border-emerald-400/30">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Planned Routine Complete
            </p>
            <h2 className="text-2xl font-bold text-white mt-1">
              Great job supporting your visual comfort today!
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            {completedResults.map((res, idx) => (
              <div
                key={`${res.mode}-${idx}`}
                className="rounded-2xl border border-white/[0.08] bg-slate-950/70 p-4 space-y-1"
              >
                <p className="text-xs text-slate-400">
                  {GAME_SPEC_MAP[res.mode]?.shortName ?? res.mode}
                </p>
                <p className="text-xl font-bold text-emerald-400">
                  {res.score} {res.mode === 'squeeze_blink' ? 'blinks' : 'pts'}
                </p>
                <p className="text-xs text-slate-500 font-mono">
                  {res.durationSeconds}s
                  {res.accuracyPct !== null ? ` · ${res.accuracyPct}% acc` : ''}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            >
              Return to Dashboard
            </button>
            <Link
              href="/plan"
              className="rounded-full border border-white/[0.1] bg-slate-900/70 px-5 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
            >
              View Weekly Plan
            </Link>
            <Link
              href="/comfort"
              className="rounded-full border border-white/[0.1] bg-slate-900/70 px-5 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
            >
              Log Comfort Score
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <VisionGamePlayer
            key={`${currentMode}-${stepIndex}`}
            mode={currentMode}
            isPro={isPro}
            isSignedIn
            initialSpeedPreset={initialSpeedPreset}
            overrideDurationSeconds={
              GAME_SPEC_MAP[currentMode]?.defaultDurationSeconds ??
              drillDurationSeconds
            }
            onSessionFinished={(res) => {
              setCompletedResults((prev) => [...prev, res]);
              setAwaitingNext(true);
            }}
          />

          {awaitingNext && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setAwaitingNext(false);
                  if (stepIndex + 1 < safeSequence.length) {
                    setStepIndex((i) => i + 1);
                  }
                }}
                className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              >
                {stepIndex + 1 < safeSequence.length
                  ? `Continue to ${GAME_SPEC_MAP[safeSequence[stepIndex + 1]]?.shortName} →`
                  : 'View Routine Summary →'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
