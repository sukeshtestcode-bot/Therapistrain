import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';
import { GameEmblem } from '@/components/game-emblem';
import { getConsumerDashboardData, getCurrentSession } from '@/lib/data';
import { GAME_SPEC_MAP } from '@/lib/games';

export const dynamic = 'force-dynamic';

export default async function ActivityPage() {
  const session = await getCurrentSession();
  const dashboard = await getConsumerDashboardData(session?.userId ?? null, 50);

  const sessions = dashboard.recentSessions;
  const totalSeconds = sessions.reduce((sum, s) => sum + s.duration_seconds, 0);
  const accuracySessions = sessions.filter((s) => s.accuracy_pct !== null);
  const avgAccuracy =
    accuracySessions.length > 0
      ? Math.round(
          accuracySessions.reduce((sum, s) => sum + (s.accuracy_pct ?? 0), 0) /
            accuracySessions.length
        )
      : null;

  const reactionSessions = sessions.filter((s) => s.avg_reaction_ms !== null);
  const avgReaction =
    reactionSessions.length > 0
      ? Math.round(
          reactionSessions.reduce(
            (sum, s) => sum + (s.avg_reaction_ms ?? 0),
            0
          ) / reactionSessions.length
        )
      : null;

  return (
    <ConsumerShell activeNav="activity">
      <div className="space-y-7 animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
              Training History &amp; Telemetry
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-white">
              Activity &amp; Recent Sessions
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Numeric session telemetry and reaction trends — streaks update automatically after every completed drill.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/comfort"
              className="rounded-full border border-teal-500/30 bg-teal-500/10 px-4 py-2 font-medium text-teal-200 hover:bg-teal-500/20 transition"
            >
              Log Daily Eye Comfort &rarr;
            </Link>
            <Link
              href="/"
              className="btn-fluid-primary rounded-full px-4 py-2 font-semibold text-white"
            >
              Start a Drill &rarr;
            </Link>
          </div>
        </div>

        {/* Activity Summary Metric Cards */}
        <div id="activity-metrics" className="scroll-mt-24 grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="rounded-2xl glass-card p-5">
            <p className="text-xs text-slate-400">Sessions Logged</p>
            <p className="text-2xl font-bold text-white mt-1">{sessions.length}</p>
          </div>
          <div className="rounded-2xl glass-card p-5">
            <p className="text-xs text-slate-400">Total Training Time</p>
            <p className="text-2xl font-bold text-teal-300 mt-1">
              {Math.floor(totalSeconds / 60)}m {totalSeconds % 60}s
            </p>
          </div>
          <div className="rounded-2xl glass-card p-5">
            <p className="text-xs text-slate-400">Avg Accuracy</p>
            <p className="text-2xl font-bold text-emerald-300 mt-1">
              {avgAccuracy !== null ? `${avgAccuracy}%` : '—'}
            </p>
          </div>
          <div className="rounded-2xl glass-card p-5">
            <p className="text-xs text-slate-400">Avg Reaction Speed</p>
            <p className="text-2xl font-bold text-sky-300 mt-1">
              {avgReaction !== null ? `${avgReaction} ms` : '—'}
            </p>
          </div>
        </div>

        {/* Full Recent Training Sessions Table */}
        <section id="recent-sessions" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-white">
            Recent Training Sessions
          </h2>

          {sessions.length === 0 ? (
            <div className="rounded-3xl glass-panel p-7 space-y-4">
              <p className="text-sm text-slate-300">
                {session
                  ? 'No training sessions logged yet. Complete any visual drill to record your first session and start a streak!'
                  : 'Sign in with Phone OTP to save your training history, reaction speed trends, and daily streaks.'}
              </p>
              <Link
                href={session ? '/' : '/login?next=/activity'}
                className="btn-fluid-primary inline-block rounded-full px-5 py-2.5 text-sm font-semibold text-white"
              >
                {session ? 'Explore Workouts →' : 'Sign In via Phone OTP →'}
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl glass-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.07] text-slate-400 uppercase tracking-wider bg-slate-950/40">
                  <tr>
                    <th className="px-5 py-3.5">Drill</th>
                    <th className="px-5 py-3.5">Score</th>
                    <th className="px-5 py-3.5">Accuracy</th>
                    <th className="px-5 py-3.5">Reaction / Blinks</th>
                    <th className="px-5 py-3.5">Speed</th>
                    <th className="px-5 py-3.5">Duration</th>
                    <th className="px-5 py-3.5">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {sessions.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium text-white">
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
                            <GameEmblem mode={s.mode} className="h-3.5 w-3.5" />
                          </span>
                          {GAME_SPEC_MAP[s.mode]?.name ?? s.mode}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold text-emerald-300">
                        {s.score}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-300">
                        {s.accuracy_pct !== null ? `${s.accuracy_pct}%` : '—'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-300">
                        {s.avg_reaction_ms !== null
                          ? `${s.avg_reaction_ms} ms`
                          : s.blink_count_total !== null
                            ? `${s.blink_count_total} blinks`
                            : '—'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-400">
                        {s.speed_setting}x
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-400">
                        {s.duration_seconds}s
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-500">
                        {s.completed_at.replace('T', ' ').slice(0, 16)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </ConsumerShell>
  );
}
