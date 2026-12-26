'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PlanTier } from '@/lib/database.types';

interface ProPlansClientProps {
  isPro: boolean;
  isSignedIn: boolean;
  activePlanTier: string | null;
  supabaseConfigured: boolean;
  checkoutStatus?: string | null;
  checkoutTier?: string | null;
}

interface PricingTier {
  id: Exclude<PlanTier, 'free'>;
  name: string;
  badge?: string;
  price: string;
  cadence: string;
  sublabel: string;
  highlight: boolean;
  highlights: string[];
}

const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'pro_quarterly',
    name: 'Pro Quarterly',
    price: '$14.99',
    cadence: '/ 3 months',
    sublabel: '~$5.00/mo · Flexible seasonal access',
    highlight: false,
    highlights: [
      'All 7 Pro-exclusive dynamic & color-blindness games',
      'Full Pro Research Reports & Citations library',
      'On-demand guided coaching recordings',
      'Pro Reflex (1.7x) high-speed preset',
    ],
  },
  {
    id: 'pro_yearly',
    name: 'Pro Yearly',
    badge: 'Most Popular · Save 33%',
    price: '$39.99',
    cadence: '/ year',
    sublabel: '~$3.33/mo · Billed annually',
    highlight: true,
    highlights: [
      'Everything in Pro Quarterly for 12 full months',
      'Full 7-day Weekly Plan templates with Pro drills',
      'Complete Chromatic Spectrum & Tritan color suite',
      'Unified Pro unlock across Web, Android & iOS',
    ],
  },
  {
    id: 'pro_lifetime',
    name: 'Pro Lifetime',
    badge: 'Best Long-Term Value',
    price: '$49.99',
    cadence: 'one-time',
    sublabel: 'Pay once · Permanent Pro access across devices',
    highlight: false,
    highlights: [
      'Permanent unlock — zero recurring renewals',
      'All current & future Pro dynamic & color games',
      'Lifetime access to guided coaching recordings',
      'Unified sync across Web, Android & iOS accounts',
    ],
  },
];

const COMPARISON_ROWS: ReadonlyArray<{
  category: string;
  feature: string;
  regular: string;
  pro: string;
}> = [
  {
    category: 'Training Games',
    feature: 'Dynamic Visual Training Games',
    regular: '12 Core Games',
    pro: '12 Core + 4 Pro Drills (Stroop Reflex, Dichoptic Orbit, Split-Field, Sequence Matrix)',
  },
  {
    category: 'Color Vision',
    feature: 'Color Blindness & Hue Games',
    regular: '2 Free Drills (Dot Plate, Hue Finder)',
    pro: 'All 5 Drills (+ Chromatic Gradient Sort, Blue-Yellow Tritan Radar, Camouflage Hunt)',
  },
  {
    category: 'Coaching',
    feature: 'Access to Guided Recordings',
    regular: 'Not included',
    pro: 'Unlimited Guided Blink, Eye-Fatigue Reset & Ergonomics Workshop Recordings',
  },
  {
    category: 'Research',
    feature: 'Details of Vision Research Reports',
    regular: 'Starter Ergonomics Guides',
    pro: 'Full Research Reports, Binocular Science Briefs & Citations',
  },
  {
    category: 'Planning',
    feature: '7-Day Weekly Vision Plan Builder',
    regular: 'Custom Plan (Free Drills)',
    pro: 'Full Custom Plan with All Pro, Color & High-Speed Drills',
  },
  {
    category: 'Performance',
    feature: 'Speed & Reflex Presets',
    regular: 'Gentle (0.75x) – Brisk (1.35x)',
    pro: 'Includes Pro Reflex (1.7x) Elite Speed Mode',
  },
  {
    category: 'Recovery',
    feature: 'Calm Screen Recovery (Blink & 20-20-20)',
    regular: 'Included Free (5-min cap)',
    pro: 'Included + Narrated Coaching Cadence Recordings',
  },
  {
    category: 'Analytics',
    feature: 'Activity & Comfort History',
    regular: 'Session History & Comfort Log',
    pro: 'Full Telemetry Trends & Priority Feature Releases',
  },
];

const COACHING_RECORDINGS = [
  {
    id: 'rec-fatigue-reset',
    title: '5-Minute Deep Eye-Fatigue Reset (Guided Audio)',
    duration: '5:00',
    category: 'Ergonomics Session',
    description:
      'Calm voice-paced far-gaze, shoulder release, and gentle palming break designed for post-meeting screen recovery.',
  },
  {
    id: 'rec-blink-mechanics',
    title: 'Complete Blink Mechanics & Tear-Film Workshop',
    duration: '8:20',
    category: 'Blink Science Recording',
    description:
      'Step-by-step coaching walkthrough on replacing partial screen blinks with relaxed, complete lid closure habits.',
  },
  {
    id: 'rec-color-ergonomics',
    title: 'Screen Contrast, Lighting & Color Accessibility Setup',
    duration: '11:45',
    category: 'Workspace Recording',
    description:
      'Practical guide to ambient desk lighting, monitor distance ergonomics, and high-clarity color setups for all-day comfort.',
  },
] as const;

export default function ProPlansClient({
  isPro,
  isSignedIn,
  activePlanTier,
  supabaseConfigured,
  checkoutStatus,
  checkoutTier,
}: ProPlansClientProps) {
  const router = useRouter();
  const [activatingTier, setActivatingTier] = useState<string | null>(null);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [activeRecording, setActiveRecording] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(
    checkoutStatus === 'success'
      ? `Payment received${checkoutTier ? ` for ${checkoutTier.replace('_', ' ')}` : ''}! Your Pro entitlement syncs automatically across Web, Android, and iOS—refresh in a moment if it hasn't appeared yet.`
      : checkoutStatus === 'cancelled'
        ? 'Checkout was cancelled. You can select a Pro plan whenever you are ready.'
        : null
  );

  async function handleManageBilling() {
    setOpeningPortal(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setFeedback(data.error ?? 'Could not open Stripe Billing Portal.');
    } catch {
      setFeedback('Network error opening billing portal.');
    } finally {
      setOpeningPortal(false);
    }
  }

  async function handleSelectPlan(tier: Exclude<PlanTier, 'free'>) {
    if (!isSignedIn) {
      router.push('/login?next=/pro');
      return;
    }

    setActivatingTier(tier);
    setFeedback(null);
    try {
      if (supabaseConfigured) {
        const res = await fetch('/api/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan_tier: tier }),
        });
        const data = (await res.json()) as {
          url?: string;
          error?: string;
        };
        if (res.ok && data.url) {
          window.location.href = data.url;
          return;
        }
        setFeedback(
          data.error ??
            'Could not start Stripe Checkout. Ensure STRIPE_SECRET_KEY is configured in Vercel.'
        );
        return;
      }

      const res = await fetch('/api/pro/activate-dev', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_tier: tier }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? 'Could not activate plan.');
      } else {
        setFeedback(
          `Activated ${tier.replace('_', ' ')}! All Pro games, color spectrum drills, research reports, and guided recordings are now unlocked.`
        );
        router.refresh();
      }
    } catch {
      setFeedback('Network error starting checkout.');
    } finally {
      setActivatingTier(null);
    }
  }

  return (
    <div className="space-y-12 animate-fade-up">
      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-3xl glass-panel border-amber-400/30 p-7 sm:p-10 text-center space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-sky-500/20 blur-3xl"
        />

        <div className="relative inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-200">
          <svg
            viewBox="0 0 16 16"
            fill="currentColor"
            className="h-3.5 w-3.5 text-amber-300"
            aria-hidden="true"
          >
            <path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3 4.2 13.3l.7-4.3-3.1-3 4.3-.6L8 1.5z" />
          </svg>
          {isPro
            ? `Active Pro Member${activePlanTier ? ` · ${activePlanTier}` : ''}`
            : 'TherapiStrain Pro Plans & Comparison'}
        </div>

        <h1 className="relative text-3xl sm:text-4xl font-extrabold tracking-tight text-white max-w-3xl mx-auto">
          Unlock the Full Dynamic Vision, Color Contrast &amp; Coaching Suite
        </h1>

        <p className="relative text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Compare Regular vs. Pro features including all Pro color-blindness
          games, deep-dive vision research reports, Pro Reflex 1.7x speed, and
          on-demand guided coaching recordings.
        </p>

        {feedback && (
          <div className="relative max-w-xl mx-auto rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs sm:text-sm text-emerald-200">
            {feedback}
          </div>
        )}

        {isSignedIn && isPro && supabaseConfigured && (
          <div className="relative pt-1">
            <button
              type="button"
              disabled={openingPortal}
              onClick={handleManageBilling}
              className="inline-flex items-center gap-2 rounded-full border border-teal-400/40 bg-teal-500/15 px-5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition disabled:opacity-50"
            >
              {openingPortal ? 'Opening Billing Portal...' : 'Manage Stripe Subscription & Invoices →'}
            </button>
          </div>
        )}
      </section>

      {/* 3 Pricing Cards */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {PRICING_TIERS.map((tier) => {
            const isCurrentTier = isPro && activePlanTier === tier.id;
            return (
              <div
                key={tier.id}
                className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-300 ${
                  tier.highlight
                    ? 'glass-panel border-amber-400/50 shadow-[0_24px_60px_-24px_rgba(251,191,36,0.35)]'
                    : 'glass-card hover:border-teal-400/35'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 min-h-[24px]">
                    <h2 className="text-lg font-bold text-white">{tier.name}</h2>
                    {tier.badge && (
                      <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                        {tier.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-white tabular-nums">
                        {tier.price}
                      </span>
                      <span className="text-xs text-slate-400">
                        {tier.cadence}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{tier.sublabel}</p>
                  </div>

                  <ul className="space-y-2.5 pt-2 border-t border-white/[0.07] text-xs text-slate-200">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold mt-0.5">
                          ✓
                        </span>
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2">
                  {isPro ? (
                    <div className="w-full text-center rounded-full border border-emerald-400/40 bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-200">
                      {isCurrentTier
                        ? 'Your Active Pro Plan'
                        : 'Included in Active Pro Access'}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={activatingTier !== null}
                      onClick={() => void handleSelectPlan(tier.id)}
                      className={`w-full rounded-full py-3 text-sm font-bold transition disabled:opacity-50 ${
                        tier.highlight
                          ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 text-slate-950 shadow-[0_12px_30px_-10px_rgba(251,191,36,0.7)] hover:brightness-110'
                          : 'border border-white/[0.14] bg-slate-900/90 text-white hover:border-amber-400/50 hover:bg-slate-800'
                      }`}
                    >
                      {activatingTier === tier.id
                        ? 'Activating...'
                        : !isSignedIn
                          ? `Sign In to Choose ${tier.name}`
                          : `Choose ${tier.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Unified entitlements sync seamlessly across Apple StoreKit 2 (RevenueCat on iOS), Stripe Web Checkout, and Host Admin Pro Comps. General wellness &amp; eye-ergonomics training — not a medical device.
        </p>
      </section>

      {/* Feature Comparison Matrix: Regular vs Pro */}
      <section className="space-y-4">
        <div className="text-center sm:text-left">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Side-by-Side Comparison
          </p>
          <h2 className="text-2xl font-bold text-white mt-0.5">
            Compare Regular vs. TherapiStrain Pro
          </h2>
        </div>

        <div className="rounded-3xl glass-card overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-slate-950/60 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4 text-slate-400">Feature</th>
                <th className="px-5 py-4 text-slate-300">Regular (Free)</th>
                <th className="px-5 py-4 text-amber-300">TherapiStrain Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="hover:bg-white/[0.025] transition-colors"
                >
                  <td className="px-5 py-4">
                    <span className="block text-[10px] uppercase tracking-wider text-teal-400 font-semibold">
                      {row.category}
                    </span>
                    <span className="font-semibold text-white">
                      {row.feature}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-400">{row.regular}</td>
                  <td className="px-5 py-4 text-emerald-200 font-medium">
                    <span className="inline-flex items-start gap-2">
                      <span className="text-amber-300 font-bold">★</span>
                      <span>{row.pro}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* On-Demand Guided Coaching Recordings & Research Reports */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              Pro Coaching Library
            </p>
            <h2 className="text-2xl font-bold text-white mt-0.5">
              Guided Coaching Recordings &amp; Research Reports
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              On-demand narrated ergonomics sessions and eye-comfort workshops (zero user camera recording).
            </p>
          </div>
          <Link
            href="/articles"
            className="rounded-full border border-teal-400/35 bg-teal-500/10 px-4 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/20 transition"
          >
            Browse Research Reports &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COACHING_RECORDINGS.map((rec) => {
            const playing = activeRecording === rec.id;
            return (
              <div
                key={rec.id}
                className="rounded-2xl glass-card p-5 flex flex-col justify-between gap-4 border-white/[0.09]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 font-semibold text-amber-200">
                      {rec.category}
                    </span>
                    <span className="font-mono text-slate-400">
                      {rec.duration}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{rec.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {rec.description}
                  </p>
                </div>

                {isPro ? (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveRecording(playing ? null : rec.id)
                    }
                    className={`w-full rounded-full py-2 text-xs font-semibold transition ${
                      playing
                        ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                        : 'border border-teal-400/35 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
                    }`}
                  >
                    {playing
                      ? '● Playing Guided Session (Tap to Pause)'
                      : '▶ Play Guided Recording'}
                  </button>
                ) : (
                  <div className="w-full text-center rounded-full border border-amber-400/30 bg-slate-950/75 py-2 text-xs font-semibold text-amber-300">
                    Pro Recording · Unlock Above
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
