// Synchronized with supabase/migrations/20261224000000_init_vision_workout.sql

export type AppRole =
  | 'free_user'
  | 'pro_user'
  | 'clinician'
  | 'support_agent'
  | 'super_admin';

export const APP_ROLES: readonly AppRole[] = [
  'free_user',
  'pro_user',
  'clinician',
  'support_agent',
  'super_admin',
] as const;

export type EntitlementSource =
  | 'revenuecat_ios'
  | 'revenuecat_android'
  | 'stripe_web'
  | 'admin_comp';

export type PlanTier =
  | 'free'
  | 'pro_quarterly'
  | 'pro_yearly'
  | 'pro_lifetime';

export type EntitlementStatus =
  | 'active'
  | 'trialing'
  | 'grace_period'
  | 'expired'
  | 'revoked';

export type GameMode =
  | 'teleportation'
  | 'peripheral'
  | 'zigzag'
  | 'tile'
  | 'depth_3d'
  | 'flash_memory'
  | 'mot_skills'
  | 'squeeze_blink'
  | 'focus_20_20_20';

export type ArticleCategory =
  | 'anatomy'
  | 'ergonomics'
  | 'blink_science'
  | 'training_guide'
  | 'research';

export const ARTICLE_CATEGORIES: readonly ArticleCategory[] = [
  'anatomy',
  'ergonomics',
  'blink_science',
  'training_guide',
  'research',
] as const;

export type TicketCategory = 'bug' | 'billing' | 'feature' | 'account' | 'other';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface Profile {
  id: string;
  phone_number: string | null;
  email?: string | null;
  display_name: string | null;
  role: AppRole;
  is_banned: boolean;
  wellness_disclaimer_accepted_at: string | null;
  daily_goal_minutes: number;
  preferred_speed_preset: string;
  current_streak_days: number;
  longest_streak_days: number;
  last_training_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserEntitlement {
  id: string;
  user_id: string;
  source: EntitlementSource;
  plan_tier: PlanTier;
  status: EntitlementStatus;
  external_customer_id: string | null;
  external_subscription_id: string | null;
  is_trial: boolean;
  expires_at: string | null;
  granted_by_admin_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileWithEntitlements extends Profile {
  user_entitlements: UserEntitlement[];
}

export interface TrainingSession {
  id: string;
  user_id: string;
  mode: GameMode;
  duration_seconds: number;
  speed_setting: number;
  score: number;
  accuracy_pct: number | null;
  avg_reaction_ms: number | null;
  dichoptic_mode_used: boolean;
  max_prism_diopter: number | null;
  arkit_enabled: boolean;
  avg_viewing_distance_cm: number | null;
  blink_count_total: number | null;
  blink_completeness_pct: number | null;
  completed_at: string;
}

export interface DailyComfortLog {
  id: string;
  user_id: string;
  log_date: string;
  eye_strain_score: number;
  dryness_score: number;
  screen_hours_estimate: number | null;
  notes: string | null;
  created_at: string;
}

export interface ArticleCitation {
  title: string;
  authors: string;
  journal: string;
  year: number;
  url?: string;
}

export interface VisionArticle {
  id: string;
  slug: string;
  title: string;
  category: ArticleCategory;
  summary: string;
  body_markdown: string;
  citations: ArticleCitation[];
  is_pro_only: boolean;
  is_published: boolean;
  sort_order: number;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string | null;
  category: TicketCategory;
  message: string;
  app_version: string | null;
  device_model: string | null;
  status: TicketStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  target_user_id: string | null;
  action: string;
  payload: Record<string, unknown>;
  created_at: string;
}
