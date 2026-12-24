'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  GAME_SPEC_MAP,
  GAME_SPECS,
  SPEED_PRESETS,
  type PlayableMode,
} from '@/lib/games';
import {
  DAYS_OF_WEEK,
  formatDurationCompact,
  getDayTotalSeconds,
  getTodayDayKey,
  sanitizeWeeklyPlan,
  WEEKLY_PLAN_TEMPLATES,
  type DayOfWeek,
  type WeeklyPlan,
} from '@/lib/weekly-plan';
import { GameEmblem } from './game-emblem';

const LOCAL_STORAGE_KEY = 'therapistrain_weekly_plan_v1';

interface WeeklyPlanBuilderProps {
  initialPlan: WeeklyPlan;
  isPro: boolean;
  hasServerSavedPlan: boolean;
}

export default function WeeklyPlanBuilder({
  initialPlan,
  isPro,
  hasServerSavedPlan,
}: WeeklyPlanBuilderProps) {
  const [plan, setPlan] = useState<WeeklyPlan>(initialPlan);
  const [pickerDay, setPickerDay] = useState<DayOfWeek | null>(null);
  const [pickerFilter, setPickerFilter] = useState<
    'regular' | 'ergonomics' | 'color' | 'pro'
  >('regular');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const todayKey = useMemo(() => getTodayDayKey(), []);

  // Hydrate from localStorage for guests or when no server plan exists yet
  useEffect(() => {
    if (hasServerSavedPlan) return;
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPlan(sanitizeWeeklyPlan(parsed, isPro));
      }
    } catch {
      // ignore local storage errors
    }
  }, [hasServerSavedPlan, isPro]);

  const weeklySummary = useMemo(() => {
    let activeDays = 0;
    let totalDrills = 0;
    let totalSeconds = 0;
    for (const d of DAYS_OF_WEEK) {
      const dp = plan.days[d.key];
      if (!dp.isRestDay && dp.drills.length > 0) {
        activeDays += 1;
        totalDrills += dp.drills.length;
        totalSeconds += getDayTotalSeconds(dp);
      }
    }
    return { activeDays, totalDrills, totalSeconds };
  }, [plan]);

  const pickerGames = useMemo(() => {
    if (pickerFilter === 'regular') {
      return GAME_SPECS.filter((g) => !g.isProOnly && g.category === 'visual_game');
    }
    if (pickerFilter === 'ergonomics') {
      return GAME_SPECS.filter((g) => g.category === 'ergonomics');
    }
    if (pickerFilter === 'color') {
      return GAME_SPECS.filter((g) => g.category === 'color_vision');
    }
    return GAME_SPECS.filter((g) => g.isProOnly);
  }, [pickerFilter]);

  function addDrillToDay(day: DayOfWeek, mode: PlayableMode) {
    setPlan((prev) => {
      const current = prev.days[day];
      if (current.drills.length >= 6) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [day]: {
            ...current,
            isRestDay: false,
            drills: [...current.drills, mode],
          },
        },
      };
    });
    setStatusMessage(null);
  }

  function removeDrillFromDay(day: DayOfWeek, index: number) {
    setPlan((prev) => {
      const current = prev.days[day];
      const nextDrills = current.drills.filter((_, i) => i !== index);
      return {
        ...prev,
        days: {
          ...prev.days,
          [day]: {
            ...current,
            drills: nextDrills,
          },
        },
      };
    });
    setStatusMessage(null);
  }

  function toggleRestDay(day: DayOfWeek) {
    setPlan((prev) => {
      const current = prev.days[day];
      return {
        ...prev,
        days: {
          ...prev.days,
          [day]: {
            ...current,
            isRestDay: !current.isRestDay,
          },
        },
      };
    });
    setStatusMessage(null);
  }

  function updateDayNote(day: DayOfWeek, note: string) {
    setPlan((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [day]: {
          ...prev.days[day],
          note,
        },
      },
    }));
  }

  async function handleSavePlan() {
    setSaving(true);
    setStatusMessage(null);

    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // ignore storage errors
    }

    try {
      const res = await fetch('/api/weekly-plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(plan),
      });
      if (res.ok) {
        const data = (await res.json()) as { saved?: string; plan?: WeeklyPlan };
        if (data.plan) {
          setPlan(data.plan);
          try {
            window.localStorage.setItem(
              LOCAL_STORAGE_KEY,
              JSON.stringify(data.plan)
            );
          } catch {
            // ignore
          }
        }
        setStatusMessage(
          data.saved === 'server'
            ? 'Weekly vision plan saved to your profile!'
            : 'Weekly vision plan saved locally on this device.'
        );
      } else {
        setStatusMessage('Saved locally — sign in to sync across sessions.');
      }
    } catch {
      setStatusMessage('Saved locally on this device.');
    } finally {
      setSaving(false);
    }
  }

  const todayPlan = plan.days[todayKey];
  const todayHasDrills = !todayPlan.isRestDay && todayPlan.drills.length > 0;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header & Summary Card */}
      <section className="rounded-3xl glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
              Weekly Vision Routine Builder
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Build Your 7-Day Visual Comfort &amp; Training Plan
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Customize daily dynamic vision games, blink habits, and color-contrast drills for Monday through Sunday — or load a curated template in one click.
            </p>
            <p className="text-[11px] text-slate-400">
              General wellness &amp; eye-ergonomics planner for visual comfort and dynamic tracking habits — not a medical treatment plan.
            </p>
          </div>

          {/* Weekly Overview Metrics */}
          <div className="grid grid-cols-3 gap-3 shrink-0 w-full lg:w-auto tabular-nums">
            <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-400">Active Days</p>
              <p className="text-xl font-bold text-white mt-0.5">
                {weeklySummary.activeDays}/7
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-400">Weekly Drills</p>
              <p className="text-xl font-bold text-teal-300 mt-0.5">
                {weeklySummary.totalDrills}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-slate-950/70 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-400">Total Time</p>
              <p className="text-xl font-bold text-emerald-300 mt-0.5">
                {formatDurationCompact(weeklySummary.totalSeconds)}
              </p>
            </div>
          </div>
        </div>

        {/* Plan Name, Speed Preset & Save / Launch Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-2 border-t border-white/[0.07]">
          <div className="md:col-span-5">
            <label className="block text-xs text-slate-400 mb-1.5">
              Plan Name
            </label>
            <input
              type="text"
              value={plan.planName}
              onChange={(e) =>
                setPlan((prev) => ({ ...prev, planName: e.target.value }))
              }
              placeholder="e.g., My Weekly Eye Comfort Plan"
              className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none transition"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs text-slate-400 mb-1.5">
              Default Speed
            </label>
            <select
              value={plan.speedPreset}
              onChange={(e) =>
                setPlan((prev) => ({ ...prev, speedPreset: e.target.value }))
              }
              className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-teal-400 focus:outline-none transition"
            >
              {SPEED_PRESETS.map((p) => (
                <option key={p.id} value={p.id} disabled={p.proOnly && !isPro}>
                  {p.label}
                  {p.proOnly && !isPro ? ' (Pro)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => void handleSavePlan()}
              disabled={saving}
              className="btn-fluid-primary rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Weekly Plan'}
            </button>

            {todayHasDrills && (
              <Link
                href={`/workout/plan?day=${todayKey}`}
                className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
              >
                Run Today ({todayPlan.drills.length}) &rarr;
              </Link>
            )}
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200">
            {statusMessage}
          </div>
        )}
      </section>

      {/* One-Click Weekly Templates */}
      <section id="plan-templates" className="scroll-mt-24 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Quick-Start Weekly Templates
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {WEEKLY_PLAN_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setPlan(tpl.build(isPro));
                setStatusMessage(
                  `Loaded "${tpl.name}" template — customize any day and click Save Weekly Plan.`
                );
              }}
              className="text-left rounded-2xl glass-card p-4 space-y-1.5 hover:border-teal-400/45 transition-all"
            >
              <p className="text-sm font-bold text-white">{tpl.name}</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tpl.tagline}
              </p>
              <p className="text-[11px] font-semibold text-teal-300 pt-1">
                Apply Template &rarr;
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 7-Day Interactive Schedule Grid */}
      <section id="schedule-grid" className="scroll-mt-24 space-y-4">
        <h2 className="text-lg font-bold text-white">7-Day Schedule</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {DAYS_OF_WEEK.map((d) => {
            const dayPlan = plan.days[d.key];
            const isToday = d.key === todayKey;
            const totalSec = getDayTotalSeconds(dayPlan);

            return (
              <div
                key={d.key}
                className={`rounded-2xl glass-card p-5 flex flex-col justify-between gap-4 ${
                  isToday ? 'border-teal-400/50 shadow-[0_0_28px_-12px_rgba(20,184,166,0.5)]' : ''
                }`}
              >
                <div className="space-y-3.5">
                  {/* Day Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">{d.full}</h3>
                      {isToday && (
                        <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          Today
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-teal-300 tabular-nums">
                      {formatDurationCompact(totalSec)}
                    </span>
                  </div>

                  {/* Rest Day Switch */}
                  <label className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-slate-950/50 px-3 py-2 text-xs text-slate-300 cursor-pointer">
                    <span>Rest / Recovery Day</span>
                    <input
                      type="checkbox"
                      checked={dayPlan.isRestDay}
                      onChange={() => toggleRestDay(d.key)}
                      className="accent-teal-400 h-4 w-4"
                    />
                  </label>

                  {/* Planned Drill Chips */}
                  {dayPlan.isRestDay ? (
                    <div className="rounded-xl border border-dashed border-white/[0.1] bg-slate-950/30 p-4 text-center text-xs text-slate-400">
                      Rest &amp; natural outdoor far-gaze recovery day.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {dayPlan.drills.map((mode, idx) => {
                        const spec = GAME_SPEC_MAP[mode];
                        if (!spec) return null;
                        return (
                          <div
                            key={`${mode}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-slate-950/75 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
                                <GameEmblem mode={mode} className="h-3.5 w-3.5" />
                              </span>
                              <span className="truncate font-medium text-slate-100">
                                {spec.shortName}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                {spec.defaultDurationSeconds}s
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${spec.name} from ${d.full}`}
                              onClick={() => removeDrillFromDay(d.key, idx)}
                              className="shrink-0 rounded-md px-1.5 py-0.5 text-slate-500 hover:text-rose-300 hover:bg-rose-500/15 transition"
                            >
                              &times;
                            </button>
                          </div>
                        );
                      })}

                      {dayPlan.drills.length === 0 && (
                        <p className="text-xs text-slate-500 italic py-1">
                          No drills scheduled yet.
                        </p>
                      )}

                      {dayPlan.drills.length < 6 && (
                        <button
                          type="button"
                          onClick={() => setPickerDay(d.key)}
                          className="w-full rounded-xl border border-dashed border-teal-400/35 bg-teal-500/5 py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/15 transition"
                        >
                          + Add Drill to {d.short}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Day Note & Play Day Shortcut */}
                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                  <input
                    type="text"
                    value={dayPlan.note}
                    onChange={(e) => updateDayNote(d.key, e.target.value)}
                    placeholder="Routine note (e.g., 2pm break)"
                    className="w-full rounded-lg border border-white/[0.07] bg-slate-950/60 px-2.5 py-1.5 text-[11px] text-slate-300 placeholder:text-slate-600 focus:border-teal-400/50 focus:outline-none"
                  />

                  {!dayPlan.isRestDay && dayPlan.drills.length > 0 && (
                    <Link
                      href={`/workout/plan?day=${d.key}`}
                      className="block w-full text-center rounded-full border border-white/[0.1] bg-slate-900/80 py-1.5 text-[11px] font-semibold text-teal-200 hover:border-teal-400/50 hover:bg-teal-500/15 transition"
                    >
                      Play {d.short}&apos;s Plan &rarr;
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Drill Picker Modal */}
      {pickerDay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add drill to weekly plan"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl glass-panel border-teal-400/30 p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
                  Add Drill to{' '}
                  {DAYS_OF_WEEK.find((d) => d.key === pickerDay)?.full}
                </p>
                <h3 className="text-lg font-bold text-white">
                  Choose a Vision or Ergonomics Drill
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerDay(null)}
                className="rounded-full border border-white/[0.12] px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                Done
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  { id: 'regular', label: 'Regular Dynamic (12)' },
                  { id: 'ergonomics', label: 'Ergonomics (2)' },
                  { id: 'color', label: 'Color Blindness (5)' },
                  { id: 'pro', label: 'Pro Exclusive (7)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPickerFilter(tab.id)}
                  className={`rounded-full border px-3.5 py-1.5 font-medium transition ${
                    pickerFilter === tab.id
                      ? 'border-teal-400/60 bg-teal-500/20 text-white'
                      : 'border-white/[0.08] bg-slate-900/70 text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pickerGames.map((game) => {
                const locked = game.isProOnly && !isPro;
                return (
                  <button
                    key={game.mode}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      addDrillToDay(pickerDay, game.mode);
                      setPickerDay(null);
                    }}
                    className={`text-left rounded-2xl border p-3.5 flex items-start gap-3 transition ${
                      locked
                        ? 'border-white/[0.05] bg-slate-950/40 opacity-55 cursor-not-allowed'
                        : 'border-white/[0.09] bg-slate-950/75 hover:border-teal-400/50 hover:bg-slate-900'
                    }`}
                  >
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 border border-teal-400/25 text-teal-300">
                      <GameEmblem mode={game.mode} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white truncate">
                          {game.name}
                        </p>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {locked ? 'PRO' : `${game.defaultDurationSeconds}s`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                        {game.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
