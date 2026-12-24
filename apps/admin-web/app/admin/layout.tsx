import Link from 'next/link';
import type { ReactNode } from 'react';
import { TherapiStrainLogo } from '@/components/therapistrain-logo';
import { getCurrentSession, requireSuperAdminPage } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { signOutAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSuperAdminPage();
  const session = await getCurrentSession();
  const supabaseMode = isSupabaseConfigured();

  return (
    <div className="aurora-bg min-h-screen flex flex-col md:flex-row bg-slate-950 text-slate-100">
      <aside className="w-full md:w-72 border-b md:border-b-0 md:border-r border-white/[0.08] bg-slate-950/75 backdrop-blur-xl p-6 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                Host Console
              </p>
              {process.env.NODE_ENV === 'development' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                    supabaseMode
                      ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-300'
                      : 'border-amber-700/60 bg-amber-950/60 text-amber-300'
                  }`}
                >
                  {supabaseMode ? 'Supabase' : 'Local Dev'}
                </span>
              )}
            </div>
            <div className="mt-2">
              <TherapiStrainLogo size="md" animateEye />
            </div>
            {session && (
              <p className="text-xs text-slate-400 mt-1 font-mono truncate">
                {session.profile.phone_number}
              </p>
            )}
          </div>

          <nav className="flex flex-col gap-1.5 text-sm">
            <Link
              href="/admin/users"
              className="rounded-xl px-3.5 py-2.5 hover:bg-white/[0.06] transition text-slate-200"
            >
              Users, RBAC &amp; Pro Comps
            </Link>
            <Link
              href="/admin/cms"
              className="rounded-xl px-3.5 py-2.5 hover:bg-white/[0.06] transition text-slate-200"
            >
              Details of Vision CMS
            </Link>
            <Link
              href="/admin/audit"
              className="rounded-xl px-3.5 py-2.5 hover:bg-white/[0.06] transition text-slate-200"
            >
              Audit Logs
            </Link>
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4 text-xs">
          <Link
            href="/"
            className="block w-full rounded-lg border border-emerald-700/60 bg-emerald-950/40 px-3 py-2 text-center font-medium text-emerald-300 hover:bg-emerald-950 transition"
          >
            Open Consumer App &rarr;
          </Link>
          <form action={signOutAction}>
            <button
              type="submit"
              className="w-full rounded-lg border border-slate-700 px-3 py-2 text-slate-300 hover:bg-slate-800 transition"
            >
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-x-auto">{children}</main>
    </div>
  );
}
