'use client';

import { useState } from 'react';
import { saveComfortLogAction } from '@/app/comfort/actions';

interface ComfortLogFormProps {
  defaultDate: string;
  initialStrain: number;
  initialDryness: number;
  initialScreenHours: number;
  initialNotes: string;
  isUpdating: boolean;
}

function strainBadge(val: number): { label: string; color: string } {
  if (val <= 3) return { label: 'Fresh & Relaxed', color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30' };
  if (val <= 6) return { label: 'Moderate Fatigue', color: 'text-amber-300 bg-amber-500/15 border-amber-400/30' };
  return { label: 'Heavy Strain', color: 'text-rose-300 bg-rose-500/15 border-rose-400/30' };
}

function drynessBadge(val: number): { label: string; color: string } {
  if (val <= 3) return { label: 'Hydrated', color: 'text-sky-300 bg-sky-500/15 border-sky-400/30' };
  if (val <= 6) return { label: 'Mild Dryness', color: 'text-amber-300 bg-amber-500/15 border-amber-400/30' };
  return { label: 'Very Dry', color: 'text-rose-300 bg-rose-500/15 border-rose-400/30' };
}

export default function ComfortLogForm({
  defaultDate,
  initialStrain,
  initialDryness,
  initialScreenHours,
  initialNotes,
  isUpdating,
}: ComfortLogFormProps) {
  const [strain, setStrain] = useState<number>(initialStrain);
  const [dryness, setDryness] = useState<number>(initialDryness);
  const [screenHours, setScreenHours] = useState<number>(initialScreenHours);

  const sBadge = strainBadge(strain);
  const dBadge = drynessBadge(dryness);

  return (
    <form action={saveComfortLogAction} className="space-y-5 text-sm">
      <div>
        <label className="block text-xs text-slate-400 mb-1.5">Date</label>
        <input
          type="date"
          name="log_date"
          defaultValue={defaultDate}
          className="w-full rounded-xl border border-white/[0.1] bg-slate-950/75 px-3.5 py-2.5 font-mono text-white focus:border-teal-400 focus:outline-none transition"
        />
      </div>

      {/* Eye Strain Fluid Slider */}
      <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-slate-950/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-slate-300">
            Eye Fatigue / Strain
          </label>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${sBadge.color}`}
          >
            {strain}/10 &middot; {sBadge.label}
          </span>
        </div>
        <input
          type="range"
          name="eye_strain_score"
          min={1}
          max={10}
          value={strain}
          onChange={(e) => setStrain(Number(e.target.value))}
          className="fluid-range w-full"
        />
        <div className="flex justify-between text-[10px] text-slate-500">
          <span>1 Fresh</span>
          <span>5 Mild</span>
          <span>10 Heavy</span>
        </div>
      </div>

      {/* Eye Dryness Fluid Slider */}
      <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-slate-950/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-slate-300">
            Eye Dryness
          </label>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${dBadge.color}`}
          >
            {dryness}/10 &middot; {dBadge.label}
          </span>
        </div>
        <input
          type="range"
          name="dryness_score"
          min={1}
          max={10}
          value={dryness}
          onChange={(e) => setDryness(Number(e.target.value))}
          className="fluid-range w-full"
        />
        <div className="flex justify-between text-[10px] text-slate-500">
          <span>1 Comfortable</span>
          <span>5 Mild</span>
          <span>10 Very Dry</span>
        </div>
      </div>

      {/* Screen Hours Fluid Slider */}
      <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-slate-950/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-slate-300">
            Estimated Screen Time
          </label>
          <span className="rounded-full border border-white/[0.1] bg-slate-900 px-2.5 py-0.5 text-xs font-mono text-teal-300 tabular-nums">
            {screenHours}h
          </span>
        </div>
        <input
          type="range"
          name="screen_hours_estimate"
          min={0}
          max={18}
          step={0.5}
          value={screenHours}
          onChange={(e) => setScreenHours(Number(e.target.value))}
          className="fluid-range w-full"
        />
      </div>

      <div>
        <label className="block text-xs text-slate-400 mb-1.5">
          Notes (Optional)
        </label>
        <textarea
          name="notes"
          rows={3}
          defaultValue={initialNotes}
          placeholder="e.g., Took 20-20-20 breaks after afternoon meetings"
          className="w-full rounded-xl border border-white/[0.1] bg-slate-950/75 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none transition"
        />
      </div>

      <button
        type="submit"
        className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white"
      >
        {isUpdating ? "Update Today's Check-In" : 'Save Comfort Check-In'}
      </button>
    </form>
  );
}
