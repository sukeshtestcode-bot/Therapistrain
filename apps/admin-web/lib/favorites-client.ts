import { GAME_SPEC_MAP, type PlayableMode } from './games';

export const FAVORITES_STORAGE_KEY = 'therapistrain_favorites_v1';

export function readStoredFavorites(): PlayableMode[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is PlayableMode => typeof x === 'string' && x in GAME_SPEC_MAP
    );
  } catch {
    return [];
  }
}

export function writeStoredFavorites(modes: PlayableMode[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(modes));
  } catch {
    // ignore storage quota errors
  }
}

export async function syncFavoritesToServer(
  modes: PlayableMode[]
): Promise<void> {
  try {
    await fetch('/api/favorites', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorites: modes }),
    });
  } catch {
    // localStorage still retains the toggle cleanly
  }
}
