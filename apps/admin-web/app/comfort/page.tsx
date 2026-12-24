import Link from 'next/link';
import ComfortLogForm from '@/components/comfort-log-form';
import ConsumerShell from '@/components/consumer-shell';
import { getConsumerDashboardData, getCurrentSession } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ComfortLogPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { status, error } = await searchParams;
  const session = await getCurrentSession();
  const { comfortLogs } = await getConsumerDashboardData(session?.userId ?? null);

  const today = new Date().toISOString().slice(0, 10);
  const todayEntry = comfortLogs.find((c) => c.log_date === today);

  return (
    <ConsumerShell activeNav="comfort">
      <div className="max-w-5xl mx-auto space-y-6 animate-fade-up">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Visual Comfort Journal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-white">
            Daily Comfort &amp; Fatigue Log
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track daily eye fatigue, dryness, and screen time to discover which break routines keep your eyes most comfortable.
          </p>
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
              Sign in with your phone number to save daily eye comfort &amp; fatigue trends.
            </p>
            <Link
              href="/login?next=/comfort"
              className="btn-fluid-primary inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign In via Phone OTP &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Fluid Slider Log Form */}
            <div id="comfort-checkin" className="scroll-mt-24 lg:col-span-2 rounded-3xl glass-panel p-6">
              <h2 className="text-base font-bold text-white mb-4">
                {todayEntry ? "Update Today's Check-In" : "Log Today's Comfort"}
              </h2>
              <ComfortLogForm
                defaultDate={today}
                initialStrain={todayEntry?.eye_strain_score ?? 4}
                initialDryness={todayEntry?.dryness_score ?? 4}
                initialScreenHours={todayEntry?.screen_hours_estimate ?? 8}
                initialNotes={todayEntry?.notes ?? ''}
                isUpdating={Boolean(todayEntry)}
              />
            </div>

            {/* Trend History */}
            <div id="comfort-history" className="scroll-mt-24 lg:col-span-3 space-y-3.5">
              <h2 className="text-base font-bold text-white">
                Recent Comfort History
              </h2>
              {comfortLogs.length === 0 ? (
                <div className="rounded-2xl glass-card p-6 text-sm text-slate-400">
                  No comfort logs recorded yet. Submit your first check-in to start tracking trends.
                </div>
              ) : (
                comfortLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl glass-card p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-white">
                        {log.log_date}
                      </span>
                      {log.screen_hours_estimate !== null && (
                        <span className="rounded-full border border-white/[0.08] bg-slate-950/70 px-3 py-0.5 text-slate-300 font-mono tabular-nums">
                          {log.screen_hours_estimate}h screen time
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs tabular-nums">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-slate-400">
                          <span>Eye Strain</span>
                          <span className="font-mono text-amber-300 font-semibold">
                            {log.eye_strain_score}/10
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-400 transition-all duration-500"
                            style={{ width: `${log.eye_strain_score * 10}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-slate-400">
                          <span>Dryness</span>
                          <span className="font-mono text-sky-300 font-semibold">
                            {log.dryness_score}/10
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-sky-400 transition-all duration-500"
                            style={{ width: `${log.dryness_score * 10}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {log.notes && (
                      <p className="text-xs text-slate-300/90 border-t border-white/[0.06] pt-2.5 leading-relaxed">
                        {log.notes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </ConsumerShell>
  );
}
