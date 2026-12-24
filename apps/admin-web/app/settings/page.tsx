import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import { getCurrentSession } from '@/lib/data';
import { SPEED_PRESETS } from '@/lib/games';

export const dynamic = 'force-dynamic';
import {
  consumerSignOutAction,
  deleteAccountAction,
  updateSettingsAction,
} from './actions';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { status, error } = await searchParams;
  const session = await getCurrentSession();

  return (
    <ConsumerShell activeNav="settings">
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Account &amp; Preferences
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-white">
            Settings
          </h1>
        </div>

        {status && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
            {status}
          </div>
        )}
        {error && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {!session ? (
          <div className="rounded-3xl glass-panel p-7 space-y-4">
            <p className="text-sm text-slate-300">
              Sign in with your phone number to manage daily workout goals, speed presets, Pro entitlements, and account privacy controls.
            </p>
            <Link
              href="/login?next=/settings"
              className="btn-fluid-primary inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign In via Phone OTP &rarr;
            </Link>
          </div>
        ) : (
          <>
            {/* Profile Preferences */}
            <section id="training-preferences" className="scroll-mt-24 rounded-3xl glass-panel p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Training Preferences
                  </h2>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {session.profile.email || session.profile.phone_number} &middot; Role: {session.profile.role}
                  </p>
                </div>
                <form action={consumerSignOutAction}>
                  <button
                    type="submit"
                    className="rounded-full border border-white/[0.12] bg-slate-900/70 px-4 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition"
                  >
                    Sign Out
                  </button>
                </form>
              </div>

              <form action={updateSettingsAction} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    name="display_name"
                    defaultValue={session.profile.display_name ?? ''}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/[0.1] bg-slate-950/75 px-3.5 py-2.5 text-white focus:border-teal-400 focus:outline-none transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Daily Goal (Minutes, 1–60)
                    </label>
                    <input
                      type="number"
                      name="daily_goal_minutes"
                      min={1}
                      max={60}
                      defaultValue={session.profile.daily_goal_minutes}
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/75 px-3.5 py-2.5 font-mono text-white focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Preferred Speed Preset
                    </label>
                    <select
                      name="preferred_speed_preset"
                      defaultValue={session.profile.preferred_speed_preset}
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/75 px-3.5 py-2.5 text-white focus:border-teal-400 focus:outline-none transition"
                    >
                      {SPEED_PRESETS.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={p.proOnly && !session.isPro}
                        >
                          {p.label}
                          {p.proOnly && !session.isPro ? ' (Pro)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
                >
                  Save Preferences
                </button>
              </form>
            </section>

            {/* Pro Membership Status */}
            <section className="rounded-3xl glass-card p-6 sm:p-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white">
                  Pro Entitlement Status
                </h2>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                      session.isPro
                        ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {session.isPro ? 'Active Pro' : 'Free Tier'}
                  </span>
                  <Link
                    href="/pro"
                    className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition"
                  >
                    Compare Plans &rarr;
                  </Link>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Unified entitlements sync across iOS StoreKit 2 (RevenueCat), Web Checkout (Stripe), and Host Admin Pro Comps (
                <code className="font-mono text-teal-300">pro_quarterly</code>,{' '}
                <code className="font-mono text-teal-300">pro_yearly</code>,{' '}
                <code className="font-mono text-teal-300">pro_lifetime</code>).
              </p>
              {session.entitlements.length > 0 && (
                <div className="space-y-2 pt-1">
                  {session.entitlements.map((e) => (
                    <div
                      key={e.id}
                      className="rounded-xl border border-white/[0.07] bg-slate-950/70 px-3.5 py-2.5 text-xs flex flex-wrap justify-between gap-2"
                    >
                      <span className="font-mono text-emerald-300">
                        {e.plan_tier} ({e.source})
                      </span>
                      <span className="text-slate-400">
                        {e.status}
                        {e.expires_at ? ` · exp ${e.expires_at.slice(0, 10)}` : ' · lifetime'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Wellness & Privacy Notice */}
            <section id="wellness-compliance" className="scroll-mt-24 rounded-3xl glass-card p-6 sm:p-7 space-y-2">
              <h2 className="text-base font-bold text-white">
                Wellness &amp; Privacy Compliance
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                TherapiStrain supports dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits. It does not diagnose, treat, or cure eye conditions or alter optical prescriptions. Zero camera video or biometric imagery is ever saved or transmitted off-device.
              </p>
              <p className="text-xs font-mono text-slate-500">
                Disclaimer accepted:{' '}
                {session.profile.wellness_disclaimer_accepted_at
                  ? session.profile.wellness_disclaimer_accepted_at.slice(0, 19).replace('T', ' ')
                  : 'Pending'}
              </p>
            </section>

            {/* Required App Store Delete Account Flow */}
            <section id="delete-account" className="scroll-mt-24 rounded-3xl border border-rose-500/30 bg-rose-950/15 backdrop-blur-md p-6 sm:p-7 space-y-3">
              <h2 className="text-base font-bold text-rose-300">Delete Account</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Permanently remove your profile, training telemetry, and daily comfort logs from TherapiStrain. This action cannot be undone.
              </p>
              <form action={deleteAccountAction} className="space-y-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    name="confirm_delete"
                    className="accent-rose-500 h-4 w-4"
                  />
                  I understand my training history and profile will be permanently deleted.
                </label>
                <button
                  type="submit"
                  className="rounded-full border border-rose-500/40 bg-rose-500/15 px-5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
                >
                  Delete My Account
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </ConsumerShell>
  );
}
