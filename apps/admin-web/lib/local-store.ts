import fs from 'node:fs';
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
}

const DB_PATH = path.join(process.cwd(), '.local-dev-db.json');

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
    vision_articles: [
      {
        id: '40000000-0000-4000-8000-000000000001',
        slug: 'how-20-20-20-relaxes-focus',
        title: 'How the 20-20-20 Rule Relaxes Your Focusing Muscle',
        category: 'ergonomics',
        summary:
          'Why shifting gaze 20 feet away resets ciliary muscle lock during heavy screen days.',
        body_markdown:
          'Holding near focus for hours keeps the internal ciliary muscle continuously contracted. Looking at an object at least 20 feet away for 20 seconds allows that muscle to fully relax before visual fatigue builds up.\n\n**Practical Tip:** Pair every 20-20-20 gaze break with three slow, complete blinks to refresh your tear film and keep your eyes comfortable through long work sessions.',
        citations: [],
        is_pro_only: false,
        is_published: true,
        sort_order: 1,
        author_id: DEMO_ADMIN_ID,
        created_at: daysAgoIso(25),
        updated_at: daysAgoIso(25),
      },
      {
        id: '40000000-0000-4000-8000-000000000002',
        slug: 'complete-vs-partial-blinking',
        title: 'Complete vs. Partial Blinking: Protecting Your Tear Film',
        category: 'blink_science',
        summary:
          'Screen concentration cuts blink rates in half and triggers incomplete blinks.',
        body_markdown:
          'When your upper eyelid stops short of touching your lower lid, the meibomian glands fail to release protective tear oils. Performing slow, gentle squeeze-blinks restores full tear coverage across the cornea.\n\nTry the **Squeeze-Blink Coach** drill for 60 seconds after intense reading or video calls to reset healthy blink habits.',
        citations: [],
        is_pro_only: false,
        is_published: true,
        sort_order: 2,
        author_id: DEMO_ADMIN_ID,
        created_at: daysAgoIso(24),
        updated_at: daysAgoIso(24),
      },
      {
        id: '40000000-0000-4000-8000-000000000003',
        slug: 'understanding-binocular-eye-teaming',
        title: 'Binocular Eye Teaming & Dynamic Visual Tracking',
        category: 'research',
        summary:
          'How smooth pursuit, saccades, and convergence work together during reading and sports.',
        body_markdown:
          'Clear, comfortable vision requires both eyes to aim at the exact same point in space while smoothly adjusting focus. Structured visual tracking drills train coordination, reaction speed, and endurance.\n\nCombining **Teleportation Saccades**, **Zig-Zag Smooth Pursuit**, and **Multiple Object Tracking** creates a balanced 3-minute dynamic vision routine.',
        citations: [],
        is_pro_only: true,
        is_published: true,
        sort_order: 3,
        author_id: DEMO_ADMIN_ID,
        created_at: daysAgoIso(23),
        updated_at: daysAgoIso(23),
      },
    ],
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

export function readLocalDb(): LocalDbSchema {
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createSeedDb();
    writeLocalDb(seeded);
    return seeded;
  }

  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as LocalDbSchema;
  } catch {
    const seeded = createSeedDb();
    writeLocalDb(seeded);
    return seeded;
  }
}

export function writeLocalDb(db: LocalDbSchema): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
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
