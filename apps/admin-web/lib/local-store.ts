import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AdminAuditLog,
  DailyComfortLog,
  Profile,
  SupportTicket,
  TrainingSession,
  UserEntitlement,
  VisionArticle,
} from './database.types';
import { buildStarterVisionArticles } from './vision-research-seed';
import type { WeeklyPlan } from './weekly-plan';

export interface LocalDbSchema {
  profiles: Profile[];
  user_entitlements: UserEntitlement[];
  training_sessions: TrainingSession[];
  daily_comfort_logs: DailyComfortLog[];
  vision_articles: VisionArticle[];
  support_tickets: SupportTicket[];
  admin_audit_logs: AdminAuditLog[];
  weekly_plans?: Record<string, WeeklyPlan>;
  local_pins?: Record<string, string>;
  local_passwords?: Record<string, string>;
  user_favorites?: Record<string, string[]>;
}

const DB_FILENAME = '.local-dev-db.json';
const PROJECT_DB_PATH = path.join(process.cwd(), DB_FILENAME);
const TMP_DB_PATH = path.join(os.tmpdir(), 'therapistrain', DB_FILENAME);

/**
 * Serverless hosts (Vercel, AWS Lambda, Netlify) mount the deployment bundle
 * read-only, so the JSON store must live in the writable temp directory there.
 * NOTE: /tmp is ephemeral and per-instance. Configure Supabase for durable
 * production data.
 */
function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.LAMBDA_TASK_ROOT
  );
}

let activeDbPath: string =
  process.env.LOCAL_DB_PATH?.trim() ||
  (isServerlessRuntime() ? TMP_DB_PATH : PROJECT_DB_PATH);

// Last-resort in-memory copy if no writable location exists.
let memoryDb: LocalDbSchema | null = null;
let memoryOnly = false;

function isReadOnlyFsError(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException | undefined)?.code;
  return code === 'EROFS' || code === 'EACCES' || code === 'EPERM' || code === 'ENOENT';
}

function tryWriteFile(filePath: string, contents: string): boolean {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents, 'utf-8');
    return true;
  } catch (err) {
    if (isReadOnlyFsError(err)) return false;
    throw err;
  }
}

export const DEMO_ADMIN_ID = '00000000-0000-4000-8000-000000000001';
export const DEMO_FREE_USER_ID = '00000000-0000-4000-8000-000000000002';
export const DEMO_PRO_USER_ID = '00000000-0000-4000-8000-000000000003';
export const DEMO_CLINICIAN_ID = '00000000-0000-4000-8000-000000000004';

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function daysAgoDate(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

function createSeedDb(): LocalDbSchema {
  const now = new Date().toISOString();
  const yesterday = daysAgoDate(1);
  const twoDaysAgo = daysAgoDate(2);

  return {
    profiles: [
      {
        id: DEMO_ADMIN_ID,
        phone_number: '+15550109999',
        display_name: 'Alex Morgan (Host Admin)',
        role: 'super_admin',
        is_banned: false,
        wellness_disclaimer_accepted_at: null,
        daily_goal_minutes: 3,
        preferred_speed_preset: 'standard',
        current_streak_days: 4,
        longest_streak_days: 9,
        last_training_date: yesterday,
        created_at: daysAgoIso(30),
        updated_at: now,
      },
      {
        id: DEMO_FREE_USER_ID,
        phone_number: '+15550101001',
        display_name: 'Jordan Lee',
        role: 'free_user',
        is_banned: false,
        wellness_disclaimer_accepted_at: daysAgoIso(5),
        daily_goal_minutes: 3,
        preferred_speed_preset: 'standard',
        current_streak_days: 2,
        longest_streak_days: 5,
        last_training_date: yesterday,
        created_at: daysAgoIso(14),
        updated_at: now,
      },
      {
        id: DEMO_PRO_USER_ID,
        phone_number: '+15550102002',
        display_name: 'Priya Patel',
        role: 'pro_user',
        is_banned: false,
        wellness_disclaimer_accepted_at: daysAgoIso(12),
        daily_goal_minutes: 5,
        preferred_speed_preset: 'brisk',
        current_streak_days: 11,
        longest_streak_days: 14,
        last_training_date: yesterday,
        created_at: daysAgoIso(20),
        updated_at: now,
      },
      {
        id: DEMO_CLINICIAN_ID,
        phone_number: '+15550103003',
        display_name: 'Dr. Sam Chen',
        role: 'clinician',
        is_banned: false,
        wellness_disclaimer_accepted_at: daysAgoIso(22),
        daily_goal_minutes: 5,
        preferred_speed_preset: 'standard',
        current_streak_days: 6,
        longest_streak_days: 6,
        last_training_date: twoDaysAgo,
        created_at: daysAgoIso(25),
        updated_at: now,
      },
    ],
    user_entitlements: [
      {
        id: '10000000-0000-4000-8000-000000000001',
        user_id: DEMO_PRO_USER_ID,
        source: 'revenuecat_ios',
        plan_tier: 'pro_yearly',
        status: 'active',
        external_customer_id: 'rc_cust_priya',
        external_subscription_id: 'rc_sub_yearly_001',
        is_trial: false,
        expires_at: new Date(Date.now() + 290 * 86_400_000).toISOString(),
        granted_by_admin_id: null,
        notes: 'Annual App Store Pro subscription',
        created_at: daysAgoIso(20),
        updated_at: now,
      },
      {
        id: '10000000-0000-4000-8000-000000000002',
        user_id: DEMO_CLINICIAN_ID,
        source: 'admin_comp',
        plan_tier: 'pro_lifetime',
        status: 'active',
        external_customer_id: null,
        external_subscription_id: 'comp_seed_clinician_001',
        is_trial: false,
        expires_at: null,
        granted_by_admin_id: DEMO_ADMIN_ID,
        notes: 'Advisory optometry ergonomics reviewer',
        created_at: daysAgoIso(18),
        updated_at: now,
      },
    ],
    training_sessions: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        user_id: DEMO_ADMIN_ID,
        mode: 'teleportation',
        duration_seconds: 60,
        speed_setting: 1.0,
        score: 28,
        accuracy_pct: 94.5,
        avg_reaction_ms: 412,
        dichoptic_mode_used: false,
        max_prism_diopter: null,
        arkit_enabled: false,
        avg_viewing_distance_cm: null,
        blink_count_total: null,
        blink_completeness_pct: null,
        completed_at: daysAgoIso(1),
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        user_id: DEMO_ADMIN_ID,
        mode: 'squeeze_blink',
        duration_seconds: 60,
        speed_setting: 1.0,
        score: 12,
        accuracy_pct: 100,
        avg_reaction_ms: null,
        dichoptic_mode_used: false,
        max_prism_diopter: null,
        arkit_enabled: false,
        avg_viewing_distance_cm: null,
        blink_count_total: 12,
        blink_completeness_pct: 96,
        completed_at: daysAgoIso(1),
      },
      {
        id: '20000000-0000-4000-8000-000000000003',
        user_id: DEMO_FREE_USER_ID,
        mode: 'peripheral',
        duration_seconds: 45,
        speed_setting: 1.0,
        score: 19,
        accuracy_pct: 88.2,
        avg_reaction_ms: 495,
        dichoptic_mode_used: false,
        max_prism_diopter: null,
        arkit_enabled: false,
        avg_viewing_distance_cm: null,
        blink_count_total: null,
        blink_completeness_pct: null,
        completed_at: daysAgoIso(1),
      },
    ],
    daily_comfort_logs: [
      {
        id: '30000000-0000-4000-8000-000000000001',
        user_id: DEMO_ADMIN_ID,
        log_date: twoDaysAgo,
        eye_strain_score: 6,
        dryness_score: 5,
        screen_hours_estimate: 9.5,
        notes: 'Long afternoon coding sprint before starting 20-20-20 breaks.',
        created_at: daysAgoIso(2),
      },
      {
        id: '30000000-0000-4000-8000-000000000002',
        user_id: DEMO_ADMIN_ID,
        log_date: yesterday,
        eye_strain_score: 3,
        dryness_score: 3,
        screen_hours_estimate: 8.0,
        notes: 'Noticeably fresher eyes after a 3-minute midday workout.',
        created_at: daysAgoIso(1),
      },
    ],
    vision_articles: buildStarterVisionArticles(DEMO_ADMIN_ID, daysAgoIso),
    support_tickets: [],
    admin_audit_logs: [
      {
        id: '50000000-0000-4000-8000-000000000001',
        admin_id: DEMO_ADMIN_ID,
        target_user_id: DEMO_CLINICIAN_ID,
        action: 'grant_pro_comp',
        payload: {
          plan_tier: 'pro_lifetime',
          expires_at: null,
          notes: 'Advisory optometry ergonomics reviewer',
          compSubId: 'comp_seed_clinician_001',
        },
        created_at: daysAgoIso(18),
      },
    ],
  };
}

function mergeStarterArticlesIfMissing(db: LocalDbSchema): boolean {
  const starterArticles = buildStarterVisionArticles(DEMO_ADMIN_ID, daysAgoIso);
  let changed = false;

  for (const starter of starterArticles) {
    const existing = db.vision_articles.find((a) => a.slug === starter.slug);
    if (!existing) {
      db.vision_articles.push(starter);
      changed = true;
    } else if (
      (!existing.citations || existing.citations.length === 0) &&
      starter.citations.length > 0
    ) {
      existing.citations = starter.citations;
      existing.body_markdown = starter.body_markdown;
      changed = true;
    }
  }

  return changed;
}

export function readLocalDb(): LocalDbSchema {
  if (memoryOnly && memoryDb) {
    return structuredClone(memoryDb);
  }

  if (!fs.existsSync(activeDbPath)) {
    // On a fresh serverless instance, start from the bundled snapshot if present.
    let initial: LocalDbSchema | null = null;
    if (activeDbPath !== PROJECT_DB_PATH && fs.existsSync(PROJECT_DB_PATH)) {
      try {
        initial = JSON.parse(fs.readFileSync(PROJECT_DB_PATH, 'utf-8')) as LocalDbSchema;
        mergeStarterArticlesIfMissing(initial);
      } catch {
        initial = null;
      }
    }
    const seeded = initial ?? createSeedDb();
    writeLocalDb(seeded);
    return seeded;
  }

  try {
    const raw = fs.readFileSync(activeDbPath, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDbSchema;
    if (mergeStarterArticlesIfMissing(parsed)) {
      writeLocalDb(parsed);
    }
    return parsed;
  } catch {
    const seeded = createSeedDb();
    writeLocalDb(seeded);
    return seeded;
  }
}

export function writeLocalDb(db: LocalDbSchema): void {
  const contents = JSON.stringify(db, null, 2);
  memoryDb = structuredClone(db);
  if (memoryOnly) return;

  if (tryWriteFile(activeDbPath, contents)) return;

  // Read-only filesystem: fall back to the OS temp directory.
  if (activeDbPath !== TMP_DB_PATH && tryWriteFile(TMP_DB_PATH, contents)) {
    activeDbPath = TMP_DB_PATH;
    return;
  }

  // No writable location at all: keep data in memory for this instance.
  memoryOnly = true;
}

export function hasActiveProLocal(db: LocalDbSchema, userId: string): boolean {
  const profile = db.profiles.find((p) => p.id === userId);
  if (profile && (profile.role === 'super_admin' || profile.role === 'pro_user')) {
    return true;
  }
  const now = Date.now();
  return db.user_entitlements.some(
    (e) =>
      e.user_id === userId &&
      e.plan_tier !== 'free' &&
      ['active', 'trialing', 'grace_period'].includes(e.status) &&
      (!e.expires_at || new Date(e.expires_at).getTime() > now)
  );
}

export function applyStreakUpdateLocal(db: LocalDbSchema, userId: string, completedAtIso: string): void {
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) return;

  const sessionDate = completedAtIso.slice(0, 10);
  const lastDate = profile.last_training_date;

  if (!lastDate || sessionDate > lastDate) {
    const prevDate = new Date(new Date(sessionDate + 'T00:00:00Z').getTime() - 86_400_000)
      .toISOString()
      .slice(0, 10);

    if (lastDate === prevDate) {
      profile.current_streak_days += 1;
    } else {
      profile.current_streak_days = 1;
    }

    profile.longest_streak_days = Math.max(
      profile.longest_streak_days,
      profile.current_streak_days
    );
    profile.last_training_date = sessionDate;
    profile.updated_at = new Date().toISOString();
  }
}
