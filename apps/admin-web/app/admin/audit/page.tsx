import { listAuditLogs, requireSuperAdminPage } from '@/lib/data';

export default async function AdminAuditPage() {
  await requireSuperAdminPage();
  const logs = await listAuditLogs(50);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Immutable Admin Audit Logs</h2>
        <p className="text-sm text-slate-400">
          Every RBAC change, Pro Comp grant, entitlement revocation, and CMS edit is recorded here.
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Payload</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                  {log.created_at.replace('T', ' ').slice(0, 19)}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-emerald-300">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-slate-300">
                  {log.admin_phone}
                </td>
                <td className="px-4 py-3 font-mono text-slate-400">
                  {log.target_phone ?? '—'}
                </td>
                <td className="px-4 py-3 font-mono text-slate-400 max-w-md truncate">
                  {JSON.stringify(log.payload)}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No audit events recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
