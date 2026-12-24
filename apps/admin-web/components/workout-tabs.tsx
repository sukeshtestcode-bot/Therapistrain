'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  GAME_SPECS,
  GAME_SPEC_MAP,
  isGuestPlayable,
  type GameSpec,
  type PlayableMode,
} from '@/lib/games';
import {
  readStoredFavorites,
  syncFavoritesToServer,
  writeStoredFavorites,
} from '@/lib/favorites-client';
import FavoriteAuthModal from './favorite-auth-modal';
import { GameEmblem } from './game-emblem';

export type WorkoutTabKey =
  | 'regular'
  | 'pro'
  | 'color'
  | 'recovery'
  | 'favorites';

interface WorkoutTabsProps {
  isPro: boolean;
  isSignedIn: boolean;
  initialTab?: WorkoutTabKey;
  initialFavorites?: string[];
}

const ACCENT_STYLES: Record<
  string,
  {
    iconBox: string;
    badge: string;
    glow: string;
    hoverBorder: string;
  }
> = {
  emerald: {
    iconBox: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    glow: 'from-emerald-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-emerald-400/45',
  },
  cyan: {
    iconBox: 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25',
    glow: 'from-cyan-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-cyan-400/45',
  },
  violet: {
    iconBox: 'bg-violet-500/15 border-violet-400/30 text-violet-300',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
    glow: 'from-violet-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-violet-400/45',
  },
  amber: {
    iconBox: 'bg-amber-500/15 border-amber-400/30 text-amber-300',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
    glow: 'from-amber-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-amber-400/45',
  },
  sky: {
    iconBox: 'bg-sky-500/15 border-sky-400/30 text-sky-300',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/25',
    glow: 'from-sky-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-sky-400/45',
  },
  rose: {
    iconBox: 'bg-rose-500/15 border-rose-400/30 text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
    glow: 'from-rose-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-rose-400/45',
  },
  indigo: {
    iconBox: 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
    glow: 'from-indigo-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-indigo-400/45',
  },
  teal: {
    iconBox: 'bg-teal-500/15 border-teal-400/30 text-teal-300',
    badge: 'bg-teal-500/15 text-teal-300 border-teal-500/25',
    glow: 'from-teal-500/15 via-transparent to-transparent',
    hoverBorder: 'hover:border-teal-400/45',
  },
};

function FavoriteHeartButton({
  active,
  gameName,
  onToggle,
}: {
  active: boolean;
  gameName: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={
        active
          ? `Remove ${gameName} from favorites`
          : `Add ${gameName} to favorites`
      }
      aria-pressed={active}
      title={active ? 'Remove from Favorites' : 'Save to Favorites'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
        active
          ? 'border-rose-400/60 bg-rose-500/20 text-rose-300 shadow-[0_0_16px_-4px_rgba(244,63,94,0.8)] hover:bg-rose-500/30'
          : 'border-white/[0.1] bg-slate-950/75 text-slate-400 hover:border-rose-400/45 hover:text-rose-300 hover:bg-rose-500/10'
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={active ? '0' : '1.7'}
        className={`h-4 w-4 transition-transform duration-200 ${
          active ? 'scale-110' : 'scale-100'
        }`}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z"
        />
      </svg>
    </button>
  );
}

function ProDrillCard({
  game,
  isPro,
  isFavorite,
  onToggleFavorite,
}: {
  game: GameSpec;
  isPro: boolean;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}) {
  const style = ACCENT_STYLES[game.accentColor] ?? ACCENT_STYLES.amber;
  return (
    <Link
      href={`/workout/${game.mode}`}
      className={`group relative overflow-hidden rounded-3xl glass-card glass-card-interactive p-6 flex flex-col justify-between gap-5 ${
        isPro
          ? 'border-amber-400/25 hover:border-amber-300/60'
          : 'border-amber-500/20 hover:border-amber-400/45'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${style.glow} opacity-80 group-hover:opacity-100 transition-opacity`}
      />

      <div className="relative space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-105 ${style.iconBox}`}
            >
              <GameEmblem mode={game.mode} className="h-5 w-5" />
            </span>
            <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 truncate">
              {game.badge}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isPro ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Unlocked &middot; {game.defaultDurationSeconds}s
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="h-3 w-3"
                  aria-hidden="true"
                >
                  <path d="M5 7V5a3 3 0 0 1 6 0v2h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2z" />
                </svg>
                Pro Only
              </span>
            )}
            <FavoriteHeartButton
              active={isFavorite}
              gameName={game.name}
              onToggle={onToggleFavorite}
            />
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-white group-hover:text-amber-200 transition-colors">
            {game.name}
          </h3>
          <p className="text-xs text-slate-300/90 leading-relaxed mt-1.5">
            {game.description}
          </p>
        </div>
      </div>

      <div className="relative flex items-center justify-between text-xs pt-3.5 border-t border-white/[0.07]">
        <span className="text-slate-400 truncate pr-2">{game.tagline}</span>
        <span
          className={`shrink-0 inline-flex items-center gap-1 font-semibold ${
            isPro ? 'text-emerald-300 group-hover:text-amber-200' : 'text-amber-300'
          }`}
        >
          <span>{isPro ? 'Play Pro Drill' : 'Unlock Pro'}</span>
          <span
            aria-hidden="true"
            className="inline-block transition-transform duration-300 group-hover:translate-x-1"
          >
            &rarr;
          </span>
        </span>
      </div>
    </Link>
  );
}

export default function WorkoutTabs({
  isPro,
  isSignedIn,
  initialTab = 'regular',
  initialFavorites = [],
}: WorkoutTabsProps) {
  const [activeTab, setActiveTab] = useState<WorkoutTabKey>(initialTab);
  const [favorites, setFavorites] = useState<PlayableMode[]>(() =>
    isSignedIn
      ? initialFavorites.filter((m): m is PlayableMode => m in GAME_SPEC_MAP)
      : []
  );
  const [authPromptGame, setAuthPromptGame] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Keep signed-in users' favorites synced with localStorage; clear for guests
  useEffect(() => {
    if (!isSignedIn) {
      setFavorites([]);
      return;
    }
    const local = readStoredFavorites();
    setFavorites((serverFavs) => {
      if (serverFavs.length > 0) {
        writeStoredFavorites(serverFavs);
        return serverFavs;
      }
      if (local.length > 0) {
        void syncFavoritesToServer(local);
        return local;
      }
      return serverFavs;
    });
  }, [isSignedIn]);

  const favoriteSet = new Set<PlayableMode>(favorites);

  function toggleFavorite(mode: PlayableMode) {
    if (!isSignedIn) {
      setAuthPromptGame(GAME_SPEC_MAP[mode]?.name ?? 'this game');
      return;
    }
    setFavorites((prev) => {
      const next = prev.includes(mode)
        ? prev.filter((m) => m !== mode)
        : [mode, ...prev];
      writeStoredFavorites(next);
      void syncFavoritesToServer(next);
      return next;
    });
  }

  const favoriteGames = favorites
    .map((m) => GAME_SPEC_MAP[m])
    .filter((g): g is GameSpec => Boolean(g));

  const regularVisualGames = GAME_SPECS.filter(
    (g) => !g.isProOnly && g.category === 'visual_game'
  );
  const regularErgonomicDrills = GAME_SPECS.filter(
    (g) => !g.isProOnly && g.category === 'ergonomics'
  );

  const coreProGames = GAME_SPECS.filter(
    (g) => g.isProOnly && g.category === 'visual_game'
  );
  const colorFreeGames = GAME_SPECS.filter(
    (g) => !g.isProOnly && g.category === 'color_vision'
  );
  const colorProGames = GAME_SPECS.filter(
    (g) => g.isProOnly && g.category === 'color_vision'
  );
  const totalProCount = coreProGames.length + colorProGames.length;
  const totalColorCount = colorFreeGames.length + colorProGames.length;

  return (
    <div id="workout-tabs" className="space-y-8 scroll-mt-24">
      <FavoriteAuthModal
        open={authPromptGame !== null}
        gameName={authPromptGame}
        nextPath="/?tab=favorites"
        onClose={() => setAuthPromptGame(null)}
      />

      {/* Fluid 5-Tab Switcher on one clean horizontal pill row */}
      <div className="flex flex-col gap-2.5">
        <div
          role="tablist"
          aria-label="Workout Editions and Categories"
          className="inline-flex flex-wrap xl:flex-nowrap items-center gap-1 rounded-3xl xl:rounded-full border border-white/[0.09] bg-slate-900/75 p-1.5 backdrop-blur-xl shadow-lg self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'regular'}
            onClick={() => setActiveTab('regular')}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
              activeTab === 'regular'
                ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/25 to-sky-500/20 text-white border border-teal-400/40 shadow-[0_0_24px_-8px_rgba(20,184,166,0.7)]'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            <span>Regular Version</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                activeTab === 'regular'
                  ? 'bg-teal-400/20 text-teal-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {regularVisualGames.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pro'}
            onClick={() => setActiveTab('pro')}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
              activeTab === 'pro'
                ? 'bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-teal-500/20 text-white border border-amber-400/45 shadow-[0_0_24px_-8px_rgba(251,191,36,0.6)]'
                : 'text-slate-400 hover:text-amber-200 border border-transparent'
            }`}
          >
            <svg
              viewBox="0 0 16 16"
              fill="currentColor"
              className={`h-3.5 w-3.5 ${
                activeTab === 'pro' ? 'text-amber-300' : 'text-amber-400/80'
              }`}
              aria-hidden="true"
            >
              <path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3 4.2 13.3l.7-4.3-3.1-3 4.3-.6L8 1.5z" />
            </svg>
            <span>Pro Version</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                activeTab === 'pro'
                  ? 'bg-amber-400/25 text-amber-200'
                  : 'bg-amber-500/10 text-amber-300/80'
              }`}
            >
              {totalProCount} Pro
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'color'}
            onClick={() => setActiveTab('color')}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
              activeTab === 'color'
                ? 'bg-gradient-to-r from-rose-500/25 via-amber-500/20 to-sky-500/25 text-white border border-rose-400/45 shadow-[0_0_24px_-8px_rgba(244,63,94,0.55)]'
                : 'text-slate-400 hover:text-rose-200 border border-transparent'
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-flex h-3.5 w-3.5 rounded-full bg-[conic-gradient(from_0deg,#f43f5e,#f59e0b,#10b981,#0ea5e9,#8b5cf6,#f43f5e)] shadow-[0_0_8px_rgba(244,63,94,0.4)]"
            />
            <span>Color Blindness</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                activeTab === 'color'
                  ? 'bg-rose-400/25 text-rose-100'
                  : 'bg-rose-500/10 text-rose-300/80'
              }`}
            >
              {totalColorCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recovery'}
            onClick={() => setActiveTab('recovery')}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
              activeTab === 'recovery'
                ? 'bg-gradient-to-r from-teal-500/25 via-emerald-500/20 to-cyan-500/20 text-white border border-teal-400/45 shadow-[0_0_24px_-8px_rgba(20,184,166,0.65)]'
                : 'text-slate-400 hover:text-teal-200 border border-transparent'
            }`}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className={`h-3.5 w-3.5 ${
                activeTab === 'recovery' ? 'text-teal-300' : 'text-teal-400/80'
              }`}
              aria-hidden="true"
            >
              <path d="M1.5 8c2-3.3 11-3.3 13 0-2 3.3-11 3.3-13 0z" />
              <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
            </svg>
            <span>Calm Screen Recovery</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                activeTab === 'recovery'
                  ? 'bg-teal-400/25 text-teal-100'
                  : 'bg-teal-500/10 text-teal-300/80'
              }`}
            >
              {regularErgonomicDrills.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'favorites'}
            onClick={() => setActiveTab('favorites')}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
              activeTab === 'favorites'
                ? 'bg-gradient-to-r from-rose-500/25 via-pink-500/20 to-amber-500/20 text-white border border-rose-400/45 shadow-[0_0_24px_-8px_rgba(244,63,94,0.65)]'
                : 'text-slate-400 hover:text-rose-200 border border-transparent'
            }`}
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`h-3.5 w-3.5 ${
                activeTab === 'favorites' ? 'text-rose-300' : 'text-rose-400/80'
              }`}
              aria-hidden="true"
            >
              <path d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z" />
            </svg>
            <span>Favorites</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                activeTab === 'favorites'
                  ? 'bg-rose-400/25 text-rose-100'
                  : 'bg-rose-500/10 text-rose-300/80'
              }`}
            >
              {favoriteGames.length}
            </span>
          </button>
        </div>

        <p className="text-xs text-slate-400">
          {activeTab === 'regular' &&
            '12 dynamic visual training games included free. Tap ♥ on any game to save it to Favorites.'}
          {activeTab === 'pro' &&
            (isPro
              ? 'Pro Edition active — all 7 exclusive drills & Pro Reflex 1.7x unlocked.'
              : 'Preview all 7 Pro-exclusive vision & color-contrast training games.')}
          {activeTab === 'color' &&
            'Ishihara-inspired dot plates, hue contrast & Pro chromatic spectrum drills.'}
          {activeTab === 'recovery' &&
            'Soothing blink habits & 20-20-20 far-gaze relief capped at 5 minutes.'}
          {activeTab === 'favorites' &&
            'Your personal collection of favorite eye-training drills for instant access.'}
        </p>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: REGULAR VERSION (12 DYNAMIC VISUAL GAMES ONLY)             */}
      {/* ================================================================= */}
      {activeTab === 'regular' && (
        <div
          key="tab-regular"
          role="tabpanel"
          className="space-y-6 animate-fade-up"
        >
          <section className="space-y-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
                Regular Edition &middot; Included Free
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                {regularVisualGames.length} Dynamic Visual Training Games
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Fluid 60fps drills with customizable speed presets, live reaction telemetry, and screen wake lock.
              </p>
            </div>

            {!isSignedIn && (
              <div className="rounded-2xl border border-teal-400/30 bg-teal-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <p className="text-teal-100">
                  <strong className="text-emerald-300">Guest Preview:</strong>{' '}
                  Play <strong>Teleportation Saccades</strong> free without login. Sign in to unlock all other games and track streaks.
                </p>
                <Link
                  href="/login"
                  className="btn-fluid-primary shrink-0 rounded-full px-4 py-1.5 font-semibold text-white"
                >
                  Sign In to Unlock All &rarr;
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {regularVisualGames.map((game) => {
                const style =
                  ACCENT_STYLES[game.accentColor] ?? ACCENT_STYLES.emerald;
                const guestUnlocked = isSignedIn || isGuestPlayable(game.mode);
                return (
                  <Link
                    key={game.mode}
                    href={`/workout/${game.mode}`}
                    className={`group relative overflow-hidden rounded-2xl glass-card glass-card-interactive p-5 flex flex-col justify-between gap-5 ${
                      guestUnlocked ? style.hoverBorder : 'opacity-85 hover:opacity-100 hover:border-teal-400/35'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${style.glow} opacity-70 group-hover:opacity-100 transition-opacity duration-300`}
                    />

                    <div className="relative space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${style.iconBox}`}
                          >
                            <GameEmblem mode={game.mode} className="h-5 w-5" />
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                          >
                            {game.badge}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isSignedIn && guestUnlocked ? (
                            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                              Free Trial
                            </span>
                          ) : !isSignedIn ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                              <svg
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                className="h-2.5 w-2.5 text-teal-300"
                                aria-hidden="true"
                              >
                                <path d="M5 7V5a3 3 0 0 1 6 0v2h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2z" />
                              </svg>
                              Sign In
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-950/70 border border-white/[0.07] px-2.5 py-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
                              {game.defaultDurationSeconds}s
                            </span>
                          )}
                          <FavoriteHeartButton
                            active={favoriteSet.has(game.mode)}
                            gameName={game.name}
                            onToggle={() => toggleFavorite(game.mode)}
                          />
                        </div>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-teal-200 transition-colors">
                          {game.name}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed mt-1.5">
                          {game.description}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between text-xs pt-3 border-t border-white/[0.06]">
                      <span className="text-slate-400 truncate pr-2">
                        {game.tagline}
                      </span>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 font-semibold ${
                          guestUnlocked
                            ? 'text-teal-300 group-hover:text-emerald-300'
                            : 'text-slate-300 group-hover:text-teal-200'
                        }`}
                      >
                        <span>
                          {!isSignedIn && guestUnlocked
                            ? 'Play Free'
                            : guestUnlocked
                              ? 'Play'
                              : 'Sign In to Play'}
                        </span>
                        <span
                          aria-hidden="true"
                          className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                        >
                          &rarr;
                        </span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PRO VERSION (ALL 7 PRO-EXCLUSIVE GAMES)                    */}
      {/* ================================================================= */}
      {activeTab === 'pro' && (
        <div
          key="tab-pro"
          role="tabpanel"
          className="space-y-8 animate-fade-up"
        >
          {/* Pro Status / Unlock Banner */}
          <div
            className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 border backdrop-blur-xl ${
              isPro
                ? 'border-emerald-400/35 bg-gradient-to-r from-emerald-950/50 via-slate-900/75 to-teal-950/45'
                : 'border-amber-400/35 bg-gradient-to-r from-amber-950/40 via-slate-900/80 to-slate-950/80'
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full blur-3xl ${
                isPro ? 'bg-emerald-500/20' : 'bg-amber-500/20'
              }`}
            />

            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider border-amber-400/40 bg-amber-500/15 text-amber-200">
                  <svg
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className="h-3.5 w-3.5 text-amber-300"
                    aria-hidden="true"
                  >
                    <path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3 4.2 13.3l.7-4.3-3.1-3 4.3-.6L8 1.5z" />
                  </svg>
                  {isPro ? 'TherapiStrain Pro Unlocked' : 'TherapiStrain Pro Exclusive'}
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {isPro
                    ? `${totalProCount} Pro-Exclusive Drills Ready to Play`
                    : `Unlock ${totalProCount} Pro-Exclusive Vision & Color Games`}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {isPro
                    ? 'Your Pro entitlement unlocks all advanced binocular, cognitive, split-field, and chromatic contrast drills plus Pro Reflex 1.7x speed.'
                    : 'Upgrade with Pro Quarterly, Pro Yearly, or Pro Lifetime to unlock all 7 Pro-exclusive dynamic vision & color-contrast drills plus Pro Reflex 1.7x speed.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/pro"
                  className={
                    isPro
                      ? 'rounded-full border border-amber-400/40 bg-amber-500/15 px-5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition'
                      : 'rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_10px_28px_-10px_rgba(251,191,36,0.7)] hover:brightness-110 transition'
                  }
                >
                  {isPro ? 'Compare Pro Plans & Perks →' : 'View & Compare Pro Plans →'}
                </Link>
              </div>
            </div>
          </div>

          {/* Core Pro Vision Drills */}
          <section className="space-y-4">
            <h3 className="text-base font-bold text-white">
              Pro Dynamic Vision Drills ({coreProGames.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {coreProGames.map((game) => (
                <ProDrillCard
                  key={game.mode}
                  game={game}
                  isPro={isPro}
                  isFavorite={favoriteSet.has(game.mode)}
                  onToggleFavorite={() => toggleFavorite(game.mode)}
                />
              ))}
            </div>
          </section>

          {/* Pro Color Vision Drills */}
          <section className="space-y-4">
            <h3 className="text-base font-bold text-white">
              Pro Color Blindness &amp; Spectrum Drills ({colorProGames.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {colorProGames.map((game) => (
                <ProDrillCard
                  key={game.mode}
                  game={game}
                  isPro={isPro}
                  isFavorite={favoriteSet.has(game.mode)}
                  onToggleFavorite={() => toggleFavorite(game.mode)}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: COLOR BLINDNESS / COLOR VISION (2 FREE + 3 PRO)            */}
      {/* ================================================================= */}
      {activeTab === 'color' && (
        <div
          key="tab-color"
          role="tabpanel"
          className="space-y-8 animate-fade-up"
        >
          {/* Chromatic Spectrum Banner + Wellness Note */}
          <div className="relative overflow-hidden rounded-3xl border border-rose-400/25 bg-gradient-to-r from-rose-950/35 via-slate-900/80 to-sky-950/40 p-6 sm:p-7 backdrop-blur-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-gradient-to-br from-rose-500/20 via-amber-400/15 to-sky-500/20 blur-3xl"
            />
            <div className="relative space-y-2.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-200">
                <span className="h-2 w-2 rounded-full bg-[conic-gradient(from_0deg,#f43f5e,#f59e0b,#10b981,#0ea5e9,#f43f5e)]" />
                Color Vision &amp; Hue Discrimination Suite
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Color Blindness Awareness &amp; Chromatic Contrast Games
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore Red-Green (Protan &amp; Deutan) and Blue-Yellow (Tritan) chromatic axes with Ishihara-inspired dot plates, fine hue ordering, and figure-ground color contrast drills.
              </p>
              <p className="text-[11px] text-slate-400 pt-1">
                Wellness note: Educational color-contrast &amp; hue discrimination games only — not a medical diagnosis or treatment. Consult a licensed eye care professional for clinical color-vision testing.
              </p>
            </div>
          </div>

          {/* 2 Free Color Vision Drills */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
                  Regular Access &middot; Free
                </p>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Free Color Vision Drills ({colorFreeGames.length})
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {colorFreeGames.map((game) => {
                const style =
                  ACCENT_STYLES[game.accentColor] ?? ACCENT_STYLES.rose;
                return (
                  <Link
                    key={game.mode}
                    href={`/workout/${game.mode}`}
                    className={`group relative overflow-hidden rounded-3xl glass-card glass-card-interactive p-6 flex flex-col justify-between gap-5 ${style.hoverBorder}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${style.glow} opacity-75 group-hover:opacity-100 transition-opacity`}
                    />

                    <div className="relative space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-105 ${style.iconBox}`}
                          >
                            <GameEmblem mode={game.mode} className="h-5 w-5" />
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                          >
                            {game.badge}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isSignedIn ? (
                            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300">
                              Free &middot; {game.defaultDurationSeconds}s
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                              <svg
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                className="h-2.5 w-2.5 text-teal-300"
                                aria-hidden="true"
                              >
                                <path d="M5 7V5a3 3 0 0 1 6 0v2h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2z" />
                              </svg>
                              Sign In
                            </span>
                          )}
                          <FavoriteHeartButton
                            active={favoriteSet.has(game.mode)}
                            gameName={game.name}
                            onToggle={() => toggleFavorite(game.mode)}
                          />
                        </div>
                      </div>

                      <div>
                        <h4 className="text-lg font-bold text-white group-hover:text-teal-200 transition-colors">
                          {game.name}
                        </h4>
                        <p className="text-xs text-slate-300/90 leading-relaxed mt-1.5">
                          {game.description}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between text-xs pt-3.5 border-t border-white/[0.07]">
                      <span className="text-slate-400 truncate pr-2">
                        {game.tagline}
                      </span>
                      <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-teal-300 group-hover:text-emerald-300">
                        <span>{isSignedIn ? 'Play Free' : 'Sign In to Play'}</span>
                        <span
                          aria-hidden="true"
                          className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                        >
                          &rarr;
                        </span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 3 Pro Color Vision Drills */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                  TherapiStrain Pro Exclusive
                </p>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Pro Color Vision &amp; Spectrum Drills ({colorProGames.length})
                </h3>
              </div>

              <Link
                href="/pro"
                className={
                  isPro
                    ? 'rounded-full border border-amber-400/35 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition'
                    : 'rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 transition'
                }
              >
                {isPro ? 'Compare Pro Plans →' : 'View & Compare Pro Plans →'}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {colorProGames.map((game) => (
                <ProDrillCard
                  key={game.mode}
                  game={game}
                  isPro={isPro}
                  isFavorite={favoriteSet.has(game.mode)}
                  onToggleFavorite={() => toggleFavorite(game.mode)}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: CALM SCREEN RECOVERY (EYE ERGONOMICS & BLINK COACHING)     */}
      {/* ================================================================= */}
      {activeTab === 'recovery' && (
        <div
          key="tab-recovery"
          role="tabpanel"
          className="space-y-7 animate-fade-up"
        >
          <div className="relative overflow-hidden rounded-3xl border border-teal-400/30 bg-gradient-to-r from-teal-950/45 via-slate-900/80 to-emerald-950/40 p-6 sm:p-7 backdrop-blur-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-teal-500/20 blur-3xl"
            />
            <div className="relative space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
                Calm Screen Recovery &middot; Included Free
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Eye Ergonomics &amp; Blink Coaching
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Gentle, soothing cadence sessions capped at 5 minutes max to support complete blinking, tear-film comfort, and far-gaze relief during long screen days.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {regularErgonomicDrills.map((drill) => (
              <Link
                key={drill.mode}
                href={`/workout/${drill.mode}`}
                className="group relative overflow-hidden rounded-3xl glass-card glass-card-interactive p-6 flex items-center justify-between gap-5 hover:border-teal-400/45"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -bottom-12 h-40 w-40 rounded-full bg-teal-500/10 blur-2xl group-hover:bg-teal-400/20 transition-colors duration-300"
                />
                <div className="relative flex items-start gap-4">
                  <span className="mt-0.5 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-teal-400/30 bg-teal-500/15 text-teal-300 transition-transform duration-300 group-hover:scale-105">
                    <GameEmblem mode={drill.mode} className="h-6 w-6" />
                  </span>
                  <div className="space-y-1.5">
                    <span className="inline-block rounded-full border border-teal-500/25 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300">
                      {drill.badge} &middot; {drill.defaultDurationSeconds}s
                    </span>
                    <h3 className="text-base font-bold text-white group-hover:text-teal-200 transition-colors">
                      {drill.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {drill.description}
                    </p>
                  </div>
                </div>
                <div className="relative flex items-center gap-2 shrink-0">
                  <FavoriteHeartButton
                    active={favoriteSet.has(drill.mode)}
                    gameName={drill.name}
                    onToggle={() => toggleFavorite(drill.mode)}
                  />
                  <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-4 py-2 text-xs font-semibold text-teal-200 group-hover:bg-teal-500/25 transition">
                    {isSignedIn ? 'Start →' : 'Sign In →'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: FAVORITES (USER'S SAVED QUICK-LAUNCH COLLECTION)           */}
      {/* ================================================================= */}
      {activeTab === 'favorites' && (
        <div
          key="tab-favorites"
          role="tabpanel"
          className="space-y-7 animate-fade-up"
        >
          <div className="relative overflow-hidden rounded-3xl border border-rose-400/30 bg-gradient-to-r from-rose-950/40 via-slate-900/80 to-amber-950/35 p-6 sm:p-7 backdrop-blur-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-rose-500/20 blur-3xl"
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-200">
                  ♥ Personal Favorites
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {!isSignedIn
                    ? 'Sign In to Save Your Favorite Games'
                    : favoriteGames.length > 0
                      ? `${favoriteGames.length} Saved Favorite ${favoriteGames.length === 1 ? 'Game' : 'Games'}`
                      : 'Your Favorite Games Live Here'}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {!isSignedIn
                    ? 'Create a free account or sign in to favorite games across Regular, Pro, Color Blindness, and Calm Screen Recovery.'
                    : favoriteGames.length > 0
                      ? 'Quick-launch your go-to dynamic vision, color contrast, and screen recovery drills in one click.'
                      : 'Tap the heart icon on any game card across Regular, Pro, Color Blindness, or Calm Screen Recovery to pin it here.'}
                </p>
              </div>
              {!isSignedIn ? (
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    href="/login?next=%2F%3Ftab%3Dfavorites"
                    className="btn-fluid-primary rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Sign In &rarr;
                  </Link>
                  <Link
                    href="/login?mode=signup&next=%2F%3Ftab%3Dfavorites"
                    className="rounded-full border border-teal-400/40 bg-teal-500/15 px-5 py-2.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                  >
                    Create Free Account
                  </Link>
                </div>
              ) : (
                favoriteGames.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('regular')}
                    className="btn-fluid-primary shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    Browse Regular Games &rarr;
                  </button>
                )
              )}
            </div>
          </div>

          {favoriteGames.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteGames.map((game) => {
                if (game.isProOnly) {
                  return (
                    <ProDrillCard
                      key={game.mode}
                      game={game}
                      isPro={isPro}
                      isFavorite={favoriteSet.has(game.mode)}
                      onToggleFavorite={() => toggleFavorite(game.mode)}
                    />
                  );
                }

                const style =
                  ACCENT_STYLES[game.accentColor] ?? ACCENT_STYLES.emerald;
                const guestUnlocked = isSignedIn || isGuestPlayable(game.mode);
                return (
                  <Link
                    key={game.mode}
                    href={`/workout/${game.mode}`}
                    className={`group relative overflow-hidden rounded-2xl glass-card glass-card-interactive p-5 flex flex-col justify-between gap-5 ${
                      guestUnlocked
                        ? style.hoverBorder
                        : 'opacity-85 hover:opacity-100 hover:border-teal-400/35'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${style.glow} opacity-70 group-hover:opacity-100 transition-opacity duration-300`}
                    />

                    <div className="relative space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${style.iconBox}`}
                          >
                            <GameEmblem mode={game.mode} className="h-5 w-5" />
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold truncate ${style.badge}`}
                          >
                            {game.badge}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="rounded-full bg-slate-950/70 border border-white/[0.07] px-2.5 py-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
                            {game.defaultDurationSeconds}s
                          </span>
                          <FavoriteHeartButton
                            active={favoriteSet.has(game.mode)}
                            gameName={game.name}
                            onToggle={() => toggleFavorite(game.mode)}
                          />
                        </div>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-teal-200 transition-colors">
                          {game.name}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed mt-1.5">
                          {game.description}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between text-xs pt-3 border-t border-white/[0.06]">
                      <span className="text-slate-400 truncate pr-2">
                        {game.tagline}
                      </span>
                      <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-teal-300 group-hover:text-emerald-300">
                        <span>
                          {!isSignedIn && guestUnlocked
                            ? 'Play Free'
                            : guestUnlocked
                              ? 'Play'
                              : 'Sign In to Play'}
                        </span>
                        <span
                          aria-hidden="true"
                          className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                        >
                          &rarr;
                        </span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : !isSignedIn ? (
            <div className="rounded-3xl border border-dashed border-rose-400/25 bg-slate-950/55 p-10 text-center space-y-4">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <path d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z" />
                </svg>
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-base font-semibold text-white">
                  Sign in or sign up to unlock Favorites
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Favorite games are saved to your personal profile so you can quickly launch your preferred eye-yoga drills every day.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href="/login?next=%2F%3Ftab%3Dfavorites"
                  className="btn-fluid-primary rounded-full px-6 py-2.5 text-xs font-semibold text-white"
                >
                  Sign In &rarr;
                </Link>
                <Link
                  href="/login?mode=signup&next=%2F%3Ftab%3Dfavorites"
                  className="rounded-full border border-teal-400/40 bg-teal-500/15 px-6 py-2.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/[0.12] bg-slate-950/50 p-10 text-center space-y-4">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z"
                  />
                </svg>
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-base font-semibold text-white">
                  No favorite games saved yet
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click the ♥ button on any drill card (or right inside a drill before or after playing) to pin your top eye exercises here.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('regular')}
                  className="rounded-full border border-teal-400/40 bg-teal-500/15 px-4 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                >
                  Explore Regular (12)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pro')}
                  className="rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition"
                >
                  Explore Pro ({totalProCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('color')}
                  className="rounded-full border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
                >
                  Explore Color Vision ({totalColorCount})
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
