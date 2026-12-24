import Link from 'next/link';
import type { ReactNode } from 'react';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import { TherapiStrainLogo } from './therapistrain-logo';
import WellnessDisclaimerModal from './wellness-disclaimer-modal';

interface ConsumerShellProps {
  children: ReactNode;
  activeNav: 'home' | 'plan' | 'activity' | 'articles' | 'comfort' | 'settings' | 'pro';
}

export default async function ConsumerShell({
  children,
  activeNav,
}: ConsumerShellProps) {
  const session = await getCurrentSession();
  const supabaseMode = isSupabaseConfigured();

  const navItems = [
    { id: 'home', label: 'Workouts', href: '/' },
    { id: 'plan', label: 'Weekly Plan', href: '/plan' },
    { id: 'activity', label: 'Activity', href: '/activity' },
    { id: 'articles', label: 'Details of Vision', href: '/articles' },
    { id: 'comfort', label: 'Comfort Log', href: '/comfort' },
    { id: 'settings', label: 'Settings', href: '/settings' },
  ] as const;

  const displayName =
    session?.profile.display_name || session?.profile.phone_number || '';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('') || 'TS';

  return (
    <div className="aurora-bg min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <WellnessDisclaimerModal
        serverAccepted={Boolean(session?.profile.wellness_disclaimer_accepted_at)}
        isSignedIn={Boolean(session)}
      />

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-slate-950/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="group flex items-center transition-transform duration-300 hover:scale-[1.01]"
            >
              <TherapiStrainLogo
                size="lg"
                animateEye
                subtitle="Dynamic Vision & Comfort"
              />
            </Link>

            <nav className="hidden md:flex items-center gap-0.5 rounded-full border border-white/[0.07] bg-slate-900/60 p-1 text-xs">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 transition-all duration-200 ${
                    activeNav === item.id
                      ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-sky-500/20 text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] border border-teal-400/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            {!supabaseMode && (
              <span className="hidden xl:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Local Dev
              </span>
            )}

            {session ? (
              <>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.08] bg-slate-900/80 px-2.5 py-1 text-slate-200 font-medium tabular-nums">
                  <svg
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className="h-3.5 w-3.5 text-emerald-400"
                    aria-hidden="true"
                  >
                    <path d="M8.8 1.4c.3 1.7-.4 2.9-1.3 3.9-.8.9-1.5 1.8-1.5 3.1 0 1.2.9 2.2 2.1 2.2 1.3 0 2.2-1 2.2-2.4 0-.7-.2-1.4-.6-2 1.7.8 2.8 2.5 2.8 4.4 0 2.6-2 4.6-4.6 4.6S3.4 13.2 3.4 10.6c0-2.9 2.2-5.4 5.4-9.2z" />
                  </svg>
                  {session.profile.current_streak_days}d
                </span>

                {session.isPro ? (
                  <Link
                    href="/pro"
                    className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide transition ${
                      activeNav === 'pro'
                        ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                        : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:border-amber-400/50 hover:text-amber-200'
                    }`}
                  >
                    PRO
                  </Link>
                ) : (
                  <Link
                    href="/pro"
                    className="whitespace-nowrap rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1 text-[11px] font-bold tracking-wide text-amber-200 hover:bg-amber-500/25 transition"
                  >
                    ★ Go Pro
                  </Link>
                )}

                {session.isSuperAdmin && (
                  <Link
                    href="/admin/users"
                    className="whitespace-nowrap rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-medium text-sky-300 hover:bg-sky-500/20 hover:border-sky-400/50 transition-all duration-200"
                  >
                    Admin Console
                  </Link>
                )}

                <Link
                  href="/settings"
                  title={displayName}
                  className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-slate-900/80 p-1 2xl:pl-1.5 2xl:pr-3 text-slate-200 hover:border-teal-400/40 transition-all duration-200"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/30 to-sky-500/30 border border-teal-400/30 text-[10px] font-bold text-teal-200">
                    {initials}
                  </span>
                  <span className="hidden 2xl:inline max-w-[110px] truncate text-xs font-medium">
                    {displayName}
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/pro"
                  className="whitespace-nowrap rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 transition"
                >
                  ★ Pro Plans
                </Link>
                <Link
                  href="/login"
                  className="btn-fluid-primary rounded-full px-4 py-1.5 font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/admin/users"
                  className="rounded-full border border-white/[0.1] bg-slate-900/70 px-3.5 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  Admin
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Pill Nav */}
        <div className="md:hidden border-t border-white/[0.06] px-4 py-2 flex items-center gap-1.5 overflow-x-auto text-xs">
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`shrink-0 rounded-full px-3.5 py-1.5 transition ${
                activeNav === item.id
                  ? 'bg-teal-500/20 border border-teal-400/30 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-white/[0.06] py-6 text-center text-[11px] text-slate-500 px-4">
        TherapiStrain — General wellness &amp; eye-ergonomics training for visual
        comfort, reaction speed, and healthy blink habits. Not a medical device.
      </footer>
    </div>
  );
}
