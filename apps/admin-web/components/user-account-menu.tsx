'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FAVORITES_STORAGE_KEY } from '@/lib/favorites-client';

interface UserAccountMenuProps {
  displayName: string;
  contactSubtitle: string;
  initials: string;
  isSuperAdmin: boolean;
  isPro: boolean;
}

export default function UserAccountMenu({
  displayName,
  contactSubtitle,
  initials,
  isSuperAdmin,
  isPro,
}: UserAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      try {
        window.localStorage.removeItem(FAVORITES_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    } catch {
      // proceed to login redirect cleanly
    }
    window.location.replace('/login');
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={displayName}
        className={`inline-flex items-center gap-1.5 rounded-full border p-1 pr-2.5 text-slate-200 transition-all duration-200 ${
          open
            ? 'border-teal-400/55 bg-slate-900 text-white shadow-[0_0_20px_-6px_rgba(20,184,166,0.65)]'
            : 'border-white/[0.1] bg-slate-900/80 hover:border-teal-400/40 hover:text-white'
        }`}
      >
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/30 to-sky-500/30 border border-teal-400/35 text-[10px] font-bold text-teal-200">
          {initials}
        </span>
        <span className="hidden sm:inline max-w-[96px] xl:max-w-[124px] truncate text-xs font-medium">
          {displayName}
        </span>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-2.5 w-2.5 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-teal-300' : ''
          }`}
          aria-hidden="true"
        >
          <path d="M2.5 4.5L6 8l3.5-3.5" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl border border-white/[0.12] bg-slate-950/95 backdrop-blur-2xl p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] space-y-1 animate-fade-up"
        >
          <div className="px-3 py-2 border-b border-white/[0.07]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white truncate">
                {displayName}
              </p>
              {isPro && (
                <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                  PRO
                </span>
              )}
            </div>
            {contactSubtitle && (
              <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                {contactSubtitle}
              </p>
            )}
          </div>

          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.06] hover:text-teal-200 transition"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-4 w-4 text-teal-300 shrink-0"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <circle cx="10" cy="10" r="2.5" />
            </svg>
            <span>Settings</span>
          </Link>

          {isSuperAdmin && (
            <Link
              href="/admin/users"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-sky-300 hover:bg-sky-500/10 hover:text-sky-200 transition"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 11c1.657 0 3-1.343 3-3S13.657 5 12 5s-3 1.343-3 3 1.343 3 3 3zm0 2c-2.67 0-8 1.34-8 4v1h16v-1c0-2.66-5.33-4-8-4z"
                />
              </svg>
              <span>Admin Console</span>
            </Link>
          )}

          <div className="border-t border-white/[0.07] pt-1 mt-1">
            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition disabled:opacity-50"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h6a2 2 0 012 2v1"
                />
              </svg>
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
