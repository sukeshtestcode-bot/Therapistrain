import { NextResponse } from 'next/server';
import { getCurrentSession, recordTrainingSessionData } from '@/lib/data';
import {
  getSessionCookieOptions,
  signDevProgress,
} from '@/lib/dev-session';
import { DEV_PROGRESS_COOKIE } from '@/lib/env';
import {
  GAME_SPEC_MAP,
  isGuestPlayable,
  type PlayableMode,
} from '@/lib/games';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await getCurrentSession();
  const body = (await request.json().catch(() => ({}))) as {
    mode?: string;
    duration_seconds?: number;
    speed_setting?: number;
    score?: number;
    accuracy_pct?: number | null;
    avg_reaction_ms?: number | null;
    dichoptic_mode_used?: boolean;
    blink_count_total?: number | null;
    blink_completeness_pct?: number | null;
  };

  const mode = body.mode as PlayableMode;
  if (!mode || !(mode in GAME_SPEC_MAP)) {
    return NextResponse.json(
      { error: 'Invalid game mode' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const spec = GAME_SPEC_MAP[mode];

  // Enforce login gate on server: guests may play ONLY the single free preview game
  if (!session && !isGuestPlayable(mode)) {
    return NextResponse.json(
      { error: 'Please sign in to play this drill.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Enforce Pro entitlement on server for Pro-exclusive drills
  if (spec.isProOnly && !session?.isPro) {
    return NextResponse.json(
      { error: 'Active TherapiStrain Pro membership required for this drill.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!session) {
    return NextResponse.json(
      {
        saved: false,
        guest: true,
        message:
          'Session completed in guest mode. Sign in to save streaks & telemetry.',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const { record, progressSnapshot } = await recordTrainingSessionData(
      session.userId,
      {
        mode: spec.dbMode,
        duration_seconds: Number(body.duration_seconds ?? 30),
        speed_setting: Number(body.speed_setting ?? 1.0),
        score: Number(body.score ?? 0),
        accuracy_pct:
          body.accuracy_pct === null || body.accuracy_pct === undefined
            ? null
            : Number(body.accuracy_pct),
        avg_reaction_ms:
          body.avg_reaction_ms === null || body.avg_reaction_ms === undefined
            ? null
            : Number(body.avg_reaction_ms),
        dichoptic_mode_used:
          Boolean(body.dichoptic_mode_used) || mode === 'dichoptic_chase',
        blink_count_total:
          body.blink_count_total === null || body.blink_count_total === undefined
            ? null
            : Number(body.blink_count_total),
        blink_completeness_pct:
          body.blink_completeness_pct === null ||
          body.blink_completeness_pct === undefined
            ? null
            : Number(body.blink_completeness_pct),
      }
    );

    const response = NextResponse.json(
      {
        saved: true,
        session: record,
        todaySeconds: progressSnapshot?.ts ?? null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    if (progressSnapshot) {
      response.cookies.set(
        DEV_PROGRESS_COOKIE,
        signDevProgress(progressSnapshot),
        getSessionCookieOptions(request)
      );
    }

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save session' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
