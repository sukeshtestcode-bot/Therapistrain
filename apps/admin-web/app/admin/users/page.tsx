import { APP_ROLES } from '@/lib/database.types';
import {
  getAdminOverviewStats,
  listUsersWithEntitlements,
  requireSuperAdminPage,
} from '@/lib/data';
import {
  grantProComp,
  revokeEntitlement,
  updateUserAccess,
} from '../actions';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; error?: string }>;
}) {
  await requireSuperAdminPage();
  const { q = '', status, error: actionError } = await searchParams;
  const [{ users, error }, stats] = await Promise.all([
    listUsersWithEntitlements(q),
    getAdminOverviewStats(),
  ]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Users, RBAC &amp; Entitlements</h2>
          <p className="text-sm text-slate-400">
            Search user accounts by email, phone, or name, adjust permissions, or grant Pro comps.
          </p>
        </div>

        <form method="GET" className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search email, phone, or name"
            className="w-64 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500"
          >
            Search
          </button>
        </form>
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Total Users</p>
          <p className="text-2xl font-bold mt-1">{stats.totalUsers}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Active Pro Accounts</p>
          <p className="text-2xl font-bold mt-1 text-emerald-400">
            {stats.activeProCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Training Sessions</p>
          <p className="text-2xl font-bold mt-1 text-sky-400">
            {stats.totalSessions}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs text-slate-400">Published Articles</p>
          <p className="text-2xl font-bold mt-1 text-violet-400">
            {stats.publishedArticles}
          </p>
        </div>
      </div>

      {status && (
        <div className="rounded-lg border border-emerald-800/70 bg-emerald-950/50 p-3 text-sm text-emerald-300">
          {status}
        </div>
      )}

      {(error || actionError) && (
        <div className="rounded-lg border border-red-800 bg-red-950/50 p-4 text-sm text-red-300">
          {actionError ?? `Failed to load users: ${error}`}
        </div>
      )}

      <div className="space-y-4">
        {users.map((u) => {
          const activeEntitlements = (u.user_entitlements ?? []).filter((e) =>
            ['active', 'trialing', 'grace_period'].includes(e.status)
          );

          return (
            <div
              key={u.id}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-base font-semibold">
                      {u.phone_number ?? 'No phone'}
                    </span>
                    <span className="rounded bg-emerald-950/70 border border-emerald-800/50 px-2 py-0.5 text-xs text-emerald-300 font-mono">
                      {u.role}
                    </span>
                    {u.is_banned && (
                      <span className="rounded bg-red-600/20 px-2 py-0.5 text-xs font-semibold text-red-400">
                        BANNED
                      </span>
                    )}
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      Streak: {u.current_streak_days}d
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {u.display_name || 'Unnamed user'} &middot; ID: {u.id}
                  </p>
                </div>

                {/* RBAC Role & Ban Controls */}
                <form
                  action={updateUserAccess}
                  className="flex flex-wrap items-center gap-3"
                >
                  <input type="hidden" name="user_id" value={u.id} />
                  <select
                    name="role"
                    defaultValue={u.role}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm"
                  >
                    {APP_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      name="is_banned"
                      defaultChecked={u.is_banned}
                      className="accent-red-500"
                    />
                    Ban
                  </label>

                  <button
                    type="submit"
                    className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-600 transition"
                  >
                    Save Role
                  </button>
                </form>
              </div>

              {/* Active Entitlements */}
              <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs uppercase text-slate-500 font-semibold">
                    Active Plans:
                  </span>
                  {activeEntitlements.length === 0 ? (
                    <span className="text-xs text-slate-400">Free tier</span>
                  ) : (
                    activeEntitlements.map((ent) => (
                      <div
                        key={ent.id}
                        className="flex items-center gap-2 rounded-full border border-emerald-700/50 bg-emerald-950/40 px-3 py-1 text-xs text-emerald-300"
                      >
                        <span>
                          {ent.plan_tier} ({ent.source})
                          {ent.expires_at
                            ? ` · exp ${ent.expires_at.slice(0, 10)}`
                            : ' · lifetime'}
                        </span>
                        <form action={revokeEntitlement}>
                          <input
                            type="hidden"
                            name="entitlement_id"
                            value={ent.id}
                          />
                          <input type="hidden" name="user_id" value={u.id} />
                          <button
                            type="submit"
                            className="text-red-400 hover:text-red-300 underline"
                          >
                            Revoke
                          </button>
                        </form>
                      </div>
                    ))
                  )}
                </div>

                {/* Collapsible Manual Pro Comp Drawer */}
                <details className="text-xs">
                  <summary className="cursor-pointer rounded-lg border border-emerald-700 px-3 py-1.5 font-medium text-emerald-400 hover:bg-emerald-950/50">
                    + Grant Pro Comp
                  </summary>
                  <form
                    action={grantProComp}
                    className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3"
                  >
                    <input type="hidden" name="user_id" value={u.id} />
                    <select
                      name="plan_tier"
                      defaultValue="pro_yearly"
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
                    >
                      <option value="pro_quarterly">Pro Quarterly</option>
                      <option value="pro_yearly">Pro Yearly</option>
                      <option value="pro_lifetime">Pro Lifetime</option>
                    </select>
                    <input
                      type="number"
                      name="duration_days"
                      min={1}
                      placeholder="Days (blank=lifetime)"
                      className="w-36 rounded border border-slate-700 bg-slate-900 px-2 py-1"
                    />
                    <input
                      type="text"
                      name="notes"
                      placeholder="Reason (e.g., VIP optometrist)"
                      className="w-48 rounded border border-slate-700 bg-slate-900 px-2 py-1"
                    />
                    <button
                      type="submit"
                      className="rounded bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500"
                    >
                      Confirm Comp
                    </button>
                  </form>
                </details>
              </div>
            </div>
          );
        })}

        {users.length === 0 && (
          <p className="text-sm text-slate-400">No matching users found.</p>
        )}
      </div>
    </div>
  );
}
