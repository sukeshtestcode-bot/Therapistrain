import { GAME_SPEC_MAP, type PlayableMode } from './games';

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const DAYS_OF_WEEK: ReadonlyArray<{
  key: DayOfWeek;
  short: string;
  full: string;
}> = [
  { key: 'mon', short: 'Mon', full: 'Monday' },
  { key: 'tue', short: 'Tue', full: 'Tuesday' },
  { key: 'wed', short: 'Wed', full: 'Wednesday' },
  { key: 'thu', short: 'Thu', full: 'Thursday' },
  { key: 'fri', short: 'Fri', full: 'Friday' },
  { key: 'sat', short: 'Sat', full: 'Saturday' },
  { key: 'sun', short: 'Sun', full: 'Sunday' },
] as const;

export interface DayPlan {
  day: DayOfWeek;
  isRestDay: boolean;
  drills: PlayableMode[];
  note: string;
}

export interface WeeklyPlan {
  planName: string;
  speedPreset: string;
  days: Record<DayOfWeek, DayPlan>;
  updatedAt: string;
}

export function getTodayDayKey(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const map: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay] ?? 'mon';
}

export function getDayTotalSeconds(dayPlan: DayPlan): number {
  if (dayPlan.isRestDay) return 0;
  return dayPlan.drills.reduce(
    (sum, mode) => sum + (GAME_SPEC_MAP[mode]?.defaultDurationSeconds ?? 45),
    0
  );
}

export function formatDurationCompact(seconds: number): string {
  if (seconds <= 0) return 'Rest';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

export interface WeeklyPlanTemplate {
  id: string;
  name: string;
  tagline: string;
  build: (isPro: boolean) => WeeklyPlan;
}

export const WEEKLY_PLAN_TEMPLATES: readonly WeeklyPlanTemplate[] = [
  {
    id: 'screen_comfort',
    name: 'Heavy Screen Comfort',
    tagline: 'Fatigue relief, figure-8 flow, blink cadence & 20-20-20 resets',
    build: () => ({
      planName: 'Heavy Screen Comfort',
      speedPreset: 'gentle',
      updatedAt: new Date().toISOString(),
      days: {
        mon: { day: 'mon', isRestDay: false, drills: ['infinity_track', 'squeeze_blink', 'focus_20_20_20'], note: 'Midday desk reset' },
        tue: { day: 'tue', isRestDay: false, drills: ['peripheral', 'depth_3d', 'squeeze_blink'], note: 'Afternoon comfort break' },
        wed: { day: 'wed', isRestDay: false, drills: ['focus_pulse', 'zigzag', 'focus_20_20_20'], note: 'Midweek eye unwind' },
        thu: { day: 'thu', isRestDay: false, drills: ['clock_sweep', 'squeeze_blink', 'focus_20_20_20'], note: 'Screen fatigue reset' },
        fri: { day: 'fri', isRestDay: false, drills: ['infinity_track', 'tile', 'squeeze_blink'], note: 'End-of-week comfort' },
        sat: { day: 'sat', isRestDay: false, drills: ['squeeze_blink', 'focus_20_20_20'], note: 'Light weekend care' },
        sun: { day: 'sun', isRestDay: true, drills: [], note: 'Rest & outdoor gaze' },
      },
    }),
  },
  {
    id: 'dynamic_agility',
    name: 'Dynamic Agility & Reflex',
    tagline: 'High-tempo saccades, clock sweeps, falling stars & mirror speed',
    build: (isPro) => ({
      planName: 'Dynamic Agility & Reflex',
      speedPreset: isPro ? 'pro_turbo' : 'brisk',
      updatedAt: new Date().toISOString(),
      days: {
        mon: { day: 'mon', isRestDay: false, drills: ['teleportation', 'clock_sweep', 'reflex_catcher'], note: 'Morning speed warmup' },
        tue: { day: 'tue', isRestDay: false, drills: ['zigzag', 'mirror_match', 'mot_skills'], note: 'Tracking & symmetry' },
        wed: { day: 'wed', isRestDay: false, drills: [isPro ? 'stroop_reflex' : 'flash_memory', 'peripheral', 'squeeze_blink'], note: 'Reaction & blink recovery' },
        thu: { day: 'thu', isRestDay: false, drills: ['clock_sweep', 'reflex_catcher', 'depth_3d'], note: 'Full-field agility' },
        fri: { day: 'fri', isRestDay: false, drills: [isPro ? 'quantum_sequence' : 'tile', 'infinity_track', 'teleportation'], note: 'Friday reflex sprint' },
        sat: { day: 'sat', isRestDay: false, drills: ['mot_skills', 'squeeze_blink'], note: 'Active recovery' },
        sun: { day: 'sun', isRestDay: true, drills: [], note: 'Rest day' },
      },
    }),
  },
  {
    id: 'balanced_wellness',
    name: 'Balanced 7-Day Vision Plan',
    tagline: 'Well-rounded mix of dynamic tracking, memory & blink comfort',
    build: () => ({
      planName: 'Balanced 7-Day Vision Plan',
      speedPreset: 'standard',
      updatedAt: new Date().toISOString(),
      days: {
        mon: { day: 'mon', isRestDay: false, drills: ['teleportation', 'infinity_track', 'squeeze_blink'], note: 'Start strong' },
        tue: { day: 'tue', isRestDay: false, drills: ['peripheral', 'tile', 'focus_20_20_20'], note: 'Field & scan' },
        wed: { day: 'wed', isRestDay: false, drills: ['clock_sweep', 'focus_pulse', 'squeeze_blink'], note: 'Midweek balance' },
        thu: { day: 'thu', isRestDay: false, drills: ['zigzag', 'flash_memory', 'focus_20_20_20'], note: 'Pursuit & recall' },
        fri: { day: 'fri', isRestDay: false, drills: ['reflex_catcher', 'mirror_match', 'squeeze_blink'], note: 'Reflex & symmetry' },
        sat: { day: 'sat', isRestDay: false, drills: ['depth_3d', 'mot_skills'], note: 'Weekend flow' },
        sun: { day: 'sun', isRestDay: true, drills: [], note: 'Relaxation day' },
      },
    }),
  },
  {
    id: 'color_focus',
    name: 'Color Contrast & Hue Focus',
    tagline: 'Combines chromatic dot plates, hue contrast & smooth tracking',
    build: (isPro) => ({
      planName: 'Color Contrast & Hue Focus',
      speedPreset: 'standard',
      updatedAt: new Date().toISOString(),
      days: {
        mon: { day: 'mon', isRestDay: false, drills: ['ishihara_plate', 'hue_odd_one', 'squeeze_blink'], note: 'Red-green & hue intro' },
        tue: { day: 'tue', isRestDay: false, drills: [isPro ? 'spectrum_sort' : 'focus_pulse', 'infinity_track'], note: 'Gradient & flow' },
        wed: { day: 'wed', isRestDay: false, drills: ['hue_odd_one', 'clock_sweep', 'focus_20_20_20'], note: 'Contrast & sweep' },
        thu: { day: 'thu', isRestDay: false, drills: [isPro ? 'tritan_pulse' : 'ishihara_plate', 'peripheral'], note: 'Tritan & peripheral' },
        fri: { day: 'fri', isRestDay: false, drills: [isPro ? 'camo_shapes' : 'mirror_match', 'squeeze_blink'], note: 'Figure-ground contrast' },
        sat: { day: 'sat', isRestDay: false, drills: ['ishihara_plate', 'focus_20_20_20'], note: 'Light chromatic check' },
        sun: { day: 'sun', isRestDay: true, drills: [], note: 'Rest day' },
      },
    }),
  },
];

export function createDefaultWeeklyPlan(isPro = false): WeeklyPlan {
  return WEEKLY_PLAN_TEMPLATES[2].build(isPro);
}

export function sanitizeWeeklyPlan(raw: unknown, isPro: boolean): WeeklyPlan {
  const fallback = createDefaultWeeklyPlan(isPro);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<WeeklyPlan>;

  const days = {} as Record<DayOfWeek, DayPlan>;
  for (const d of DAYS_OF_WEEK) {
    const incoming = obj.days?.[d.key];
    const drillsRaw = Array.isArray(incoming?.drills) ? incoming.drills : fallback.days[d.key].drills;
    const validDrills = drillsRaw
      .filter((m): m is PlayableMode => {
        if (typeof m !== 'string' || !(m in GAME_SPEC_MAP)) return false;
        const spec = GAME_SPEC_MAP[m as PlayableMode];
        return !spec.isProOnly || isPro;
      })
      .slice(0, 6);

    days[d.key] = {
      day: d.key,
      isRestDay: Boolean(incoming?.isRestDay),
      drills: validDrills,
      note: String(incoming?.note ?? fallback.days[d.key].note).slice(0, 80),
    };
  }

  return {
    planName: String(obj.planName ?? fallback.planName).trim().slice(0, 60) || fallback.planName,
    speedPreset: String(obj.speedPreset ?? fallback.speedPreset),
    days,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}
