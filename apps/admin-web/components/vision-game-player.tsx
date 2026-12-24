'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  generateCamoBoard,
  generateHueGrid,
  generateIshiharaPlate,
  generateSpectrumSort,
  type CamoBoardData,
  type HueGridData,
  type IshiharaPlateData,
  type SpectrumSortData,
} from '@/lib/color-vision';
import { GAME_SPEC_MAP, SPEED_PRESETS, type PlayableMode } from '@/lib/games';
import {
  readStoredFavorites,
  syncFavoritesToServer,
  writeStoredFavorites,
} from '@/lib/favorites-client';
import {
  getStartVoiceCue,
  getThemeForMode,
  playBlinkCue,
  playHitChime,
  playSessionCompleteChime,
  playSoftMiss,
  readAudioPrefs,
  speakCalmVoice,
  startAmbientMusic,
  stopAmbientMusic,
  stopCalmVoice,
  unlockSoothingAudio,
  writeAudioPrefs,
} from '@/lib/soothing-audio';
import FavoriteAuthModal from './favorite-auth-modal';
import { GameEmblem } from './game-emblem';
import RollAndBlinkOverlay, {
  GAMES_PER_ROLL_BLINK_BREAK,
} from './roll-and-blink-overlay';

const GAMES_COMPLETED_STORAGE_KEY = 'therapistrain_games_completed_v1';

export interface SessionResult {
  mode: PlayableMode;
  durationSeconds: number;
  speedSetting: number;
  score: number;
  accuracyPct: number | null;
  avgReactionMs: number | null;
  dichopticModeUsed: boolean;
  blinkCountTotal: number | null;
  blinkCompletenessPct: number | null;
  saved: boolean;
  guest: boolean;
}

interface VisionGamePlayerProps {
  mode: PlayableMode;
  isPro: boolean;
  isSignedIn?: boolean;
  initialSpeedPreset?: string;
  overrideDurationSeconds?: number;
  autoStart?: boolean;
  onSessionFinished?: (result: SessionResult) => void;
}

interface MotBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

interface HitEffect {
  id: number;
  x: number;
  y: number;
  label: string;
}

interface FallingStar {
  id: number;
  lane: number;
  y: number;
  speedPctPerSec: number;
  isStar: boolean;
  spawnedAt: number;
}

interface MirrorPuzzle {
  source: boolean[];
  options: [boolean[], boolean[]];
  correctIdx: 0 | 1;
  spawnedAt: number;
}

const ARROWS = ['↑', '→', '↓', '←'] as const;

const STROOP_COLORS = [
  { id: 'emerald', label: 'EMERALD', textClass: 'text-emerald-400', btnClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25' },
  { id: 'cyan', label: 'CYAN', textClass: 'text-cyan-400', btnClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25' },
  { id: 'amber', label: 'AMBER', textClass: 'text-amber-400', btnClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25' },
  { id: 'rose', label: 'ROSE', textClass: 'text-rose-400', btnClass: 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25' },
] as const;

export default function VisionGamePlayer({
  mode,
  isPro,
  isSignedIn = false,
  initialSpeedPreset = 'standard',
  overrideDurationSeconds,
  autoStart = false,
  onSessionFinished,
}: VisionGamePlayerProps) {
  const router = useRouter();
  const spec = GAME_SPEC_MAP[mode];

  const defaultPreset =
    SPEED_PRESETS.find((p) => p.id === initialSpeedPreset && (!p.proOnly || isPro)) ??
    SPEED_PRESETS[1];

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>(
    autoStart ? 'playing' : 'ready'
  );
  const [speedPresetId, setSpeedPresetId] = useState<string>(defaultPreset.id);
  const [durationSeconds, setDurationSeconds] = useState<number>(
    overrideDurationSeconds ?? spec.defaultDurationSeconds
  );
  const [dichopticMode, setDichopticMode] = useState<boolean>(false);

  const [timeLeft, setTimeLeft] = useState<number>(
    overrideDurationSeconds ?? spec.defaultDurationSeconds
  );
  const [score, setScore] = useState<number>(0);
  const [hits, setHits] = useState<number>(0);
  const [attempts, setAttempts] = useState<number>(0);
  const [reactionSumMs, setReactionSumMs] = useState<number>(0);
  const [reactionCount, setReactionCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');
  const [hitEffects, setHitEffects] = useState<HitEffect[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [isFavorite, setIsFavorite] = useState<boolean>(false);
  const [showFavoriteAuthModal, setShowFavoriteAuthModal] =
    useState<boolean>(false);
  const [showRollBlinkOverlay, setShowRollBlinkOverlay] =
    useState<boolean>(false);
  const [completedGamesCount, setCompletedGamesCount] = useState<number>(0);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);

  const voiceEnabledRef = useRef<boolean>(true);
  const musicEnabledRef = useRef<boolean>(true);
  voiceEnabledRef.current = voiceEnabled;
  musicEnabledRef.current = musicEnabled;

  useEffect(() => {
    setIsFavorite(isSignedIn ? readStoredFavorites().includes(mode) : false);
    const prefs = readAudioPrefs();
    setVoiceEnabled(prefs.voiceEnabled);
    setMusicEnabled(prefs.musicEnabled);
    try {
      const count = Number(
        window.localStorage.getItem(GAMES_COMPLETED_STORAGE_KEY) ?? '0'
      );
      if (Number.isFinite(count) && count >= 0) {
        setCompletedGamesCount(count);
      }
    } catch {
      // ignore storage errors
    }
  }, [isSignedIn, mode]);

  // Clean up voice & soothing ambient audio on unmount
  useEffect(() => {
    return () => {
      stopCalmVoice();
      stopAmbientMusic();
    };
  }, []);

  // Keep soothing ambient music in sync with active play & mute toggle
  useEffect(() => {
    if (showRollBlinkOverlay) return;
    if (phase === 'playing' && musicEnabled) {
      startAmbientMusic(getThemeForMode(mode));
    } else {
      stopAmbientMusic();
    }
  }, [phase, mode, musicEnabled, showRollBlinkOverlay]);

  const toggleVoiceCoach = useCallback(() => {
    unlockSoothingAudio();
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) stopCalmVoice();
      writeAudioPrefs({ voiceEnabled: next, musicEnabled: musicEnabledRef.current });
      return next;
    });
  }, []);

  const toggleSoothingMusic = useCallback(() => {
    unlockSoothingAudio();
    setMusicEnabled((prev) => {
      const next = !prev;
      if (!next) stopAmbientMusic();
      writeAudioPrefs({ voiceEnabled: voiceEnabledRef.current, musicEnabled: next });
      return next;
    });
  }, []);

  const toggleDrillFavorite = useCallback(() => {
    if (!isSignedIn) {
      setShowFavoriteAuthModal(true);
      return;
    }
    const current = readStoredFavorites();
    const next = current.includes(mode)
      ? current.filter((m) => m !== mode)
      : [mode, ...current];
    writeStoredFavorites(next);
    setIsFavorite(next.includes(mode));
    void syncFavoritesToServer(next);
  }, [isSignedIn, mode]);

  const startedAtRef = useRef<number>(Date.now());
  const finishedRef = useRef<boolean>(false);
  const effectIdRef = useRef<number>(1);
  const statsRef = useRef({
    score: 0,
    hits: 0,
    attempts: 0,
    reactionSumMs: 0,
    reactionCount: 0,
    blinkCount: 0,
  });

  const speedMultiplier = useMemo(() => {
    return (
      SPEED_PRESETS.find((p) => p.id === speedPresetId)?.multiplier ?? 1.0
    );
  }, [speedPresetId]);

  const durationOptions = useMemo(() => {
    if (mode === 'focus_20_20_20') return [20, 40, 60];
    if (mode === 'squeeze_blink') return [30, 60, 120, 300];
    return [15, 30, 45, 60];
  }, [mode]);

  // --- Mode-specific states ---
  const [teleTarget, setTeleTarget] = useState({
    x: 50,
    y: 50,
    spawnedAt: Date.now(),
  });
  const [periLit, setPeriLit] = useState<number | null>(null);
  const periSpawnRef = useRef<number>(Date.now());

  const [zigPos, setZigPos] = useState({ x: 15, y: 20 });
  const [zigTrail, setZigTrail] = useState<Array<{ x: number; y: number }>>([]);
  const [zigPulse, setZigPulse] = useState(false);
  const zigPulseAtRef = useRef<number>(0);

  const [tileBoard, setTileBoard] = useState<{
    size: number;
    baseArrow: string;
    oddIndex: number;
    oddArrow: string;
    spawnedAt: number;
  }>({
    size: 4,
    baseArrow: '↑',
    oddIndex: 5,
    oddArrow: '→',
    spawnedAt: Date.now(),
  });

  const [depthScale, setDepthScale] = useState<number>(0.55);
  const depthScaleRef = useRef<number>(0.55);

  const [flashState, setFlashState] = useState<{
    stage: 'show' | 'input';
    targets: number[];
    selected: number[];
    round: number;
  }>({ stage: 'show', targets: [1, 6, 10], selected: [], round: 1 });

  const [motStage, setMotStage] = useState<'highlight' | 'move' | 'recall'>(
    'highlight'
  );
  const [motBalls, setMotBalls] = useState<MotBall[]>([]);
  const [motPicked, setMotPicked] = useState<number[]>([]);

  const [blinkStep, setBlinkStep] = useState<'close' | 'squeeze' | 'relax' | 'open'>(
    'close'
  );
  const [blinkCount, setBlinkCount] = useState<number>(0);

  // --- Pro-Exclusive Mode States ---
  // Pro 1: Color-Word Reflex (Stroop)
  const [stroop, setStroop] = useState<{
    wordLabel: string;
    inkId: string;
    inkTextClass: string;
    spawnedAt: number;
  }>({
    wordLabel: 'CYAN',
    inkId: 'emerald',
    inkTextClass: 'text-emerald-400',
    spawnedAt: Date.now(),
  });

  // Pro 2: Dichoptic Orbit Chase
  const [orbitPair, setOrbitPair] = useState({
    redX: 25,
    redY: 50,
    cyanX: 75,
    cyanY: 50,
    aligned: false,
  });
  const orbitAlignedRef = useRef(false);

  // Pro 3: Split-Field Dual Focus
  const [dualCue, setDualCue] = useState<{
    centerNum: number;
    litNode: number | null;
    spawnedAt: number;
  }>({ centerNum: 4, litNode: 0, spawnedAt: Date.now() });

  // Pro 4: Rapid Sequence Matrix (Schulte sweep)
  const [matrixState, setMatrixState] = useState<{
    numbers: number[];
    nextTarget: number;
    cols: number;
    lastTapAt: number;
  }>({ numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9], nextTarget: 1, cols: 3, lastTapAt: Date.now() });

  // --- Color Vision / Color Blindness States ---
  const [ishihara, setIshihara] = useState<IshiharaPlateData>(() =>
    generateIshiharaPlate(1)
  );
  const [colorRound, setColorRound] = useState<number>(1);
  const [hueGrid, setHueGrid] = useState<HueGridData>(() => generateHueGrid(1));
  const [spectrum, setSpectrum] = useState<SpectrumSortData>(() =>
    generateSpectrumSort(1)
  );
  const [tritanLit, setTritanLit] = useState<number | null>(null);
  const tritanSpawnRef = useRef<number>(Date.now());
  const [camoBoard, setCamoBoard] = useState<CamoBoardData>(() =>
    generateCamoBoard()
  );

  // --- New Regular Dynamic Game States ---
  // 8. Infinity Flow
  const [infPos, setInfPos] = useState({ x: 50, y: 50, inCenter: true });
  const [infTrail, setInfTrail] = useState<Array<{ x: number; y: number }>>([]);
  const infCenterRef = useRef(true);

  // 9. 12-Point Clock Sweep
  const [clockTarget, setClockTarget] = useState({ hourIdx: 0, spawnedAt: Date.now() });

  // 10. Contrast Rhythm Pulse
  const [pulseTarget, setPulseTarget] = useState({ idx: 4, spawnedAt: Date.now() });

  // 11. Falling Star Reflex
  const [stars, setStars] = useState<FallingStar[]>([]);
  const starIdRef = useRef(1);
  const caughtStarIdsRef = useRef<Set<number>>(new Set());

  // 12. Rapid Mirror Match
  const [mirrorPuzzle, setMirrorPuzzle] = useState<MirrorPuzzle>({
    source: [true, true, false, false, true, false, false, false, true],
    options: [
      [false, true, true, false, true, false, true, false, false],
      [true, false, true, false, true, false, false, false, true],
    ],
    correctIdx: 0,
    spawnedAt: Date.now(),
  });

  const spawnHitEffect = useCallback((x: number, y: number, label: string) => {
    const id = effectIdRef.current++;
    setHitEffects((prev) => [...prev.slice(-4), { id, x, y, label }]);
    window.setTimeout(() => {
      setHitEffects((prev) => prev.filter((e) => e.id !== id));
    }, 700);
  }, []);

  const recordHit = useCallback((reactionMs?: number, points = 1) => {
    statsRef.current.score += points;
    statsRef.current.hits += 1;
    statsRef.current.attempts += 1;
    if (reactionMs !== undefined && reactionMs >= 50 && reactionMs <= 5000) {
      statsRef.current.reactionSumMs += reactionMs;
      statsRef.current.reactionCount += 1;
      setReactionSumMs(statsRef.current.reactionSumMs);
      setReactionCount(statsRef.current.reactionCount);
    }
    setScore(statsRef.current.score);
    setHits(statsRef.current.hits);
    setAttempts(statsRef.current.attempts);
    if (musicEnabledRef.current) {
      playHitChime(statsRef.current.hits);
    }
  }, []);

  const recordMiss = useCallback(() => {
    statsRef.current.attempts += 1;
    setAttempts(statsRef.current.attempts);
    if (musicEnabledRef.current) {
      playSoftMiss();
    }
  }, []);

  const spawnTileBoard = useCallback(() => {
    const size = speedMultiplier >= 1.35 ? 5 : 4;
    const total = size * size;
    const baseIdx = Math.floor(Math.random() * ARROWS.length);
    const oddOffset = 1 + Math.floor(Math.random() * (ARROWS.length - 1));
    const oddIdx = Math.floor(Math.random() * total);
    setTileBoard({
      size,
      baseArrow: ARROWS[baseIdx],
      oddIndex: oddIdx,
      oddArrow: ARROWS[(baseIdx + oddOffset) % ARROWS.length],
      spawnedAt: performance.now(),
    });
  }, [speedMultiplier]);

  const spawnFlashRound = useCallback((roundNum: number) => {
    const count = Math.min(6, 3 + Math.floor((roundNum - 1) / 2));
    const chosen = new Set<number>();
    while (chosen.size < count) {
      chosen.add(Math.floor(Math.random() * 16));
    }
    setFlashState({
      stage: 'show',
      targets: Array.from(chosen),
      selected: [],
      round: roundNum,
    });
  }, []);

  const spawnMotRound = useCallback(() => {
    const count = 8;
    const targetsCount = 3;
    const balls: MotBall[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const baseSpeed = (0.28 + Math.random() * 0.22) * speedMultiplier;
      balls.push({
        id: i,
        x: 14 + Math.random() * 72,
        y: 16 + Math.random() * 68,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        isTarget: i < targetsCount,
      });
    }
    setMotBalls(balls);
    setMotPicked([]);
    setMotStage('highlight');
  }, [speedMultiplier]);

  const spawnStroopPrompt = useCallback(() => {
    const wordIdx = Math.floor(Math.random() * STROOP_COLORS.length);
    let inkIdx = Math.floor(Math.random() * STROOP_COLORS.length);
    if (inkIdx === wordIdx) {
      inkIdx = (inkIdx + 1 + Math.floor(Math.random() * (STROOP_COLORS.length - 1))) % STROOP_COLORS.length;
    }
    setStroop({
      wordLabel: STROOP_COLORS[wordIdx].label,
      inkId: STROOP_COLORS[inkIdx].id,
      inkTextClass: STROOP_COLORS[inkIdx].textClass,
      spawnedAt: performance.now(),
    });
  }, []);

  const spawnMatrixBoard = useCallback(() => {
    const total = speedMultiplier >= 1.35 ? 12 : 9;
    const cols = total === 12 ? 4 : 3;
    const nums = Array.from({ length: total }, (_, i) => i + 1);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    setMatrixState({
      numbers: nums,
      nextTarget: 1,
      cols,
      lastTapAt: performance.now(),
    });
  }, [speedMultiplier]);

  const spawnMirrorPuzzle = useCallback(() => {
    // Generate an asymmetric 3x3 constellation (4 lit cells)
    let source = Array(9).fill(false) as boolean[];
    let mirrored = Array(9).fill(false) as boolean[];
    for (let attempt = 0; attempt < 10; attempt++) {
      source = Array(9).fill(false) as boolean[];
      const picked = new Set<number>();
      while (picked.size < 4) picked.add(Math.floor(Math.random() * 9));
      picked.forEach((i) => {
        source[i] = true;
      });
      mirrored = Array(9).fill(false) as boolean[];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          mirrored[r * 3 + (2 - c)] = source[r * 3 + c];
        }
      }
      if (source.some((v, idx) => v !== mirrored[idx])) break;
    }

    const decoy = [...mirrored];
    const flipA = decoy.findIndex((v) => v);
    const flipB = decoy.findIndex((v) => !v);
    if (flipA >= 0 && flipB >= 0) {
      decoy[flipA] = false;
      decoy[flipB] = true;
    }

    const correctIdx: 0 | 1 = Math.random() > 0.5 ? 0 : 1;
    setMirrorPuzzle({
      source,
      options: correctIdx === 0 ? [mirrored, decoy] : [decoy, mirrored],
      correctIdx,
      spawnedAt: performance.now(),
    });
  }, []);

  const finishSession = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('summary');
    setSaving(true);

    const elapsedSeconds = Math.max(
      1,
      Math.min(
        spec.maxDurationSeconds,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      )
    );

    const s = statsRef.current;
    const isBlink = mode === 'squeeze_blink';
    const isFocus = mode === 'focus_20_20_20';

    const finalScore = isBlink
      ? s.blinkCount
      : isFocus
        ? elapsedSeconds
        : s.score;
    const accuracyPct =
      isBlink || isFocus
        ? 100
        : s.attempts > 0
          ? Number(((s.hits / s.attempts) * 100).toFixed(1))
          : null;
    const avgReactionMs =
      s.reactionCount > 0 ? Math.round(s.reactionSumMs / s.reactionCount) : null;

    let saved = false;
    let guest = false;
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          duration_seconds: elapsedSeconds,
          speed_setting: speedMultiplier,
          score: finalScore,
          accuracy_pct: accuracyPct,
          avg_reaction_ms: avgReactionMs,
          dichoptic_mode_used: mode === 'depth_3d' && dichopticMode,
          blink_count_total: isBlink ? s.blinkCount : null,
          blink_completeness_pct: isBlink ? 95 : null,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { saved?: boolean; guest?: boolean };
        saved = Boolean(data.saved);
        guest = Boolean(data.guest);
      }
    } catch {
      // Ignore network errors cleanly
    }

    const summary: SessionResult = {
      mode,
      durationSeconds: elapsedSeconds,
      speedSetting: speedMultiplier,
      score: finalScore,
      accuracyPct,
      avgReactionMs,
      dichopticModeUsed: mode === 'depth_3d' && dichopticMode,
      blinkCountTotal: isBlink ? s.blinkCount : null,
      blinkCompletenessPct: isBlink ? 95 : null,
      saved,
      guest,
    };

    setResult(summary);
    setSaving(false);
    stopAmbientMusic();
    if (musicEnabledRef.current) {
      playSessionCompleteChime();
    }
    if (saved) {
      router.refresh();
    }

    // Track completed dynamic drills and trigger the calming Roll & Blink
    // wellness overlay every 3 completed games.
    let openingBreakOverlay = false;
    if (mode !== 'squeeze_blink' && mode !== 'focus_20_20_20') {
      let nextCount = completedGamesCount + 1;
      try {
        const stored = Number(
          window.localStorage.getItem(GAMES_COMPLETED_STORAGE_KEY) ?? '0'
        );
        nextCount = (Number.isFinite(stored) && stored >= 0 ? stored : 0) + 1;
        window.localStorage.setItem(
          GAMES_COMPLETED_STORAGE_KEY,
          String(nextCount)
        );
      } catch {
        // ignore storage errors
      }
      setCompletedGamesCount(nextCount);
      if (nextCount % GAMES_PER_ROLL_BLINK_BREAK === 0) {
        openingBreakOverlay = true;
        setShowRollBlinkOverlay(true);
      }
    }

    if (voiceEnabledRef.current) {
      if (openingBreakOverlay) {
        speakCalmVoice(
          'Great work! Three drills done. Time to pause, roll, and blink.'
        );
      } else if (mode === 'focus_20_20_20') {
        speakCalmVoice('Focus reset complete. Gently return your gaze.');
      } else if (mode === 'squeeze_blink') {
        speakCalmVoice('Great blink session. Your eyes are refreshed.');
      } else {
        speakCalmVoice('Session complete. Take a calm breath.');
      }
    }

    onSessionFinished?.(summary);
  }, [completedGamesCount, dichopticMode, mode, onSessionFinished, router, spec.maxDurationSeconds, speedMultiplier]);

  // Keep latest values in refs so navigating away mid-game can still save partial progress
  const phaseRef = useRef(phase);
  const speedMultiplierRef = useRef(speedMultiplier);
  const dichopticModeRef = useRef(dichopticMode);
  phaseRef.current = phase;
  speedMultiplierRef.current = speedMultiplier;
  dichopticModeRef.current = dichopticMode;

  useEffect(() => {
    function savePartialProgressIfActive() {
      if (phaseRef.current !== 'playing' || finishedRef.current) return;
      const elapsedSeconds = Math.min(
        spec.maxDurationSeconds,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      if (elapsedSeconds < 3) return;
      finishedRef.current = true;

      const s = statsRef.current;
      const isBlink = mode === 'squeeze_blink';
      const isFocus = mode === 'focus_20_20_20';
      const finalScore = isBlink
        ? s.blinkCount
        : isFocus
          ? elapsedSeconds
          : s.score;
      const accuracyPct =
        isBlink || isFocus
          ? 100
          : s.attempts > 0
            ? Number(((s.hits / s.attempts) * 100).toFixed(1))
            : null;
      const avgReactionMs =
        s.reactionCount > 0 ? Math.round(s.reactionSumMs / s.reactionCount) : null;

      void fetch('/api/sessions', {
        method: 'POST',
        keepalive: true,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          duration_seconds: elapsedSeconds,
          speed_setting: speedMultiplierRef.current,
          score: finalScore,
          accuracy_pct: accuracyPct,
          avg_reaction_ms: avgReactionMs,
          dichoptic_mode_used: mode === 'depth_3d' && dichopticModeRef.current,
          blink_count_total: isBlink ? s.blinkCount : null,
          blink_completeness_pct: isBlink ? 95 : null,
        }),
      }).catch(() => undefined);
    }

    window.addEventListener('pagehide', savePartialProgressIfActive);
    return () => {
      window.removeEventListener('pagehide', savePartialProgressIfActive);
      savePartialProgressIfActive();
    };
  }, [mode, spec.maxDurationSeconds]);

  const startDrill = useCallback(() => {
    unlockSoothingAudio();
    finishedRef.current = false;
    startedAtRef.current = Date.now();
    statsRef.current = {
      score: 0,
      hits: 0,
      attempts: 0,
      reactionSumMs: 0,
      reactionCount: 0,
      blinkCount: 0,
    };
    setScore(0);
    setHits(0);
    setAttempts(0);
    setReactionSumMs(0);
    setReactionCount(0);
    setBlinkCount(0);
    setFeedback('');
    setHitEffects([]);
    setZigTrail([]);
    setResult(null);
    setTimeLeft(Math.min(durationSeconds, spec.maxDurationSeconds));

    if (musicEnabledRef.current) {
      startAmbientMusic(getThemeForMode(mode));
    }
    // Squeeze-Blink speaks its own step-by-step Close/Squeeze/Relax/Open cues
    if (voiceEnabledRef.current && mode !== 'squeeze_blink') {
      speakCalmVoice(getStartVoiceCue(mode));
    }

    if (mode === 'teleportation') {
      setTeleTarget({
        x: 15 + Math.random() * 70,
        y: 18 + Math.random() * 64,
        spawnedAt: performance.now(),
      });
    } else if (mode === 'tile') {
      spawnTileBoard();
    } else if (mode === 'flash_memory') {
      spawnFlashRound(1);
    } else if (mode === 'mot_skills') {
      spawnMotRound();
    } else if (mode === 'stroop_reflex') {
      spawnStroopPrompt();
    } else if (mode === 'quantum_sequence') {
      spawnMatrixBoard();
    } else if (mode === 'ishihara_plate') {
      setColorRound(1);
      setIshihara(generateIshiharaPlate(1));
    } else if (mode === 'hue_odd_one') {
      setColorRound(1);
      setHueGrid(generateHueGrid(1));
    } else if (mode === 'spectrum_sort') {
      setColorRound(1);
      setSpectrum(generateSpectrumSort(1));
    } else if (mode === 'camo_shapes') {
      setCamoBoard(generateCamoBoard());
    } else if (mode === 'infinity_track') {
      setInfTrail([]);
    } else if (mode === 'clock_sweep') {
      setClockTarget({ hourIdx: 0, spawnedAt: performance.now() });
    } else if (mode === 'focus_pulse') {
      setPulseTarget({ idx: Math.floor(Math.random() * 9), spawnedAt: performance.now() });
    } else if (mode === 'reflex_catcher') {
      caughtStarIdsRef.current.clear();
      setStars([]);
    } else if (mode === 'mirror_match') {
      spawnMirrorPuzzle();
    }

    setPhase('playing');
  }, [durationSeconds, mode, spawnFlashRound, spawnMatrixBoard, spawnMirrorPuzzle, spawnMotRound, spawnStroopPrompt, spawnTileBoard, spec.maxDurationSeconds]);

  useEffect(() => {
    if (autoStart) {
      startDrill();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, autoStart]);

  // Keep screen awake during active training
  useEffect(() => {
    if (phase !== 'playing') return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: {
        request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
      };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLock = lock;
        })
        .catch(() => undefined);
    }
    return () => {
      wakeLock?.release().catch(() => undefined);
    };
  }, [phase]);

  // Master countdown timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          void finishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, finishSession]);

  // Mode 2: Peripheral flash loop
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'peripheral') return;
    const cycleMs = Math.max(900, Math.round(1800 / speedMultiplier));
    const trigger = () => {
      const idx = Math.floor(Math.random() * 8);
      setPeriLit(idx);
      periSpawnRef.current = performance.now();
    };
    trigger();
    const id = window.setInterval(trigger, cycleMs);
    return () => window.clearInterval(id);
  }, [phase, mode, speedMultiplier]);

  // Mode 3: Zig-Zag smooth pursuit animation + luminous trail + amber pulse
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'zigzag') return;
    let rafId = 0;
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = ((now - t0) / 1000) * speedMultiplier;
      const x = 50 + 38 * Math.sin(elapsed * 1.5);
      const y = 50 + 31 * Math.sin(elapsed * 3.0);
      setZigPos({ x, y });
      frame += 1;
      if (frame % 3 === 0) {
        setZigTrail((prev) => [...prev.slice(-7), { x, y }]);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const pulseInterval = window.setInterval(() => {
      setZigPulse(true);
      zigPulseAtRef.current = performance.now();
      window.setTimeout(
        () => setZigPulse(false),
        Math.max(650, Math.round(1150 / speedMultiplier))
      );
    }, Math.max(1700, Math.round(2800 / speedMultiplier)));

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(pulseInterval);
    };
  }, [phase, mode, speedMultiplier]);

  // Mode 5: Depth 3D oscillation
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'depth_3d') return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = ((now - t0) / 1000) * speedMultiplier;
      const s = 0.65 + 0.4 * Math.sin(elapsed * 2.0);
      depthScaleRef.current = s;
      setDepthScale(s);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, mode, speedMultiplier]);

  // Mode 6: Flash Memory show -> input
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'flash_memory' || flashState.stage !== 'show') {
      return;
    }
    const showMs = Math.max(550, Math.round(1350 / speedMultiplier));
    const timer = window.setTimeout(() => {
      setFlashState((prev) => ({ ...prev, stage: 'input' }));
    }, showMs);
    return () => window.clearTimeout(timer);
  }, [phase, mode, flashState.stage, flashState.round, speedMultiplier]);

  // Mode 7: MOT Skills stage timers & motion
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'mot_skills') return;
    if (motStage === 'highlight') {
      const timer = window.setTimeout(() => setMotStage('move'), 2000);
      return () => window.clearTimeout(timer);
    }
    if (motStage === 'move') {
      let rafId = 0;
      const step = () => {
        setMotBalls((prev) =>
          prev.map((b) => {
            let nx = b.x + b.vx;
            let ny = b.y + b.vy;
            let nvx = b.vx;
            let nvy = b.vy;
            if (nx < 8 || nx > 92) {
              nvx = -nvx;
              nx = Math.max(8, Math.min(92, nx));
            }
            if (ny < 10 || ny > 90) {
              nvy = -nvy;
              ny = Math.max(10, Math.min(90, ny));
            }
            return { ...b, x: nx, y: ny, vx: nvx, vy: nvy };
          })
        );
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
      const stopTimer = window.setTimeout(
        () => setMotStage('recall'),
        Math.max(2500, Math.round(4500 / speedMultiplier))
      );
      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(stopTimer);
      };
    }
  }, [phase, mode, motStage, speedMultiplier]);

  // Mode 8: Squeeze-Blink paced cadence (5s cycle) with eyes-closed/open voice & bowl cues
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'squeeze_blink') return;
    let tickCount = 0;

    const triggerBlinkCue = (step: 'close' | 'squeeze' | 'relax' | 'open') => {
      setBlinkStep(step);
      if (musicEnabledRef.current) {
        if (step === 'close') playBlinkCue('close');
        else if (step === 'open') playBlinkCue('open');
      }
      if (voiceEnabledRef.current) {
        if (step === 'close') speakCalmVoice('Close your eyes gently.');
        else if (step === 'squeeze') speakCalmVoice('Gently squeeze your eyelids.');
        else if (step === 'relax') speakCalmVoice('Relax your eyelids.');
        else speakCalmVoice('Open your eyes softly.');
      }
    };

    triggerBlinkCue('close');
    const id = window.setInterval(() => {
      tickCount += 1;
      const phaseIdx = tickCount % 5;
      if (phaseIdx === 0) {
        statsRef.current.blinkCount += 1;
        setBlinkCount(statsRef.current.blinkCount);
        triggerBlinkCue('close');
      } else if (phaseIdx === 1) {
        triggerBlinkCue('squeeze');
      } else if (phaseIdx === 2) {
        setBlinkStep('squeeze');
      } else if (phaseIdx === 3) {
        triggerBlinkCue('relax');
      } else {
        triggerBlinkCue('open');
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  // Mode 9: 20-20-20 Focus Reset gentle midpoint voice cue
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'focus_20_20_20') return;
    const total = Math.min(durationSeconds, spec.maxDurationSeconds);
    if (total >= 20 && timeLeft === 10 && voiceEnabledRef.current) {
      speakCalmVoice(
        'Ten seconds remaining. Keep your eyes soft and shoulders relaxed.'
      );
    }
  }, [phase, mode, timeLeft, durationSeconds, spec.maxDurationSeconds]);

  // Pro Mode 2: Dichoptic Orbit Chase animation
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'dichoptic_chase') return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = ((now - t0) / 1000) * speedMultiplier;
      const redX = 50 + 34 * Math.sin(elapsed * 1.9);
      const redY = 50 + 18 * Math.sin(elapsed * 3.8);
      const cyanX = 50 - 34 * Math.sin(elapsed * 1.9);
      const cyanY = 50 - 18 * Math.sin(elapsed * 3.8);
      const dist = Math.hypot(redX - cyanX, redY - cyanY);
      const aligned = dist <= 16;
      orbitAlignedRef.current = aligned;
      setOrbitPair({ redX, redY, cyanX, cyanY, aligned });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, mode, speedMultiplier]);

  // Pro Mode 3: Split-Field Dual Focus loop
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'peripheral_dual') return;
    const cycleMs = Math.max(1050, Math.round(1950 / speedMultiplier));
    const trigger = () => {
      const num = 1 + Math.floor(Math.random() * 9);
      const node = Math.floor(Math.random() * 8);
      setDualCue({ centerNum: num, litNode: node, spawnedAt: performance.now() });
    };
    trigger();
    const id = window.setInterval(trigger, cycleMs);
    return () => window.clearInterval(id);
  }, [phase, mode, speedMultiplier]);

  // Color Vision Pro Mode: Blue-Yellow Tritan Radar loop
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'tritan_pulse') return;
    const cycleMs = Math.max(950, Math.round(1850 / speedMultiplier));
    const trigger = () => {
      setTritanLit(Math.floor(Math.random() * 8));
      tritanSpawnRef.current = performance.now();
    };
    trigger();
    const id = window.setInterval(trigger, cycleMs);
    return () => window.clearInterval(id);
  }, [phase, mode, speedMultiplier]);

  // Regular New 8: Figure-8 Infinity Flow
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'infinity_track') return;
    let rafId = 0;
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = ((now - t0) / 1000) * 1.45 * speedMultiplier;
      const x = 50 + 36 * Math.sin(t);
      const y = 50 + 27 * Math.sin(2 * t);
      const inCenter = Math.hypot(x - 50, y - 50) <= 16;
      infCenterRef.current = inCenter;
      setInfPos({ x, y, inCenter });
      frame += 1;
      if (frame % 3 === 0) {
        setInfTrail((prev) => [...prev.slice(-8), { x, y }]);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, mode, speedMultiplier]);

  // Regular New 11: Falling Star Reflex loop (delta-time normalized for 60Hz-144Hz displays)
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'reflex_catcher') return;
    let rafId = 0;
    let lastTs = performance.now();

    const makeStar = (forceTarget = false): FallingStar => ({
      id: starIdRef.current++,
      lane: Math.floor(Math.random() * 4),
      y: 8,
      speedPctPerSec: (22 + Math.random() * 14) * speedMultiplier,
      isStar: forceTarget ? true : Math.random() > 0.28,
      spawnedAt: performance.now(),
    });

    // Spawn an immediate first star so gameplay begins right away
    setStars([makeStar(true)]);

    const spawnInterval = window.setInterval(() => {
      setStars((prev) => [...prev.slice(-10), makeStar(false)]);
    }, Math.max(540, Math.round(920 / speedMultiplier)));

    const step = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      setStars((prev) =>
        prev
          .map((s) => ({ ...s, y: s.y + s.speedPctPerSec * dtSec }))
          .filter((s) => s.y <= 96)
      );
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(spawnInterval);
    };
  }, [phase, mode, speedMultiplier]);

  const handleCatchStar = useCallback(
    (s: FallingStar) => {
      if (caughtStarIdsRef.current.has(s.id)) return;
      caughtStarIdsRef.current.add(s.id);
      const leftPct = 20 + s.lane * 20;
      setStars((prev) => prev.filter((item) => item.id !== s.id));
      if (s.isStar) {
        const rt = Math.max(120, Math.round(performance.now() - s.spawnedAt));
        recordHit(rt, 1);
        spawnHitEffect(leftPct, s.y, '+1');
        setFeedback(`Caught falling star! +1 (${rt} ms)`);
      } else {
        recordMiss();
        setFeedback('Avoid the muted decoy orbs!');
      }
    },
    [recordHit, recordMiss, spawnHitEffect]
  );

  const handleInfinityTap = useCallback(() => {
    if (infCenterRef.current) {
      recordHit(260, 1);
      spawnHitEffect(50, 50, 'Flow! +1');
      setFeedback('Smooth infinity crossover! +1');
    } else {
      recordMiss();
      setFeedback('Tap when the orb glides through the center ring');
    }
  }, [recordHit, recordMiss, spawnHitEffect]);

  const handleOrbitTap = useCallback(() => {
    if (orbitAlignedRef.current) {
      recordHit(240, 1);
      spawnHitEffect(50, 50, 'Fusion! +1');
      setFeedback('Clean binocular fusion! +1');
    } else {
      recordMiss();
      setFeedback('Wait for Crimson & Cyan orbs to intersect at center');
    }
  }, [recordHit, recordMiss, spawnHitEffect]);

  const handleDepthTap = useCallback(() => {
    const diff = Math.abs(depthScaleRef.current - 0.72);
    if (diff <= 0.14) {
      recordHit(Math.round(diff * 1000), 1);
      spawnHitEffect(50, 50, 'Aligned! +1');
      setFeedback('Clean alignment! +1');
    } else {
      recordMiss();
      setFeedback('Wait for the ring to align with the emerald target');
    }
  }, [recordHit, recordMiss, spawnHitEffect]);

  const handleZigTap = useCallback(() => {
    if (zigPulse) {
      const rt = performance.now() - zigPulseAtRef.current;
      recordHit(rt, 1);
      setZigPulse(false);
      spawnHitEffect(zigPos.x, zigPos.y, `${Math.round(rt)} ms`);
      setFeedback(`Tracked pulse (${Math.round(rt)} ms)`);
    } else {
      recordMiss();
      setFeedback('Wait for the amber pulse!');
    }
  }, [zigPulse, zigPos.x, zigPos.y, recordHit, recordMiss, spawnHitEffect]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (mode === 'zigzag') {
          e.preventDefault();
          handleZigTap();
        } else if (mode === 'depth_3d') {
          e.preventDefault();
          handleDepthTap();
        } else if (mode === 'dichoptic_chase') {
          e.preventDefault();
          handleOrbitTap();
        } else if (mode === 'infinity_track') {
          e.preventDefault();
          handleInfinityTap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, mode, handleZigTap, handleDepthTap, handleOrbitTap, handleInfinityTap]);

  const liveAccuracy =
    attempts > 0 ? `${Math.round((hits / attempts) * 100)}%` : '—';
  const liveReaction =
    reactionCount > 0 ? `${Math.round(reactionSumMs / reactionCount)} ms` : '—';

  const totalSec = Math.min(durationSeconds, spec.maxDurationSeconds);
  const progressPct = totalSec > 0 ? Math.max(0, Math.min(100, (timeLeft / totalSec) * 100)) : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <FavoriteAuthModal
        open={showFavoriteAuthModal}
        gameName={spec.name}
        nextPath={`/workout/${mode}`}
        onClose={() => setShowFavoriteAuthModal(false)}
      />
      <RollAndBlinkOverlay
        open={showRollBlinkOverlay}
        gamesCompleted={completedGamesCount}
        onClose={() => setShowRollBlinkOverlay(false)}
      />

      {/* Ready / Setup Screen */}
      {phase === 'ready' && (
        <div className="rounded-3xl glass-panel p-6 sm:p-9 space-y-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-teal-400/30 bg-teal-500/15 text-teal-300 shadow-[0_0_24px_rgba(20,184,166,0.2)]">
                <GameEmblem mode={mode} className="h-6 w-6" />
              </span>
              <div className="space-y-1.5">
                <span className="inline-block rounded-full border border-teal-400/30 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300">
                  {spec.badge}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {spec.name}
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {spec.instructions}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleDrillFavorite}
              aria-pressed={isFavorite}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
                isFavorite
                  ? 'border-rose-400/55 bg-rose-500/20 text-rose-200 shadow-[0_0_18px_-4px_rgba(244,63,94,0.75)] hover:bg-rose-500/30'
                  : 'border-white/[0.12] bg-slate-950/70 text-slate-300 hover:border-rose-400/45 hover:text-rose-200'
              }`}
            >
              <svg
                viewBox="0 0 20 20"
                fill={isFavorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={isFavorite ? '0' : '1.7'}
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.172 5.172a4.5 4.5 0 016.364 0L10 5.636l.464-.464a4.5 4.5 0 116.364 6.364L10 18.364l-6.828-6.828a4.5 4.5 0 010-6.364z"
                />
              </svg>
              <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            {/* Speed Preset */}
            <div className="space-y-2.5">
              <label className="block text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Speed Preset
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {SPEED_PRESETS.map((preset) => {
                  const locked = preset.proOnly && !isPro;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={locked}
                      onClick={() => setSpeedPresetId(preset.id)}
                      className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-all duration-200 ${
                        speedPresetId === preset.id
                          ? 'border-teal-400/70 bg-teal-500/15 text-teal-100 font-semibold shadow-[0_0_20px_-6px_rgba(20,184,166,0.6)]'
                          : locked
                            ? 'border-white/[0.05] bg-slate-950/40 text-slate-500 cursor-not-allowed'
                            : 'border-white/[0.09] bg-slate-950/60 text-slate-300 hover:border-teal-400/35 hover:bg-slate-900'
                      }`}
                    >
                      <div>{preset.label}</div>
                      {locked && (
                        <div className="text-[10px] text-amber-400 mt-0.5">
                          Pro Unlock
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-2.5">
              <label className="block text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Drill Duration (max {spec.maxDurationSeconds}s)
              </label>
              <div className="flex flex-wrap gap-2.5">
                {durationOptions.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSeconds(sec)}
                    className={`rounded-2xl border px-4 py-2.5 text-xs font-mono transition-all duration-200 ${
                      durationSeconds === sec
                        ? 'border-teal-400/70 bg-teal-500/15 text-teal-100 font-semibold shadow-[0_0_20px_-6px_rgba(20,184,166,0.6)]'
                        : 'border-white/[0.09] bg-slate-950/60 text-slate-300 hover:border-teal-400/35 hover:bg-slate-900'
                    }`}
                  >
                    {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
                  </button>
                ))}
              </div>

              {spec.supportsDichoptic && (
                <label className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-slate-950/50 px-3.5 py-2.5 text-xs text-slate-300 cursor-pointer hover:border-teal-400/30 transition">
                  <input
                    type="checkbox"
                    checked={dichopticMode}
                    onChange={(e) => setDichopticMode(e.target.checked)}
                    className="accent-teal-400 h-4 w-4"
                  />
                  Enable Red/Cyan Dichoptic Tint Overlay
                </label>
              )}
            </div>
          </div>

          {/* Soothing Audio & Voice Coach Preferences */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/55 px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-200">
                Soothing Audio &amp; Voice Coach
              </p>
              <p className="text-[11px] text-slate-400">
                {mode === 'squeeze_blink' || mode === 'focus_20_20_20'
                  ? 'Spoken cues guide you when to close and open your eyes, paired with a calm spa pad.'
                  : 'Gentle ambient soundscape, soft pentatonic chimes, and calm voice cues.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceCoach}
                aria-pressed={voiceEnabled}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition ${
                  voiceEnabled
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/[0.1] bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span aria-hidden="true">{voiceEnabled ? '🗣️' : '🔇'}</span>
                <span>Voice: {voiceEnabled ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={toggleSoothingMusic}
                aria-pressed={musicEnabled}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition ${
                  musicEnabled
                    ? 'border-teal-400/45 bg-teal-500/15 text-teal-200'
                    : 'border-white/[0.1] bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span aria-hidden="true">{musicEnabled ? '🎵' : '🔕'}</span>
                <span>Music &amp; Sound: {musicEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={startDrill}
              className="btn-fluid-primary rounded-full px-7 py-3 text-sm font-semibold text-white"
            >
              Start {spec.shortName} Drill &rarr;
            </button>
            <Link
              href="/"
              className="rounded-full border border-white/[0.1] bg-slate-900/70 px-5 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              Back to Workouts
            </Link>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD & Fluid Arena */}
      {phase === 'playing' && (
        <div className="space-y-4">
          <div className="rounded-2xl glass-panel px-5 py-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3.5 flex-wrap tabular-nums">
                <span className="inline-flex items-center gap-2 font-bold text-sm text-white">
                  <GameEmblem mode={mode} className="h-4 w-4 text-teal-300" />
                  {spec.name}
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-emerald-300 font-semibold">
                  {timeLeft}s left
                </span>
                {mode === 'squeeze_blink' ? (
                  <span className="font-mono text-teal-300">
                    Complete Blinks: {blinkCount}
                  </span>
                ) : mode === 'focus_20_20_20' ? (
                  <span className="text-slate-300">Gaze 20+ feet away</span>
                ) : (
                  <>
                    <span className="rounded-full bg-slate-900/90 border border-white/[0.07] px-3 py-1 font-mono text-slate-100">
                      Score: <strong className="text-emerald-300">{score}</strong>
                    </span>
                    <span className="font-mono text-slate-300">
                      Acc: {liveAccuracy}
                    </span>
                    <span className="font-mono text-slate-400">
                      RT: {liveReaction}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceCoach}
                  aria-pressed={voiceEnabled}
                  title={voiceEnabled ? 'Mute Voice Coach' : 'Enable Voice Coach'}
                  className={`rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    voiceEnabled
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/[0.1] bg-slate-950/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {voiceEnabled ? '🗣️ Voice' : '🔇 Voice'}
                </button>
                <button
                  type="button"
                  onClick={toggleSoothingMusic}
                  aria-pressed={musicEnabled}
                  title={
                    musicEnabled
                      ? 'Mute Soothing Music & Chimes'
                      : 'Enable Soothing Music & Chimes'
                  }
                  className={`rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    musicEnabled
                      ? 'border-teal-400/40 bg-teal-500/15 text-teal-200'
                      : 'border-white/[0.1] bg-slate-950/75 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {musicEnabled ? '🎵 Music' : '🔕 Music'}
                </button>
                <button
                  type="button"
                  onClick={() => void finishSession()}
                  className="rounded-full border border-teal-400/40 bg-teal-500/15 px-4 py-1.5 font-semibold text-teal-200 hover:bg-teal-500/25 hover:border-teal-300/60 hover:text-white transition"
                >
                  Finish &amp; Save Progress
                </button>
              </div>
            </div>

            {/* Smooth live progress rail */}
            <div className="h-1 w-full rounded-full bg-slate-800/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-all duration-1000 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="h-5 text-center text-xs font-medium text-teal-300/95">
            {feedback}
          </div>

          {/* GAME 1: TELEPORTATION SACCADES */}
          {mode === 'teleportation' && (
            <div
              onClick={() => {
                recordMiss();
                setFeedback('Missed target — track the glowing emerald orb');
              }}
              className="relative h-[440px] w-full rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.85)_0%,rgba(2,6,23,0.98)_100%)] overflow-hidden select-none cursor-crosshair shadow-2xl"
            >
              {/* Floating hit ripples & reaction badges */}
              {hitEffects.map((eff) => (
                <div key={eff.id} className="pointer-events-none">
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-ripple absolute h-14 w-14 rounded-full border-2 border-emerald-400/80"
                  />
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-float-score absolute text-xs font-mono font-semibold text-emerald-300 whitespace-nowrap"
                  >
                    {eff.label}
                  </span>
                </div>
              ))}

              <button
                type="button"
                aria-label="Saccade Target"
                onClick={(e) => {
                  e.stopPropagation();
                  const rt = performance.now() - teleTarget.spawnedAt;
                  recordHit(rt, 1);
                  spawnHitEffect(teleTarget.x, teleTarget.y, `+1 · ${Math.round(rt)}ms`);
                  setFeedback(`Crisp hit! ${Math.round(rt)} ms`);
                  setTeleTarget({
                    x: 10 + Math.random() * 80,
                    y: 14 + Math.random() * 72,
                    spawnedAt: performance.now(),
                  });
                }}
                style={{ left: `${teleTarget.x}%`, top: `${teleTarget.y}%` }}
                className="animate-target-glow absolute -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full bg-emerald-500/20 border-2 border-emerald-300 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform duration-150"
              >
                <span className="h-6 w-6 rounded-full bg-gradient-to-br from-emerald-200 to-teal-400 shadow-[0_0_16px_#34d399]" />
              </button>
            </div>
          )}

          {/* GAME 2: PERIPHERAL AWARENESS */}
          {mode === 'peripheral' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(8,47,73,0.28)_0%,rgba(2,6,23,0.98)_75%)] flex items-center justify-center select-none overflow-hidden shadow-2xl">
              {/* Subtle orbital visual field guides */}
              <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-dashed border-cyan-500/15" />
              <div className="pointer-events-none absolute h-44 w-44 rounded-full border border-white/[0.05]" />

              {hitEffects.map((eff) => (
                <span
                  key={eff.id}
                  style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                  className="animate-float-score pointer-events-none absolute text-xs font-mono font-semibold text-cyan-300"
                >
                  {eff.label}
                </span>
              ))}

              <div className="flex flex-col items-center pointer-events-none">
                <div className="h-11 w-11 rounded-full border border-teal-400/50 bg-teal-500/10 flex items-center justify-center text-teal-300 font-bold text-lg shadow-[0_0_20px_rgba(20,184,166,0.3)]">
                  +
                </div>
                <span className="text-[11px] text-slate-400 mt-1.5">
                  Soft central gaze
                </span>
              </div>

              {Array.from({ length: 8 }).map((_, idx) => {
                const angle = (idx / 8) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + Math.cos(angle) * 37;
                const y = 50 + Math.sin(angle) * 37;
                const active = periLit === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Peripheral node ${idx + 1}`}
                    onClick={() => {
                      if (active) {
                        const rt = performance.now() - periSpawnRef.current;
                        recordHit(rt, 1);
                        setPeriLit(null);
                        spawnHitEffect(x, y, `${Math.round(rt)}ms`);
                        setFeedback(`Peripheral hit (${Math.round(rt)} ms)`);
                      } else {
                        recordMiss();
                        setFeedback('Tap the illuminated outer ring node');
                      }
                    }}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 transition-all duration-200 ${
                      active
                        ? 'border-cyan-200 bg-cyan-400/35 shadow-[0_0_32px_rgba(34,211,238,0.85)] scale-110'
                        : 'border-white/[0.08] bg-slate-900/75 hover:border-cyan-400/40'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* GAME 3: ZIG-ZAG SMOOTH PURSUIT */}
          {mode === 'zigzag' && (
            <div
              onClick={handleZigTap}
              className="relative h-[440px] w-full rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(46,16,101,0.22)_0%,rgba(2,6,23,0.98)_80%)] overflow-hidden select-none cursor-pointer shadow-2xl"
            >
              <p className="absolute top-4 inset-x-0 text-center text-xs text-slate-400 pointer-events-none">
                Track the comet smoothly. Click or press Space when it glows bright amber.
              </p>

              {/* Liquid comet trail */}
              {zigTrail.map((pt, i) => {
                const ratio = (i + 1) / (zigTrail.length + 1);
                return (
                  <div
                    key={i}
                    style={{
                      left: `${pt.x}%`,
                      top: `${pt.y}%`,
                      opacity: ratio * 0.4,
                      transform: `translate(-50%, -50%) scale(${0.4 + ratio * 0.5})`,
                    }}
                    className={`pointer-events-none absolute h-8 w-8 rounded-full blur-[1px] ${
                      zigPulse ? 'bg-amber-400' : 'bg-violet-400'
                    }`}
                  />
                );
              })}

              {hitEffects.map((eff) => (
                <div key={eff.id} className="pointer-events-none">
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-ripple absolute h-16 w-16 rounded-full border-2 border-amber-300"
                  />
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-float-score absolute text-xs font-mono font-bold text-amber-300"
                  >
                    {eff.label}
                  </span>
                </div>
              ))}

              <div
                style={{ left: `${zigPos.x}%`, top: `${zigPos.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 sm:h-16 sm:w-16 rounded-full border-2 flex items-center justify-center transition-colors duration-150 ${
                  zigPulse
                    ? 'border-amber-200 bg-amber-400/40 shadow-[0_0_38px_rgba(251,191,36,0.9)]'
                    : 'border-violet-300 bg-violet-500/25 shadow-[0_0_26px_rgba(139,92,246,0.6)]'
                }`}
              >
                <span
                  className={`h-6 w-6 rounded-full ${
                    zigPulse
                      ? 'bg-amber-200 shadow-[0_0_16px_#fcd34d]'
                      : 'bg-violet-300 shadow-[0_0_14px_#a78bfa]'
                  }`}
                />
              </div>
            </div>
          )}

          {/* GAME 4: DYNAMIC TILE SCAN */}
          {mode === 'tile' && (
            <div className="rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(120,53,15,0.16)_0%,rgba(2,6,23,0.98)_75%)] p-6 flex flex-col items-center justify-center min-h-[440px] shadow-2xl">
              <p className="text-xs text-slate-400 mb-5">
                Spot and tap the one arrow facing a unique direction
              </p>
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${tileBoard.size}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: tileBoard.size * tileBoard.size }).map(
                  (_, idx) => {
                    const isOdd = idx === tileBoard.oddIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (isOdd) {
                            const rt = performance.now() - tileBoard.spawnedAt;
                            recordHit(rt, 1);
                            setFeedback(`Spotted in ${Math.round(rt)} ms!`);
                            spawnTileBoard();
                          } else {
                            recordMiss();
                            setFeedback('Look closely for the unique direction');
                          }
                        }}
                        className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl border border-white/[0.09] bg-slate-900/80 text-2xl font-bold text-amber-300 hover:border-amber-400/70 hover:bg-amber-500/15 hover:scale-105 active:scale-95 transition-all duration-150 shadow-inner"
                      >
                        {isOdd ? tileBoard.oddArrow : tileBoard.baseArrow}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {/* GAME 5: 3D DEPTH & FOCUS SHIFT */}
          {mode === 'depth_3d' && (
            <div
              onClick={handleDepthTap}
              className="relative h-[440px] w-full rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(12,74,110,0.28)_0%,rgba(2,6,23,0.98)_78%)] flex items-center justify-center overflow-hidden select-none cursor-pointer shadow-2xl"
            >
              <p className="absolute top-4 inset-x-0 text-center text-xs text-slate-400">
                Click or press Space when the gliding sky ring aligns with the emerald target ring.
              </p>

              {/* Subtle perspective ambient rings */}
              <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-white/[0.04]" />
              <div className="pointer-events-none absolute h-32 w-32 rounded-full border border-white/[0.04]" />

              {hitEffects.map((eff) => (
                <span
                  key={eff.id}
                  style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                  className="animate-float-score pointer-events-none absolute text-xs font-mono font-bold text-emerald-300"
                >
                  {eff.label}
                </span>
              ))}

              {/* Fixed target ring */}
              <div
                className="absolute rounded-full border-2 border-dashed border-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.2)]"
                style={{ width: 210, height: 210 }}
              />
              {/* Oscillating ring */}
              <div
                className="absolute rounded-full border-4 border-sky-400 shadow-[0_0_28px_rgba(56,189,248,0.55)]"
                style={{
                  width: 290 * depthScale,
                  height: 290 * depthScale,
                }}
              />
              {dichopticMode && (
                <>
                  <div
                    className="absolute rounded-full border-2 border-red-500/75 mix-blend-screen"
                    style={{
                      width: 290 * depthScale,
                      height: 290 * depthScale,
                      transform: 'translateX(-8px)',
                    }}
                  />
                  <div
                    className="absolute rounded-full border-2 border-cyan-400/75 mix-blend-screen"
                    style={{
                      width: 290 * depthScale,
                      height: 290 * depthScale,
                      transform: 'translateX(8px)',
                    }}
                  />
                </>
              )}
              <div className="h-3.5 w-3.5 rounded-full bg-white/90 shadow-[0_0_12px_#ffffff]" />
            </div>
          )}

          {/* GAME 6: FLASH VISUAL MEMORY */}
          {mode === 'flash_memory' && (
            <div className="rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(136,19,55,0.18)_0%,rgba(2,6,23,0.98)_75%)] p-6 flex flex-col items-center justify-center min-h-[440px] space-y-5 shadow-2xl">
              <span className="rounded-full border border-rose-400/30 bg-rose-500/10 px-4 py-1 text-xs font-semibold text-rose-200">
                {flashState.stage === 'show'
                  ? `Round ${flashState.round}: Memorize the glowing pattern...`
                  : `Round ${flashState.round}: Tap the ${flashState.targets.length} remembered tiles`}
              </span>
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 16 }).map((_, idx) => {
                  const isTarget = flashState.targets.includes(idx);
                  const isSelected = flashState.selected.includes(idx);
                  const lit =
                    (flashState.stage === 'show' && isTarget) ||
                    (flashState.stage === 'input' && isSelected);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={flashState.stage === 'show' || isSelected}
                      onClick={() => {
                        if (isTarget) {
                          recordHit(undefined, 1);
                          const nextSelected = [...flashState.selected, idx];
                          if (nextSelected.length === flashState.targets.length) {
                            setFeedback(`Round ${flashState.round} cleared!`);
                            spawnFlashRound(flashState.round + 1);
                          } else {
                            setFlashState((prev) => ({
                              ...prev,
                              selected: nextSelected,
                            }));
                          }
                        } else {
                          recordMiss();
                          setFeedback('Not in the flash pattern — starting next round');
                          spawnFlashRound(flashState.round + 1);
                        }
                      }}
                      className={`h-16 w-16 rounded-2xl border-2 transition-all duration-200 ${
                        lit
                          ? 'border-rose-300 bg-rose-500/40 shadow-[0_0_22px_rgba(244,63,94,0.65)] scale-105'
                          : 'border-white/[0.08] bg-slate-900/80 hover:border-rose-400/45 active:scale-95'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* GAME 7: MULTIPLE OBJECT TRACKING (MOT) */}
          {mode === 'mot_skills' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-white/[0.09] bg-[radial-gradient(circle_at_center,rgba(49,46,129,0.24)_0%,rgba(2,6,23,0.98)_80%)] overflow-hidden select-none shadow-2xl">
              <div className="absolute top-4 inset-x-0 flex justify-center pointer-events-none">
                <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-4 py-1 text-xs font-medium text-indigo-200">
                  {motStage === 'highlight' && 'Memorize the 3 glowing emerald spheres...'}
                  {motStage === 'move' && 'Keep tracking all 3 spheres smoothly...'}
                  {motStage === 'recall' && 'Motion stopped — tap the 3 original spheres'}
                </span>
              </div>
              {motBalls.map((ball) => {
                const picked = motPicked.includes(ball.id);
                const showEmerald =
                  (motStage === 'highlight' && ball.isTarget) ||
                  (picked && ball.isTarget);
                const showWrong = picked && !ball.isTarget;
                return (
                  <button
                    key={ball.id}
                    type="button"
                    disabled={motStage !== 'recall' || picked}
                    onClick={() => {
                      const nextPicked = [...motPicked, ball.id];
                      setMotPicked(nextPicked);
                      if (ball.isTarget) {
                        recordHit(undefined, 1);
                      } else {
                        recordMiss();
                      }
                      if (nextPicked.length >= 3) {
                        setFeedback('Next MOT round starting...');
                        window.setTimeout(() => spawnMotRound(), 800);
                      }
                    }}
                    style={{ left: `${ball.x}%`, top: `${ball.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-12 w-12 rounded-full border-2 transition-colors duration-200 ${
                      showEmerald
                        ? 'border-emerald-200 bg-gradient-to-br from-emerald-300/60 to-teal-500/40 shadow-[0_0_24px_rgba(16,185,129,0.8)]'
                        : showWrong
                          ? 'border-rose-400 bg-rose-500/40'
                          : 'border-indigo-300/60 bg-gradient-to-br from-slate-700/90 to-slate-900/90 hover:border-white'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* ERGONOMICS 8: SQUEEZE-BLINK COACH */}
          {mode === 'squeeze_blink' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-teal-500/20 bg-[radial-gradient(circle_at_center,rgba(13,148,136,0.22)_0%,rgba(2,6,23,0.98)_75%)] flex flex-col items-center justify-center gap-6 p-6 text-center overflow-hidden shadow-2xl">
              <div className="relative flex items-center justify-center">
                <div
                  className={`absolute h-56 w-56 rounded-full border border-teal-400/20 transition-all duration-1000 ease-in-out ${
                    blinkStep === 'squeeze'
                      ? 'scale-75 opacity-80'
                      : blinkStep === 'open'
                        ? 'scale-110 opacity-30'
                        : 'scale-95 opacity-55'
                  }`}
                />
                <div
                  className={`h-44 w-44 rounded-full border-4 flex flex-col items-center justify-center transition-all duration-700 ease-in-out ${
                    blinkStep === 'squeeze'
                      ? 'scale-75 border-teal-300 bg-teal-500/30 shadow-[0_0_40px_rgba(45,212,191,0.5)]'
                      : blinkStep === 'close'
                        ? 'scale-90 border-teal-500/80 bg-teal-500/15'
                        : 'scale-105 border-emerald-400/80 bg-emerald-500/10 shadow-[0_0_28px_rgba(16,185,129,0.25)]'
                  }`}
                >
                  <span className="text-lg font-bold text-white uppercase tracking-wider">
                    {blinkStep === 'close' && 'Close Gently'}
                    {blinkStep === 'squeeze' && 'Soft Squeeze'}
                    {blinkStep === 'relax' && 'Relax Lids'}
                    {blinkStep === 'open' && 'Open Wide'}
                  </span>
                  <span className="text-xs font-mono text-teal-200/80 mt-1">
                    Blink #{blinkCount + 1}
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-300 max-w-md leading-relaxed">
                Gentle full-lid blinks encourage natural tear-film coverage and
                lasting eye comfort throughout heavy screen days.
              </p>
            </div>
          )}

          {/* ERGONOMICS 9: 20-20-20 FOCUS RESET */}
          {mode === 'focus_20_20_20' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-emerald-500/20 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.20)_0%,rgba(2,6,23,0.98)_75%)] flex flex-col items-center justify-center gap-6 p-6 text-center shadow-2xl">
              <div className="relative h-48 w-48 flex items-center justify-center">
                <svg
                  viewBox="0 0 180 180"
                  className="absolute inset-0 h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="90"
                    cy="90"
                    r="80"
                    stroke="rgba(148,163,184,0.14)"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r="80"
                    stroke="#34d399"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 80}
                    strokeDashoffset={
                      2 * Math.PI * 80 * (1 - progressPct / 100)
                    }
                    className="transition-all duration-1000 ease-linear drop-shadow-[0_0_10px_rgba(52,211,153,0.6)]"
                  />
                </svg>
                <div className="flex flex-col items-center">
                  <span className="text-5xl font-bold font-mono text-emerald-300 tabular-nums">
                    {timeLeft}
                  </span>
                  <span className="text-[11px] text-slate-400 uppercase tracking-widest mt-1">
                    seconds
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-white">
                  Look at an object 20+ feet away
                </h2>
                <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                  Relax your shoulders, breathe slowly, and let your near-focusing
                  muscles unwind until the serene ring completes.
                </p>
              </div>
            </div>
          )}

          {/* PRO 1: COLOR-WORD REFLEX (STROOP) */}
          {mode === 'stroop_reflex' && (
            <div className="rounded-3xl border border-amber-400/25 bg-[radial-gradient(circle_at_center,rgba(180,83,9,0.18)_0%,rgba(2,6,23,0.98)_75%)] p-8 flex flex-col items-center justify-center min-h-[440px] gap-8 shadow-2xl">
              <div className="text-center space-y-2">
                <p className="text-xs uppercase tracking-wider text-amber-300/90 font-semibold">
                  Tap the INK COLOR — ignore what the word says
                </p>
                <div
                  className={`text-5xl sm:text-6xl font-black tracking-tight select-none py-4 drop-shadow-[0_0_24px_rgba(255,255,255,0.15)] ${stroop.inkTextClass}`}
                >
                  {stroop.wordLabel}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-xl">
                {STROOP_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (c.id === stroop.inkId) {
                        const rt = performance.now() - stroop.spawnedAt;
                        recordHit(rt, 1);
                        setFeedback(`Sharp filter! ${Math.round(rt)} ms`);
                      } else {
                        recordMiss();
                        setFeedback('Match the ink color, not the word!');
                      }
                      spawnStroopPrompt();
                    }}
                    className={`rounded-2xl border py-3.5 text-sm font-bold tracking-wide transition-all duration-150 active:scale-95 ${c.btnClass}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PRO 2: DICHOPTIC ORBIT CHASE */}
          {mode === 'dichoptic_chase' && (
            <div
              onClick={handleOrbitTap}
              className="relative h-[440px] w-full rounded-3xl border border-cyan-400/25 bg-[radial-gradient(circle_at_center,rgba(8,47,73,0.3)_0%,rgba(2,6,23,0.98)_80%)] flex items-center justify-center overflow-hidden select-none cursor-pointer shadow-2xl"
            >
              <p className="absolute top-4 inset-x-0 text-center text-xs text-slate-400 pointer-events-none">
                Click or press Space when the Crimson &amp; Cyan orbs overlap inside the center fusion ring.
              </p>

              {/* Center fusion ring */}
              <div
                className={`h-24 w-24 rounded-full border-2 border-dashed transition-all duration-150 ${
                  orbitPair.aligned
                    ? 'border-emerald-300 bg-emerald-400/15 scale-110 shadow-[0_0_32px_rgba(52,211,153,0.45)]'
                    : 'border-white/20 bg-white/[0.02]'
                }`}
              />

              {hitEffects.map((eff) => (
                <div key={eff.id} className="pointer-events-none">
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-ripple absolute h-20 w-20 rounded-full border-2 border-emerald-300"
                  />
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-float-score absolute text-xs font-mono font-bold text-emerald-300"
                  >
                    {eff.label}
                  </span>
                </div>
              ))}

              {/* Crimson channel orb */}
              <div
                style={{ left: `${orbitPair.redX}%`, top: `${orbitPair.redY}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-2 border-rose-400 bg-rose-500/35 mix-blend-screen shadow-[0_0_28px_rgba(244,63,94,0.8)]"
              />
              {/* Cyan channel orb */}
              <div
                style={{ left: `${orbitPair.cyanX}%`, top: `${orbitPair.cyanY}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-2 border-cyan-300 bg-cyan-400/35 mix-blend-screen shadow-[0_0_28px_rgba(34,211,238,0.8)]"
              />
            </div>
          )}

          {/* PRO 3: SPLIT-FIELD DUAL FOCUS */}
          {mode === 'peripheral_dual' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-violet-400/25 bg-[radial-gradient(circle_at_center,rgba(76,29,149,0.24)_0%,rgba(2,6,23,0.98)_75%)] flex items-center justify-center select-none overflow-hidden shadow-2xl">
              <p className="absolute top-4 inset-x-0 text-center text-xs text-violet-200/90 pointer-events-none">
                Tap the lit outer orb ONLY when the center number is <strong className="text-emerald-300">EVEN</strong>. Skip odd numbers!
              </p>

              <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-dashed border-violet-400/20" />

              {hitEffects.map((eff) => (
                <span
                  key={eff.id}
                  style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                  className="animate-float-score pointer-events-none absolute text-xs font-mono font-bold text-emerald-300"
                >
                  {eff.label}
                </span>
              ))}

              {/* Center numeric cue */}
              <div className="flex flex-col items-center pointer-events-none">
                <div className="h-16 w-16 rounded-2xl border-2 border-violet-400/60 bg-slate-950/90 flex items-center justify-center text-3xl font-black font-mono text-white shadow-[0_0_24px_rgba(139,92,246,0.4)]">
                  {dualCue.centerNum}
                </div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400 mt-1.5">
                  {dualCue.centerNum % 2 === 0 ? 'Even → Tap' : 'Odd → Hold'}
                </span>
              </div>

              {Array.from({ length: 8 }).map((_, idx) => {
                const angle = (idx / 8) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + Math.cos(angle) * 37;
                const y = 50 + Math.sin(angle) * 37;
                const active = dualCue.litNode === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Dual peripheral node ${idx + 1}`}
                    onClick={() => {
                      const isEven = dualCue.centerNum % 2 === 0;
                      if (active && isEven) {
                        const rt = performance.now() - dualCue.spawnedAt;
                        recordHit(rt, 1);
                        setDualCue((prev) => ({ ...prev, litNode: null }));
                        spawnHitEffect(x, y, `+1 · ${Math.round(rt)}ms`);
                        setFeedback(`Split-field hit (${Math.round(rt)} ms)`);
                      } else if (active && !isEven) {
                        recordMiss();
                        setDualCue((prev) => ({ ...prev, litNode: null }));
                        setFeedback('Center number was ODD — hold back!');
                      } else {
                        recordMiss();
                        setFeedback('Tap the lit outer orb on EVEN cues');
                      }
                    }}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 transition-all duration-200 ${
                      active
                        ? 'border-violet-200 bg-violet-400/40 shadow-[0_0_30px_rgba(167,139,250,0.85)] scale-110'
                        : 'border-white/[0.08] bg-slate-900/75 hover:border-violet-400/40'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* PRO 4: RAPID SEQUENCE MATRIX (SCHULTE SWEEP) */}
          {mode === 'quantum_sequence' && (
            <div className="rounded-3xl border border-emerald-400/25 bg-[radial-gradient(circle_at_center,rgba(6,78,59,0.22)_0%,rgba(2,6,23,0.98)_75%)] p-6 flex flex-col items-center justify-center min-h-[440px] space-y-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1 text-xs font-semibold text-emerald-200">
                  Find Next Number:{' '}
                  <strong className="font-mono text-sm text-white">
                    {matrixState.nextTarget}
                  </strong>
                </span>
              </div>

              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${matrixState.cols}, minmax(0, 1fr))`,
                }}
              >
                {matrixState.numbers.map((num) => {
                  const cleared = num < matrixState.nextTarget;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={cleared}
                      onClick={() => {
                        if (num === matrixState.nextTarget) {
                          const rt = performance.now() - matrixState.lastTapAt;
                          recordHit(rt, 1);
                          if (num === matrixState.numbers.length) {
                            setFeedback('Matrix cleared! Dealing fresh sweep...');
                            spawnMatrixBoard();
                          } else {
                            setFeedback(`Hit ${num} (${Math.round(rt)} ms)`);
                            setMatrixState((prev) => ({
                              ...prev,
                              nextTarget: prev.nextTarget + 1,
                              lastTapAt: performance.now(),
                            }));
                          }
                        } else {
                          recordMiss();
                          setFeedback(`Look for ${matrixState.nextTarget} next`);
                        }
                      }}
                      className={`h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 text-2xl font-black font-mono transition-all duration-150 ${
                        cleared
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400/40 scale-95'
                          : 'border-white/[0.1] bg-slate-900/85 text-white hover:border-emerald-400/60 hover:bg-emerald-500/15 active:scale-95 shadow-inner'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* COLOR VISION 1 (FREE): CHROMATIC DOT PLATE (ISHIHARA-INSPIRED) */}
          {mode === 'ishihara_plate' && (
            <div className="rounded-3xl border border-rose-400/25 bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.55)_0%,rgba(2,6,23,0.98)_80%)] p-6 sm:p-8 flex flex-col items-center justify-center min-h-[460px] gap-6 shadow-2xl">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-1 font-semibold text-rose-200">
                  {ishihara.axisLabel}
                </span>
                <span className="text-slate-400">
                  Which numeral is hidden in the chromatic dots?
                </span>
              </div>

              <div className="rounded-full border border-white/[0.1] bg-slate-950/90 p-3 shadow-[0_0_40px_rgba(0,0,0,0.65)]">
                <svg
                  viewBox="0 0 220 220"
                  className="h-56 w-56 sm:h-64 sm:w-64"
                  role="img"
                  aria-label="Chromatic dot plate"
                >
                  <circle cx="110" cy="110" r="102" fill="#0b1220" />
                  {ishihara.dots.map((dot, idx) => (
                    <circle
                      key={idx}
                      cx={dot.cx}
                      cy={dot.cy}
                      r={dot.r}
                      fill={dot.fill}
                    />
                  ))}
                </svg>
              </div>

              <div className="grid grid-cols-4 gap-3 w-full max-w-md">
                {ishihara.choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      const nextRound = colorRound + 1;
                      if (choice === ishihara.digit) {
                        const rt = performance.now() - ishihara.spawnedAt;
                        recordHit(rt, 1);
                        setFeedback(`Correct (${ishihara.digit}) in ${Math.round(rt)} ms!`);
                      } else {
                        recordMiss();
                        setFeedback(`That plate held "${ishihara.digit}" — trying next axis`);
                      }
                      setColorRound(nextRound);
                      setIshihara(generateIshiharaPlate(nextRound));
                    }}
                    className="rounded-2xl border border-white/[0.12] bg-slate-900/90 py-3.5 text-xl font-black font-mono text-white hover:border-rose-400/60 hover:bg-rose-500/15 active:scale-95 transition-all"
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* COLOR VISION 2 (FREE): SUBTLE HUE FINDER */}
          {mode === 'hue_odd_one' && (
            <div className="rounded-3xl border border-teal-400/25 bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.7)_0%,rgba(2,6,23,0.98)_80%)] p-6 flex flex-col items-center justify-center min-h-[440px] gap-5 shadow-2xl">
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-1 font-semibold text-teal-200">
                  {hueGrid.axisName}
                </span>
                <span className="text-slate-400">Tap the tile with the slightly shifted hue</span>
              </div>

              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${hueGrid.size}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: hueGrid.size * hueGrid.size }).map((_, idx) => {
                  const isOdd = idx === hueGrid.oddIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={isOdd ? 'Shifted hue tile' : `Base hue tile ${idx + 1}`}
                      onClick={() => {
                        const nextRound = colorRound + 1;
                        if (isOdd) {
                          const rt = performance.now() - hueGrid.spawnedAt;
                          recordHit(rt, 1);
                          setFeedback(`Sharp hue spot! ${Math.round(rt)} ms`);
                          setColorRound(nextRound);
                          setHueGrid(generateHueGrid(nextRound));
                        } else {
                          recordMiss();
                          setFeedback('Scan closely for the subtle hue contrast');
                        }
                      }}
                      style={{
                        backgroundColor: isOdd ? hueGrid.oddColor : hueGrid.baseColor,
                      }}
                      className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border border-white/15 shadow-lg hover:scale-105 active:scale-95 transition-transform duration-150"
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* COLOR VISION 3 (PRO): CHROMATIC GRADIENT SORT */}
          {mode === 'spectrum_sort' && (
            <div className="rounded-3xl border border-amber-400/25 bg-[radial-gradient(circle_at_center,rgba(120,53,15,0.18)_0%,rgba(2,6,23,0.98)_80%)] p-6 sm:p-8 flex flex-col items-center justify-center min-h-[440px] gap-7 shadow-2xl">
              <div className="text-center space-y-1.5">
                <span className="inline-block rounded-full border border-amber-400/35 bg-amber-500/15 px-3.5 py-1 text-xs font-semibold text-amber-200">
                  {spectrum.axisName}
                </span>
                <p className="text-xs text-slate-300">
                  Tap two middle swatches to swap them until the gradient flows smoothly from left to right.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {/* Left Locked Anchor */}
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    style={{ backgroundColor: spectrum.leftAnchor.color }}
                    className="h-24 w-12 sm:h-28 sm:w-14 rounded-2xl border-2 border-white/40 shadow-lg"
                  />
                  <span className="text-[10px] font-mono text-slate-400">START</span>
                </div>

                {/* 5 Swappable Middle Swatches */}
                {spectrum.tiles.map((tile, idx) => {
                  const selected = spectrum.selectedPos === idx;
                  return (
                    <button
                      key={`${spectrum.round}-${tile.orderIndex}`}
                      type="button"
                      aria-label={`Gradient swatch ${idx + 1}`}
                      onClick={() => {
                        if (spectrum.selectedPos === null) {
                          setSpectrum((prev) => ({ ...prev, selectedPos: idx }));
                          return;
                        }
                        if (spectrum.selectedPos === idx) {
                          setSpectrum((prev) => ({ ...prev, selectedPos: null }));
                          return;
                        }
                        const swapped = [...spectrum.tiles];
                        const a = spectrum.selectedPos;
                        [swapped[a], swapped[idx]] = [swapped[idx], swapped[a]];
                        const solved = swapped.every(
                          (t, position) => t.orderIndex === position + 1
                        );
                        if (solved) {
                          const rt = performance.now() - spectrum.spawnedAt;
                          recordHit(Math.min(rt, 4500), 3);
                          const nextRound = colorRound + 1;
                          setFeedback('Seamless chromatic gradient solved! +3');
                          setColorRound(nextRound);
                          setSpectrum(generateSpectrumSort(nextRound));
                        } else {
                          setSpectrum((prev) => ({
                            ...prev,
                            tiles: swapped,
                            selectedPos: null,
                          }));
                          setFeedback('Swapped — keep ordering from left to right');
                        }
                      }}
                      className="flex flex-col items-center gap-1.5 group"
                    >
                      <div
                        style={{ backgroundColor: tile.color }}
                        className={`h-24 w-12 sm:h-28 sm:w-14 rounded-2xl border-2 transition-all duration-200 ${
                          selected
                            ? 'border-white scale-110 -translate-y-2 shadow-[0_0_24px_rgba(255,255,255,0.65)]'
                            : 'border-white/15 hover:scale-105 hover:border-white/50'
                        }`}
                      />
                      <span className="text-[10px] font-mono text-slate-500">
                        {selected ? 'PICKED' : `#${idx + 1}`}
                      </span>
                    </button>
                  );
                })}

                {/* Right Locked Anchor */}
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    style={{ backgroundColor: spectrum.rightAnchor.color }}
                    className="h-24 w-12 sm:h-28 sm:w-14 rounded-2xl border-2 border-white/40 shadow-lg"
                  />
                  <span className="text-[10px] font-mono text-slate-400">END</span>
                </div>
              </div>
            </div>
          )}

          {/* COLOR VISION 4 (PRO): BLUE-YELLOW TRITAN RADAR */}
          {mode === 'tritan_pulse' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-sky-400/25 bg-[radial-gradient(circle_at_center,rgba(30,58,138,0.28)_0%,rgba(2,6,23,0.98)_75%)] flex items-center justify-center select-none overflow-hidden shadow-2xl">
              <p className="absolute top-4 inset-x-0 text-center text-xs text-sky-200/90 pointer-events-none">
                Keep gaze softly centered — tap the outer orb shifting along the Blue-Yellow Tritan axis.
              </p>

              <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-dashed border-sky-400/20" />

              {hitEffects.map((eff) => (
                <span
                  key={eff.id}
                  style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                  className="animate-float-score pointer-events-none absolute text-xs font-mono font-bold text-amber-200"
                >
                  {eff.label}
                </span>
              ))}

              <div className="flex flex-col items-center pointer-events-none">
                <div className="h-11 w-11 rounded-full border border-sky-400/60 bg-sky-500/15 flex items-center justify-center text-sky-200 font-bold">
                  △
                </div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400 mt-1">
                  Tritan Anchor
                </span>
              </div>

              {Array.from({ length: 8 }).map((_, idx) => {
                const angle = (idx / 8) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + Math.cos(angle) * 37;
                const y = 50 + Math.sin(angle) * 37;
                const active = tritanLit === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Tritan node ${idx + 1}`}
                    onClick={() => {
                      if (active) {
                        const rt = performance.now() - tritanSpawnRef.current;
                        recordHit(rt, 1);
                        setTritanLit(null);
                        spawnHitEffect(x, y, `${Math.round(rt)}ms`);
                        setFeedback(`Tritan shift spotted (${Math.round(rt)} ms)`);
                      } else {
                        recordMiss();
                        setFeedback('Spot the warm yellow-lime shift among the violet-blue orbs');
                      }
                    }}
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      backgroundColor: active ? '#d4e157' : '#5c6bc0',
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 transition-all duration-200 ${
                      active
                        ? 'border-amber-200 shadow-[0_0_28px_rgba(212,225,87,0.75)] scale-110'
                        : 'border-indigo-300/35 hover:border-white/50'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* COLOR VISION 5 (PRO): CHROMATIC CAMOUFLAGE HUNT */}
          {mode === 'camo_shapes' && (
            <div className="rounded-3xl border border-indigo-400/25 bg-[radial-gradient(circle_at_center,rgba(49,46,129,0.22)_0%,rgba(2,6,23,0.98)_80%)] p-6 flex flex-col items-center justify-center min-h-[440px] gap-6 shadow-2xl">
              <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-5 py-1.5 text-sm font-bold text-white">
                {camoBoard.prompt}
              </span>

              <div className="grid grid-cols-4 gap-3.5 sm:gap-4">
                {camoBoard.tokens.map((tok) => (
                  <button
                    key={tok.id}
                    type="button"
                    aria-label={`${tok.colorLabel} ${tok.shape}`}
                    onClick={() => {
                      if (tok.id === camoBoard.targetTokenId) {
                        const rt = performance.now() - camoBoard.spawnedAt;
                        recordHit(rt, 1);
                        setFeedback(`Isolated in ${Math.round(rt)} ms!`);
                        setCamoBoard(generateCamoBoard());
                      } else {
                        recordMiss();
                        setFeedback(`Keep looking — ${camoBoard.prompt}`);
                      }
                    }}
                    className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border border-white/[0.08] bg-slate-900/75 flex items-center justify-center hover:border-white/35 hover:scale-105 active:scale-95 transition-all"
                  >
                    <svg viewBox="0 0 40 40" className="h-11 w-11" aria-hidden="true">
                      {tok.shape === 'circle' && (
                        <circle cx="20" cy="20" r="13" fill={tok.fill} />
                      )}
                      {tok.shape === 'diamond' && (
                        <polygon points="20,5 35,20 20,35 5,20" fill={tok.fill} />
                      )}
                      {tok.shape === 'triangle' && (
                        <polygon points="20,6 35,33 5,33" fill={tok.fill} />
                      )}
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* REGULAR NEW 8: FIGURE-8 INFINITY FLOW */}
          {mode === 'infinity_track' && (
            <div
              onClick={handleInfinityTap}
              className="relative h-[440px] w-full rounded-3xl border border-teal-400/25 bg-[radial-gradient(circle_at_center,rgba(13,148,136,0.22)_0%,rgba(2,6,23,0.98)_80%)] flex items-center justify-center overflow-hidden select-none cursor-pointer shadow-2xl"
            >
              <p className="absolute top-4 inset-x-0 text-center text-xs text-slate-400 pointer-events-none">
                Follow the figure-8 infinity loop smoothly. Click or press Space when the orb enters the center ring.
              </p>

              {/* Center crossover ring */}
              <div
                className={`h-24 w-24 rounded-full border-2 border-dashed transition-all duration-150 ${
                  infPos.inCenter
                    ? 'border-emerald-300 bg-emerald-400/15 scale-110 shadow-[0_0_28px_rgba(52,211,153,0.45)]'
                    : 'border-white/15 bg-white/[0.02]'
                }`}
              />

              {/* Luminous trail */}
              {infTrail.map((pt, i) => {
                const ratio = (i + 1) / (infTrail.length + 1);
                return (
                  <div
                    key={i}
                    style={{
                      left: `${pt.x}%`,
                      top: `${pt.y}%`,
                      opacity: ratio * 0.38,
                      transform: `translate(-50%, -50%) scale(${0.35 + ratio * 0.55})`,
                    }}
                    className="pointer-events-none absolute h-8 w-8 rounded-full bg-teal-400 blur-[1px]"
                  />
                );
              })}

              {hitEffects.map((eff) => (
                <div key={eff.id} className="pointer-events-none">
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-ripple absolute h-20 w-20 rounded-full border-2 border-emerald-300"
                  />
                  <span
                    style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                    className="animate-float-score absolute text-xs font-mono font-bold text-emerald-300"
                  >
                    {eff.label}
                  </span>
                </div>
              ))}

              <div
                style={{ left: `${infPos.x}%`, top: `${infPos.y}%` }}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-14 w-14 rounded-full border-2 flex items-center justify-center transition-colors ${
                  infPos.inCenter
                    ? 'border-emerald-200 bg-emerald-400/40 shadow-[0_0_32px_rgba(52,211,153,0.9)]'
                    : 'border-teal-300 bg-teal-500/25 shadow-[0_0_24px_rgba(45,212,191,0.55)]'
                }`}
              >
                <span className="h-5 w-5 rounded-full bg-teal-200" />
              </div>
            </div>
          )}

          {/* REGULAR NEW 9: 12-POINT CLOCK SWEEP */}
          {mode === 'clock_sweep' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-sky-400/25 bg-[radial-gradient(circle_at_center,rgba(12,74,110,0.25)_0%,rgba(2,6,23,0.98)_75%)] flex items-center justify-center select-none overflow-hidden shadow-2xl">
              <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-white/[0.06]" />
              <div className="pointer-events-none text-center">
                <div className="h-8 w-8 mx-auto rounded-full border border-sky-400/40 flex items-center justify-center text-sky-300 text-xs font-bold">
                  +
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Move eyes only
                </span>
              </div>

              {Array.from({ length: 12 }).map((_, idx) => {
                const angle = (idx / 12) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + Math.cos(angle) * 39;
                const y = 50 + Math.sin(angle) * 39;
                const active = clockTarget.hourIdx === idx;
                const label = idx === 0 ? 12 : idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Clock point ${label}`}
                    onClick={() => {
                      if (active) {
                        const rt = performance.now() - clockTarget.spawnedAt;
                        recordHit(rt, 1);
                        const nextIdx =
                          Math.random() > 0.45
                            ? (idx + 6) % 12
                            : (idx + 1 + Math.floor(Math.random() * 4)) % 12;
                        setClockTarget({ hourIdx: nextIdx, spawnedAt: performance.now() });
                        setFeedback(`Clock ${label} hit! ${Math.round(rt)} ms`);
                      } else {
                        recordMiss();
                        setFeedback('Tap the illuminated clock hour');
                      }
                    }}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-11 w-11 rounded-full border-2 font-mono text-xs font-bold transition-all duration-150 ${
                      active
                        ? 'border-sky-200 bg-sky-400/40 text-white shadow-[0_0_26px_rgba(56,189,248,0.85)] scale-110'
                        : 'border-white/[0.08] bg-slate-900/80 text-slate-400 hover:border-sky-400/40'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {/* REGULAR NEW 10: CONTRAST RHYTHM PULSE */}
          {mode === 'focus_pulse' && (
            <div className="rounded-3xl border border-violet-400/25 bg-[radial-gradient(circle_at_center,rgba(76,29,149,0.2)_0%,rgba(2,6,23,0.98)_80%)] p-6 flex flex-col items-center justify-center min-h-[440px] gap-6 shadow-2xl">
              <p className="text-xs text-violet-200/90">
                Tap the one orb sharpening to crisp high-contrast clarity
              </p>
              <div className="grid grid-cols-3 gap-5">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const sharp = idx === pulseTarget.idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={sharp ? 'Sharp contrast orb' : `Soft orb ${idx + 1}`}
                      onClick={() => {
                        if (sharp) {
                          const rt = performance.now() - pulseTarget.spawnedAt;
                          recordHit(rt, 1);
                          let next = Math.floor(Math.random() * 9);
                          if (next === idx) next = (idx + 1) % 9;
                          setPulseTarget({ idx: next, spawnedAt: performance.now() });
                          setFeedback(`Sharp focus! ${Math.round(rt)} ms`);
                        } else {
                          recordMiss();
                          setFeedback('Spot the clearest high-contrast orb');
                        }
                      }}
                      className={`h-20 w-20 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        sharp
                          ? 'border-emerald-200 bg-emerald-400/35 shadow-[0_0_28px_rgba(52,211,153,0.75)] opacity-100 scale-105'
                          : 'border-violet-400/25 bg-violet-500/10 opacity-30 blur-[1px] hover:opacity-50'
                      }`}
                    >
                      <span
                        className={`h-7 w-7 rounded-full ${
                          sharp ? 'bg-white' : 'bg-violet-300/40'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* REGULAR NEW 11: FALLING STAR REFLEX */}
          {mode === 'reflex_catcher' && (
            <div className="relative h-[440px] w-full rounded-3xl border border-amber-400/25 bg-[radial-gradient(circle_at_top,rgba(120,53,15,0.22)_0%,rgba(2,6,23,0.98)_80%)] overflow-hidden select-none shadow-2xl">
              <p className="absolute top-3 inset-x-0 text-center text-xs text-amber-200/90 pointer-events-none z-10">
                Tap glowing emerald stars before they fall past the bottom — avoid dark decoys!
              </p>

              {/* Subtle 4 vertical lane guides */}
              {[20, 40, 60, 80].map((left) => (
                <div
                  key={left}
                  style={{ left: `${left}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/[0.04]"
                />
              ))}

              {hitEffects.map((eff) => (
                <span
                  key={eff.id}
                  style={{ left: `${eff.x}%`, top: `${eff.y}%` }}
                  className="animate-float-score pointer-events-none absolute text-xs font-mono font-bold text-emerald-300"
                >
                  {eff.label}
                </span>
              ))}

              {stars.map((s) => {
                const leftPct = 20 + s.lane * 20;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={s.isStar ? 'Glowing Star' : 'Decoy Orb'}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCatchStar(s);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCatchStar(s);
                      }
                    }}
                    style={{ left: `${leftPct}%`, top: `${s.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-16 w-16 flex items-center justify-center cursor-pointer touch-manipulation focus:outline-none z-20"
                  >
                    <span
                      className={`pointer-events-none h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 flex items-center justify-center text-lg transition-transform active:scale-90 ${
                        s.isStar
                          ? 'border-emerald-200 bg-emerald-400/35 text-emerald-100 shadow-[0_0_24px_rgba(52,211,153,0.75)]'
                          : 'border-slate-700 bg-slate-900/90 text-slate-600'
                      }`}
                    >
                      {s.isStar ? '★' : '●'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* REGULAR NEW 12: RAPID MIRROR MATCH */}
          {mode === 'mirror_match' && (
            <div className="rounded-3xl border border-rose-400/25 bg-[radial-gradient(circle_at_center,rgba(136,19,55,0.2)_0%,rgba(2,6,23,0.98)_80%)] p-6 flex flex-col items-center justify-center min-h-[440px] gap-6 shadow-2xl">
              <p className="text-xs font-medium text-rose-200">
                Select which right-hand pattern is the exact left-to-right mirror reflection
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-8">
                {/* Original Source Pattern */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Source
                  </span>
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-slate-950/80 p-3">
                    {mirrorPuzzle.source.map((lit, idx) => (
                      <div
                        key={idx}
                        className={`h-10 w-10 rounded-lg border ${
                          lit
                            ? 'border-rose-300 bg-rose-400/55 shadow-[0_0_14px_rgba(244,63,94,0.5)]'
                            : 'border-white/[0.06] bg-slate-900/70'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-slate-500 font-mono text-xs hidden sm:block">
                  | MIRROR |
                </div>

                {/* Two Candidate Mirror Options */}
                <div className="flex items-center gap-4">
                  {mirrorPuzzle.options.map((opt, optIdx) => (
                    <button
                      key={optIdx}
                      type="button"
                      aria-label={`Mirror candidate ${optIdx + 1}`}
                      onClick={() => {
                        if (optIdx === mirrorPuzzle.correctIdx) {
                          const rt = performance.now() - mirrorPuzzle.spawnedAt;
                          recordHit(rt, 1);
                          setFeedback(`Exact mirror! ${Math.round(rt)} ms`);
                        } else {
                          recordMiss();
                          setFeedback('Check left-to-right symmetry carefully');
                        }
                        spawnMirrorPuzzle();
                      }}
                      className="flex flex-col items-center gap-2 group"
                    >
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 group-hover:text-emerald-300 transition">
                        Option {optIdx === 0 ? 'A' : 'B'}
                      </span>
                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-slate-950/80 p-3 group-hover:border-emerald-400/60 group-hover:scale-105 active:scale-95 transition-all">
                        {opt.map((lit, cIdx) => (
                          <div
                            key={cIdx}
                            className={`h-10 w-10 rounded-lg border ${
                              lit
                                ? 'border-teal-300 bg-teal-400/55'
                                : 'border-white/[0.06] bg-slate-900/70'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Summary Screen */}
      {phase === 'summary' && result && (
        <div className="animate-fade-up rounded-3xl glass-panel p-6 sm:p-9 space-y-6 border-teal-400/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                <GameEmblem mode={mode} className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                  Session Complete
                </p>
                <h2 className="text-2xl font-bold text-white mt-0.5">
                  {spec.name}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleDrillFavorite}
                aria-pressed={isFavorite}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isFavorite
                    ? 'border-rose-400/55 bg-rose-500/20 text-rose-200'
                    : 'border-white/[0.12] bg-slate-900/75 text-slate-300 hover:border-rose-400/45 hover:text-rose-200'
                }`}
              >
                <span>{isFavorite ? '♥ Favorited' : '♡ Favorite'}</span>
              </button>
              <span
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                  result.saved
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/[0.1] bg-slate-800/80 text-slate-300'
                }`}
              >
                {saving
                  ? 'Saving...'
                  : result.saved
                    ? 'Saved to Profile & Streak Updated'
                    : 'Guest Practice (Sign in to save streaks)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/70 p-4">
              <p className="text-xs text-slate-400">
                {mode === 'squeeze_blink' ? 'Complete Blinks' : 'Score'}
              </p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">
                {result.score}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/70 p-4">
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="text-2xl font-bold text-white mt-1">
                {result.accuracyPct !== null ? `${result.accuracyPct}%` : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/70 p-4">
              <p className="text-xs text-slate-400">Avg Reaction</p>
              <p className="text-2xl font-bold text-sky-400 mt-1">
                {result.avgReactionMs !== null
                  ? `${result.avgReactionMs} ms`
                  : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-slate-950/70 p-4">
              <p className="text-xs text-slate-400">Duration</p>
              <p className="text-2xl font-bold text-slate-200 mt-1">
                {result.durationSeconds}s
              </p>
            </div>
          </div>

          {!onSessionFinished && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={startDrill}
                className="btn-fluid-primary rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.assign('/');
                }}
                className="rounded-full border border-white/[0.1] bg-slate-900/70 px-5 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
              >
                Back to Workouts
              </button>
              <button
                type="button"
                onClick={() => setShowRollBlinkOverlay(true)}
                className="rounded-full border border-teal-400/35 bg-teal-500/10 px-4 py-2.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/20 transition"
              >
                Roll &amp; Blink Break
                {completedGamesCount > 0 &&
                completedGamesCount % GAMES_PER_ROLL_BLINK_BREAK !== 0
                  ? ` (Auto in ${GAMES_PER_ROLL_BLINK_BREAK - (completedGamesCount % GAMES_PER_ROLL_BLINK_BREAK)})`
                  : ''}
              </button>
              {result.guest && (
                <Link
                  href="/login"
                  className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-5 py-2.5 text-sm text-emerald-300 hover:bg-emerald-500/20 transition"
                >
                  Sign In to Track Streaks
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
