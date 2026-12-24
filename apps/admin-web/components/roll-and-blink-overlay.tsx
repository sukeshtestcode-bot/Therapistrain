'use client';

import { useEffect, useState } from 'react';

export const GAMES_PER_ROLL_BLINK_BREAK = 3;
const TOTAL_BREAK_SECONDS = 18;

interface RollAndBlinkOverlayProps {
  open: boolean;
  gamesCompleted: number;
  onClose: () => void;
}

export default function RollAndBlinkOverlay({
  open,
  gamesCompleted,
  onClose,
}: RollAndBlinkOverlayProps) {
  const [stage, setStage] = useState<'prompt' | 'guiding' | 'done'>('prompt');
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!open) {
      setStage('prompt');
      setElapsedMs(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open || stage !== 'guiding') return;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const ms = now - start;
      if (ms >= TOTAL_BREAK_SECONDS * 1000) {
        setElapsedMs(TOTAL_BREAK_SECONDS * 1000);
        setStage('done');
        return;
      }
      setElapsedMs(ms);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, stage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const elapsedSec = elapsedMs / 1000;
  const remainingSec = Math.max(
    0,
    Math.ceil(TOTAL_BREAK_SECONDS - elapsedSec)
  );
  const progressPct = Math.min(
    100,
    (elapsedSec / TOTAL_BREAK_SECONDS) * 100
  );

  // 3 soothing phases: 0-6s clockwise roll, 6-12s counter-clockwise roll, 12-18s 5 full blinks
  const phaseIdx = elapsedSec < 6 ? 0 : elapsedSec < 12 ? 1 : 2;

  // Smooth orbital guide coordinates (cx=80, cy=80, r=52)
  let orbX = 80;
  let orbY = 28;
  if (phaseIdx === 0) {
    const angle = -Math.PI / 2 + (elapsedSec / 6) * Math.PI * 2;
    orbX = 80 + Math.cos(angle) * 52;
    orbY = 80 + Math.sin(angle) * 52;
  } else if (phaseIdx === 1) {
    const angle = -Math.PI / 2 - ((elapsedSec - 6) / 6) * Math.PI * 2;
    orbX = 80 + Math.cos(angle) * 52;
    orbY = 80 + Math.sin(angle) * 52;
  }

  // Blink cadence in Phase 3 (5 full blinks across 6 seconds -> 1.2s per blink)
  const blinkLocal = Math.max(0, elapsedSec - 12);
  const blinkNumber = Math.min(5, Math.floor(blinkLocal / 1.2) + 1);
  const blinkPhase = (blinkLocal % 1.2) / 1.2;
  const isEyesClosed = phaseIdx === 2 && blinkPhase < 0.45;

  const phaseTitle =
    phaseIdx === 0
      ? 'Step 1 of 3 · Roll Clockwise'
      : phaseIdx === 1
        ? 'Step 2 of 3 · Roll Counter-Clockwise'
        : `Step 3 of 3 · Slow Full Blink (${blinkNumber}/5)`;

  const phaseInstruction =
    phaseIdx === 0
      ? 'Keep your head still and gently roll your eyes clockwise following the emerald orb.'
      : phaseIdx === 1
        ? 'Reverse smoothly — roll your eyes counter-clockwise to relax your eye muscles evenly.'
        : isEyesClosed
          ? 'Close your eyelids gently and hold for a calm moment...'
          : 'Open softly and let your eyes feel refreshed.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roll-blink-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fade-up"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-teal-400/35 bg-slate-900/95 p-7 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)] space-y-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-emerald-500/20 via-teal-400/15 to-sky-500/20 blur-3xl"
        />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Eye Yoga Break &middot; {gamesCompleted} Drills Completed
            </span>
            <h2
              id="roll-blink-title"
              className="text-2xl font-bold tracking-tight text-white"
            >
              {stage === 'done'
                ? 'Eyes Refreshed!'
                : 'Pause, Roll & Blink :)'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close Roll and Blink break"
            onClick={onClose}
            className="rounded-full border border-white/[0.1] bg-slate-950/70 p-2 text-slate-400 hover:text-white hover:border-white/25 transition"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                d="M4 4l8 8M12 4l-8 8"
              />
            </svg>
          </button>
        </div>

        {/* PROMPT STATE */}
        {stage === 'prompt' && (
          <div className="relative space-y-5">
            <p className="text-sm text-slate-300 leading-relaxed">
              Great focus! You&apos;ve completed{' '}
              <strong className="text-emerald-300">
                {gamesCompleted} drills
              </strong>
              . Take a quick 18-second break to gently{' '}
              <strong className="text-white">roll your eyes in slow circles</strong>{' '}
              and take{' '}
              <strong className="text-white">5 full, relaxed blinks</strong> for
              lasting visual comfort and a hydrated tear film.
            </p>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/65 p-3 space-y-1">
                <p className="text-lg" aria-hidden="true">
                  ↻
                </p>
                <p className="text-xs font-semibold text-teal-200">
                  Roll Clockwise
                </p>
                <p className="text-[11px] text-slate-400">6 seconds</p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/65 p-3 space-y-1">
                <p className="text-lg" aria-hidden="true">
                  ↺
                </p>
                <p className="text-xs font-semibold text-sky-200">
                  Roll Counter
                </p>
                <p className="text-[11px] text-slate-400">6 seconds</p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-slate-950/65 p-3 space-y-1">
                <p className="text-lg" aria-hidden="true">
                  ✦
                </p>
                <p className="text-xs font-semibold text-emerald-200">
                  5 Full Blinks
                </p>
                <p className="text-[11px] text-slate-400">6 seconds</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setElapsedMs(0);
                  setStage('guiding');
                }}
                className="btn-fluid-primary flex-1 rounded-full px-6 py-3 text-sm font-semibold text-white"
              >
                Start 18s Roll &amp; Blink Guide &rarr;
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/[0.12] bg-slate-950/70 px-5 py-3 text-xs font-medium text-slate-300 hover:text-white hover:border-white/25 transition"
              >
                Skip for Now
              </button>
            </div>
          </div>
        )}

        {/* GUIDING STATE */}
        {stage === 'guiding' && (
          <div className="relative space-y-5">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-slate-950/75 py-6 px-4 space-y-4">
              {phaseIdx < 2 ? (
                <svg
                  viewBox="0 0 160 160"
                  className="h-40 w-40"
                  aria-label="Smooth eye roll guide"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r="52"
                    fill="none"
                    stroke="rgba(45,212,191,0.22)"
                    strokeWidth="2.5"
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="4"
                    fill="rgba(148,163,184,0.45)"
                  />
                  <text
                    x="80"
                    y="85"
                    textAnchor="middle"
                    fill="rgba(226,232,240,0.75)"
                    fontSize="20"
                  >
                    {phaseIdx === 0 ? '↻' : '↺'}
                  </text>
                  <circle
                    cx={orbX}
                    cy={orbY}
                    r="13"
                    fill="rgba(52,211,153,0.25)"
                  />
                  <circle
                    cx={orbX}
                    cy={orbY}
                    r="7"
                    fill="#34d399"
                  />
                </svg>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center gap-3">
                  <div
                    className={`h-24 w-24 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                      isEyesClosed
                        ? 'scale-75 border-teal-300 bg-teal-500/30 shadow-[0_0_32px_rgba(45,212,191,0.6)]'
                        : 'scale-100 border-emerald-400/50 bg-emerald-500/15 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                    }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      {isEyesClosed ? 'Close' : 'Open'}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-emerald-300">
                    Blink {blinkNumber} of 5
                  </span>
                </div>
              )}

              <div className="text-center space-y-1 max-w-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
                  {phaseTitle} &middot; {remainingSec}s left
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {phaseInstruction}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs text-slate-400 hover:text-white transition"
                >
                  Done Early
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DONE STATE */}
        {stage === 'done' && (
          <div className="relative space-y-5 text-center">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/45 bg-emerald-500/20 text-emerald-300 text-2xl shadow-[0_0_30px_rgba(52,211,153,0.45)]">
              ✓
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
              Nice work! Your eyes just got a soothing roll-and-blink reset. We&apos;ll gently remind you again after another {GAMES_PER_ROLL_BLINK_BREAK} drills.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-fluid-primary w-full rounded-full px-6 py-3 text-sm font-semibold text-white"
            >
              Back to Training &rarr;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
