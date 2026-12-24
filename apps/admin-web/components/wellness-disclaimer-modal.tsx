'use client';

import { useEffect, useState } from 'react';
import { TherapiStrainLogo } from './therapistrain-logo';

interface WellnessDisclaimerModalProps {
  serverAccepted: boolean;
  isSignedIn: boolean;
}

const STORAGE_KEY = 'vw_wellness_disclaimer_accepted_v1';

export default function WellnessDisclaimerModal({
  serverAccepted,
  isSignedIn,
}: WellnessDisclaimerModalProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (serverAccepted) {
      setOpen(false);
      return;
    }
    try {
      const localAccepted = window.localStorage.getItem(STORAGE_KEY) === 'true';
      if (!localAccepted) {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, [serverAccepted]);

  if (!open) return null;

  async function handleAccept() {
    setSubmitting(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }

    if (isSignedIn) {
      await fetch('/api/disclaimer', { method: 'POST' }).catch(() => undefined);
    }
    setSubmitting(false);
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wellness-disclaimer-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-emerald-800/60 bg-slate-900 p-6 shadow-2xl space-y-4">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-teal-400 font-semibold">
            First-Launch Wellness Notice
          </p>
          <h2 id="wellness-disclaimer-title" className="pt-0.5">
            <TherapiStrainLogo size="lg" />
          </h2>
        </div>

        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>
            TherapiStrain is a general wellness and eye-ergonomics companion
            designed to support{' '}
            <strong className="text-white">
              dynamic vision training, visual comfort, eye fatigue relief,
              reaction speed, and healthy blink habits
            </strong>
            .
          </p>
          <p className="text-xs text-slate-400 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <strong>Important:</strong> TherapiStrain is not a medical device
            and is not intended to diagnose, treat, cure, or prevent any eye
            disease or alter your optical prescription. If you experience
            persistent discomfort, sudden visual changes, or eye pain, stop
            immediately and consult a licensed eye care professional. No camera
            video or biometric imagery is ever recorded or uploaded.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAccept}
          disabled={submitting}
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
        >
          {submitting ? 'Saving...' : 'I Understand — Start TherapiStrain'}
        </button>
      </div>
    </div>
  );
}
