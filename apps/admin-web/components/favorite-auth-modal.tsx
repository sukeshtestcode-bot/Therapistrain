'use client';

import Link from 'next/link';
import { useEffect } from 'react';

interface FavoriteAuthModalProps {
  open: boolean;
  gameName: string | null;
  nextPath?: string;
  onClose: () => void;
}

export default function FavoriteAuthModal({
  open,
  gameName,
  nextPath = '/?tab=favorites',
  onClose,
}: FavoriteAuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const encodedNext = encodeURIComponent(nextPath);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorite-auth-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-up"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-400/35 bg-slate-900/95 p-7 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)] space-y-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-gradient-to-br from-rose-500/20 via-pink-500/15 to-amber-500/15 blur-3xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300 shadow-[0_0_20px_-4px_rgba(244,63,94,0.65)]">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z" />
              </svg>
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Sign In Required
              </p>
              <h2
                id="favorite-auth-title"
                className="text-lg font-bold text-white mt-0.5"
              >
                Save Your Favorite Games
              </h2>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close sign in prompt"
            onClick={onClose}
            className="rounded-full border border-white/[0.1] bg-slate-950/70 p-2 text-slate-400 hover:text-white hover:border-white/25 transition"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <p className="relative text-sm text-slate-300 leading-relaxed">
          {gameName ? (
            <>
              Please sign in or create a free account to add{' '}
              <strong className="text-white">{gameName}</strong> to your{' '}
              <strong className="text-rose-200">Favorites</strong> tab and keep
              your personal eye-yoga lineup saved.
            </>
          ) : (
            <>
              Please sign in or create a free account to save favorite games to
              your personal <strong className="text-rose-200">Favorites</strong>{' '}
              tab and track your daily progress.
            </>
          )}
        </p>

        <div className="relative flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href={`/login?next=${encodedNext}`}
            className="btn-fluid-primary flex-1 rounded-full px-5 py-2.5 text-center text-sm font-semibold text-white"
          >
            Sign In &rarr;
          </Link>
          <Link
            href={`/login?mode=signup&next=${encodedNext}`}
            className="flex-1 rounded-full border border-teal-400/40 bg-teal-500/15 px-5 py-2.5 text-center text-sm font-semibold text-teal-200 hover:bg-teal-500/25 transition"
          >
            Create Free Account
          </Link>
        </div>

        <div className="relative text-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-200 transition"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
