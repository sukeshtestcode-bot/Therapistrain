import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  DEV_FAVORITES_COOKIE,
  DEV_PROGRESS_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import {
  fromCompactLocalSession,
  getConfiguredOwnerPhone,
  normalizeEmail,
  ownerProfileIdForPhone,
  profileIdForEmail,
  toCompactLocalSession,
  verifyDevFavorites,
  verifyDevProgress,
  verifyDevSession,
  type LocalProgressSnapshot,
} from '@/lib/dev-session';
import { normalizePhoneE164 } from '@/lib/phone';
import type { LocalDbSchema } from '@/lib/local-store';
import {
  applyStreakUpdateLocal,
  hasActiveProLocal,
  readLocalDb,
  writeLocalDb,
} from '@/lib/local-store';
import type {
  AdminAuditLog,
  AppRole,
  ArticleCategory,
  DailyComfortLog,
  GameMode,
  PlanTier,
  Profile,
  ProfileWithEntitlements,
  TrainingSession,
  UserEntitlement,
  VisionArticle,
} from '@/lib/database.types';

export interface CurrentSession {
  mode: 'supabase' | 'local';
  userId: string;
  profile: Profile;
  entitlements: UserEntitlement[];
  isPro: boolean;
  isSuperAdmin: boolean;
}

export async function getCurrentSession(): Promise<CurrentSession | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const raw = cookieStore.get(DEV_SESSION_COOKIE)?.value;
    const decoded = verifyDevSession(raw);
    if (!decoded) return null;

    const db = readLocalDb();
    const decodedPhone = normalizePhoneE164(decoded.phone);
    const decodedEmail = decoded.email ? normalizeEmail(decoded.email) : '';
    let profile =
      db.profiles.find((p) => p.id === decoded.userId) ??
      (decodedPhone
        ? db.profiles.find((p) => p.phone_number === decodedPhone)
        : undefined) ??
      (decodedEmail
        ? db.profiles.find((p) => p.email && normalizeEmail(p.email) === decodedEmail)
        : undefined);

    // Serverless instances use ephemeral /tmp storage, so a newly signed-in
    // profile may not exist yet on a fresh instance. Because the session cookie
    // is HMAC-SHA256 signed with our server-only secret, we can safely rebuild
    // the profile on this instance.
    if (!profile) {
      const ownerPhone = getConfiguredOwnerPhone();
      if (
        ownerPhone &&
        decoded.role === 'super_admin' &&
        decodedPhone === ownerPhone
      ) {
        profile = ensureOwnerProfile(db, ownerPhone, decoded.userId);
        writeLocalDb(db);
      } else if (decoded.role !== 'super_admin') {
        const safeRole: AppRole =
          decoded.role === 'pro_user' || decoded.role === 'clinician'
            ? decoded.role
            : 'free_user';
        const now = new Date().toISOString();
        profile = {
          id: decoded.userId,
          phone_number: decodedPhone || null,
          email: decodedEmail || null,
          display_name: decoded.displayName?.trim() || null,
          role: safeRole,
          is_banned: decoded.isBanned,
          wellness_disclaimer_accepted_at: now,
          daily_goal_minutes: 3,
          preferred_speed_preset: 'standard',
          current_streak_days: 0,
          longest_streak_days: 0,
          last_training_date: null,
          created_at: now,
          updated_at: now,
        };
        db.profiles.unshift(profile);
        writeLocalDb(db);
      }
    }
    if (!profile) return null;

    const entitlements = db.user_entitlements.filter(
      (e) => e.user_id === profile.id
    );
    const isPro = hasActiveProLocal(db, profile.id);

    // Overlay signed progress cookie so streaks stay consistent across
    // ephemeral serverless instances.
    let hydratedProfile = profile;
    const progress = verifyDevProgress(
      cookieStore.get(DEV_PROGRESS_COOKIE)?.value
    );
    if (progress && progress.u === profile.id) {
      const useCookieStreak =
        !profile.last_training_date ||
        (progress.ld !== null && progress.ld >= profile.last_training_date);
      hydratedProfile = {
        ...profile,
        current_streak_days: useCookieStreak
          ? Math.max(profile.current_streak_days, progress.cs)
          : profile.current_streak_days,
        longest_streak_days: Math.max(profile.longest_streak_days, progress.ls),
        last_training_date:
          useCookieStreak && progress.ld
            ? progress.ld
            : profile.last_training_date,
      };
    }

    return {
      mode: 'local',
      userId: hydratedProfile.id,
      profile: hydratedProfile,
      entitlements,
      isPro,
      isSuperAdmin:
        hydratedProfile.role === 'super_admin' && !hydratedProfile.is_banned,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) return null;

  const { data: entitlements } = await supabase
    .from('user_entitlements')
    .select('*')
    .eq('user_id', user.id);

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawProfile = profile as Profile;
  const typedProfile: Profile = {
    ...rawProfile,
    email: user.email ?? rawProfile.email ?? null,
    display_name:
      rawProfile.display_name ||
      (typeof meta.display_name === 'string' && meta.display_name.trim()
        ? meta.display_name.trim()
        : null),
    phone_number:
      rawProfile.phone_number ||
      (typeof meta.phone_number === 'string' && meta.phone_number.trim()
        ? meta.phone_number.trim()
        : null),
  };
  const typedEntitlements = (entitlements ?? []) as UserEntitlement[];
  const now = Date.now();
  const hasActiveEntitlement = typedEntitlements.some(
    (e) =>
      e.plan_tier !== 'free' &&
      ['active', 'trialing', 'grace_period'].includes(e.status) &&
      (!e.expires_at || new Date(e.expires_at).getTime() > now)
  );
  const isPro =
    hasActiveEntitlement ||
    typedProfile.role === 'super_admin' ||
    typedProfile.role === 'pro_user';

  return {
    mode: 'supabase',
    userId: user.id,
    profile: typedProfile,
    entitlements: typedEntitlements,
    isPro,
    isSuperAdmin: typedProfile.role === 'super_admin' && !typedProfile.is_banned,
  };
}

export async function requireSuperAdminPage(): Promise<CurrentSession> {
  const session = await getCurrentSession();
  if (!session) redirect('/login?next=%2Fadmin%2Fusers');
  if (!session.isSuperAdmin) redirect('/login?error=unauthorized');
  return session;
}

export async function requireSuperAdminContext(): Promise<{
  mode: 'supabase' | 'local';
  adminId: string;
}> {
  const session = await getCurrentSession();
  if (!session) throw new Error('Unauthenticated');
  if (!session.isSuperAdmin) {
    throw new Error('Forbidden: super_admin role required');
  }
  return { mode: session.mode, adminId: session.userId };
}

export async function listUsersWithEntitlements(
  searchQuery = ''
): Promise<{ users: ProfileWithEntitlements[]; error: string | null }> {
  const safeQuery = searchQuery.trim().replace(/[,()]/g, '');

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const lower = safeQuery.toLowerCase();
    const filtered = db.profiles
      .filter((p) => {
        if (!lower) return true;
        return (
          (p.phone_number ?? '').toLowerCase().includes(lower) ||
          (p.display_name ?? '').toLowerCase().includes(lower)
        );
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 50)
      .map((p) => ({
        ...p,
        user_entitlements: db.user_entitlements.filter((e) => e.user_id === p.id),
      }));
    return { users: filtered, error: null };
  }

  const supabase = await createClient();
  let query = supabase
    .from('profiles')
    .select(
      '*, user_entitlements(id, user_id, source, plan_tier, status, external_customer_id, external_subscription_id, is_trial, expires_at, granted_by_admin_id, notes, created_at, updated_at)'
    )
    .order('created_at', { ascending: false })
    .limit(50);

  if (safeQuery) {
    query = query.or(
      `phone_number.ilike.%${safeQuery}%,display_name.ilike.%${safeQuery}%`
    );
  }

  const { data, error } = await query;
  return {
    users: (data ?? []) as ProfileWithEntitlements[],
    error: error?.message ?? null,
  };
}

export async function getAdminOverviewStats(): Promise<{
  totalUsers: number;
  activeProCount: number;
  totalSessions: number;
  publishedArticles: number;
}> {
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const activeProCount = db.profiles.filter((p) =>
      hasActiveProLocal(db, p.id)
    ).length;
    return {
      totalUsers: db.profiles.length,
      activeProCount,
      totalSessions: db.training_sessions.length,
      publishedArticles: db.vision_articles.filter((a) => a.is_published).length,
    };
  }

  const supabase = await createClient();
  const [usersRes, entRes, sessRes, artRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase
      .from('user_entitlements')
      .select('id', { count: 'exact', head: true })
      .in('status', ['active', 'trialing', 'grace_period'])
      .neq('plan_tier', 'free'),
    supabase.from('training_sessions').select('id', { count: 'exact', head: true }),
    supabase
      .from('vision_articles')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
  ]);

  return {
    totalUsers: usersRes.count ?? 0,
    activeProCount: entRes.count ?? 0,
    totalSessions: sessRes.count ?? 0,
    publishedArticles: artRes.count ?? 0,
  };
}

export async function updateUserAccessData(
  adminId: string,
  targetUserId: string,
  role: AppRole,
  isBanned: boolean
): Promise<void> {
  if (!targetUserId) throw new Error('Missing user_id');
  if (targetUserId === adminId && (role !== 'super_admin' || isBanned)) {
    throw new Error('Cannot demote or ban your own super_admin account');
  }

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const target = db.profiles.find((p) => p.id === targetUserId);
    if (!target) throw new Error('User not found');

    target.role = role;
    target.is_banned = isBanned;
    target.updated_at = new Date().toISOString();

    db.admin_audit_logs.unshift({
      id: crypto.randomUUID(),
      admin_id: adminId,
      target_user_id: targetUserId,
      action: 'update_user_access',
      payload: { role, is_banned: isBanned },
      created_at: new Date().toISOString(),
    });
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ role, is_banned: isBanned })
    .eq('id', targetUserId);

  if (error) throw new Error(error.message);

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    target_user_id: targetUserId,
    action: 'update_user_access',
    payload: { role, is_banned: isBanned },
  });
}

export async function grantProCompData(
  adminId: string,
  targetUserId: string,
  planTier: PlanTier,
  durationDaysRaw: string,
  notes: string
): Promise<void> {
  if (!targetUserId) throw new Error('Missing user_id');

  let expiresAt: string | null = null;
  if (planTier !== 'pro_lifetime' && durationDaysRaw) {
    const days = Number(durationDaysRaw);
    if (Number.isFinite(days) && days > 0) {
      expiresAt = new Date(Date.now() + days * 86_400_000).toISOString();
    }
  }

  const compSubId = `comp_${crypto.randomUUID()}`;
  const cleanNotes =
    notes || 'Complimentary Pro access granted by host admin';

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const now = new Date().toISOString();
    db.user_entitlements.push({
      id: crypto.randomUUID(),
      user_id: targetUserId,
      source: 'admin_comp',
      plan_tier: planTier,
      status: 'active',
      external_customer_id: null,
      external_subscription_id: compSubId,
      is_trial: false,
      expires_at: expiresAt,
      granted_by_admin_id: adminId,
      notes: cleanNotes,
      created_at: now,
      updated_at: now,
    });
    db.admin_audit_logs.unshift({
      id: crypto.randomUUID(),
      admin_id: adminId,
      target_user_id: targetUserId,
      action: 'grant_pro_comp',
      payload: { plan_tier: planTier, expires_at: expiresAt, notes: cleanNotes, compSubId },
      created_at: now,
    });
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase.from('user_entitlements').insert({
    user_id: targetUserId,
    source: 'admin_comp',
    plan_tier: planTier,
    status: 'active',
    external_subscription_id: compSubId,
    is_trial: false,
    expires_at: expiresAt,
    granted_by_admin_id: adminId,
    notes: cleanNotes,
  });

  if (error) throw new Error(error.message);

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    target_user_id: targetUserId,
    action: 'grant_pro_comp',
    payload: { plan_tier: planTier, expires_at: expiresAt, notes: cleanNotes, compSubId },
  });
}

export async function revokeEntitlementData(
  adminId: string,
  entitlementId: string,
  targetUserId: string
): Promise<void> {
  if (!entitlementId) throw new Error('Missing entitlement_id');

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const ent = db.user_entitlements.find((e) => e.id === entitlementId);
    if (!ent) throw new Error('Entitlement not found');

    ent.status = 'revoked';
    ent.updated_at = new Date().toISOString();

    db.admin_audit_logs.unshift({
      id: crypto.randomUUID(),
      admin_id: adminId,
      target_user_id: targetUserId || ent.user_id,
      action: 'revoke_entitlement',
      payload: { entitlement_id: entitlementId },
      created_at: new Date().toISOString(),
    });
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('user_entitlements')
    .update({ status: 'revoked' })
    .eq('id', entitlementId);

  if (error) throw new Error(error.message);

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    target_user_id: targetUserId || null,
    action: 'revoke_entitlement',
    payload: { entitlement_id: entitlementId },
  });
}

export async function listAllArticlesAdmin(): Promise<VisionArticle[]> {
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    return [...db.vision_articles].sort((a, b) => a.sort_order - b.sort_order);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('vision_articles')
    .select('*')
    .order('sort_order', { ascending: true });
  return (data ?? []) as VisionArticle[];
}

export interface ConsumerArticle extends VisionArticle {
  locked: boolean;
}

export async function listPublishedArticlesForConsumer(
  isPro: boolean
): Promise<ConsumerArticle[]> {
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    return db.vision_articles
      .filter((a) => a.is_published)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((a) => {
        const locked = a.is_pro_only && !isPro;
        return {
          ...a,
          body_markdown: locked ? '' : a.body_markdown,
          locked,
        };
      });
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('vision_articles')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  return ((data ?? []) as VisionArticle[]).map((a) => ({
    ...a,
    locked: a.is_pro_only && !isPro,
  }));
}

export async function saveArticleData(
  adminId: string,
  input: {
    id: string;
    title: string;
    slug: string;
    category: ArticleCategory;
    summary: string;
    body_markdown: string;
    sort_order: number;
    is_pro_only: boolean;
    is_published: boolean;
  }
): Promise<void> {
  if (!input.title || !input.slug || !input.summary || !input.body_markdown) {
    throw new Error('Title, slug, summary, and body are required');
  }

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const now = new Date().toISOString();

    const duplicateSlug = db.vision_articles.find(
      (a) => a.slug === input.slug && a.id !== input.id
    );
    if (duplicateSlug) {
      throw new Error(`Slug "/${input.slug}" is already in use`);
    }

    if (input.id) {
      const existing = db.vision_articles.find((a) => a.id === input.id);
      if (!existing) throw new Error('Article not found');
      existing.title = input.title;
      existing.slug = input.slug;
      existing.category = input.category;
      existing.summary = input.summary;
      existing.body_markdown = input.body_markdown;
      existing.sort_order = input.sort_order;
      existing.is_pro_only = input.is_pro_only;
      existing.is_published = input.is_published;
      existing.author_id = adminId;
      existing.updated_at = now;
    } else {
      db.vision_articles.push({
        id: crypto.randomUUID(),
        slug: input.slug,
        title: input.title,
        category: input.category,
        summary: input.summary,
        body_markdown: input.body_markdown,
        citations: [],
        is_pro_only: input.is_pro_only,
        is_published: input.is_published,
        sort_order: input.sort_order,
        author_id: adminId,
        created_at: now,
        updated_at: now,
      });
    }

    db.admin_audit_logs.unshift({
      id: crypto.randomUUID(),
      admin_id: adminId,
      target_user_id: null,
      action: input.id ? 'update_vision_article' : 'create_vision_article',
      payload: {
        id: input.id || 'new',
        slug: input.slug,
        is_pro_only: input.is_pro_only,
        is_published: input.is_published,
      },
      created_at: now,
    });
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const record = {
    title: input.title,
    slug: input.slug,
    category: input.category,
    summary: input.summary,
    body_markdown: input.body_markdown,
    sort_order: input.sort_order,
    is_pro_only: input.is_pro_only,
    is_published: input.is_published,
    author_id: adminId,
  };

  if (input.id) {
    const { error } = await supabase
      .from('vision_articles')
      .update(record)
      .eq('id', input.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('vision_articles').insert(record);
    if (error) throw new Error(error.message);
  }

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    action: input.id ? 'update_vision_article' : 'create_vision_article',
    payload: {
      id: input.id || 'new',
      slug: input.slug,
      is_pro_only: input.is_pro_only,
      is_published: input.is_published,
    },
  });
}

export async function deleteArticleData(
  adminId: string,
  id: string,
  slug: string
): Promise<void> {
  if (!id) throw new Error('Missing article id');

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    db.vision_articles = db.vision_articles.filter((a) => a.id !== id);
    db.admin_audit_logs.unshift({
      id: crypto.randomUUID(),
      admin_id: adminId,
      target_user_id: null,
      action: 'delete_vision_article',
      payload: { id, slug },
      created_at: new Date().toISOString(),
    });
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase.from('vision_articles').delete().eq('id', id);
  if (error) throw new Error(error.message);

  await supabase.from('admin_audit_logs').insert({
    admin_id: adminId,
    action: 'delete_vision_article',
    payload: { id, slug },
  });
}

export async function listAuditLogs(limit = 50): Promise<
  Array<
    AdminAuditLog & {
      admin_phone: string | null;
      target_phone: string | null;
    }
  >
> {
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const byId = new Map(db.profiles.map((p) => [p.id, p.phone_number]));
    return db.admin_audit_logs.slice(0, limit).map((log) => ({
      ...log,
      admin_phone: byId.get(log.admin_id) ?? log.admin_id.slice(0, 8),
      target_phone: log.target_user_id
        ? (byId.get(log.target_user_id) ?? log.target_user_id.slice(0, 8))
        : null,
    }));
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  const logs = (data ?? []) as AdminAuditLog[];
  return logs.map((log) => ({
    ...log,
    admin_phone: log.admin_id.slice(0, 8),
    target_phone: log.target_user_id ? log.target_user_id.slice(0, 8) : null,
  }));
}

export async function getUserFavorites(
  userId: string | null
): Promise<string[]> {
  if (!userId) return [];
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const fromCookie = verifyDevFavorites(
      cookieStore.get(DEV_FAVORITES_COOKIE)?.value
    );
    if (fromCookie && fromCookie.u === userId) {
      return fromCookie.m;
    }
    const db = readLocalDb();
    return db.user_favorites?.[userId] ?? [];
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('user_favorites')
    .select('game_mode')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  return (data ?? []).map((row: { game_mode: string }) => row.game_mode);
}

export async function getConsumerDashboardData(
  userId: string | null,
  sessionLimit = 15
): Promise<{
  recentSessions: TrainingSession[];
  todaySeconds: number;
  comfortLogs: DailyComfortLog[];
}> {
  if (!userId) {
    return { recentSessions: [], todaySeconds: 0, comfortLogs: [] };
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const dbSessions = db.training_sessions.filter((s) => s.user_id === userId);

    // Merge signed cross-instance progress cookie (deduped by session id)
    const cookieStore = await cookies();
    const progress = verifyDevProgress(
      cookieStore.get(DEV_PROGRESS_COOKIE)?.value
    );
    const byId = new Map<string, TrainingSession>();
    for (const s of dbSessions) {
      byId.set(s.id, s);
    }
    if (progress && progress.u === userId) {
      for (const compact of progress.s) {
        if (!byId.has(compact.id)) {
          byId.set(compact.id, fromCompactLocalSession(userId, compact));
        }
      }
    }

    const sessions = Array.from(byId.values()).sort((a, b) =>
      b.completed_at.localeCompare(a.completed_at)
    );
    const computedTodaySeconds = sessions
      .filter((s) => s.completed_at.slice(0, 10) === todayStr)
      .reduce((sum, s) => sum + s.duration_seconds, 0);
    const cookieTodaySeconds =
      progress && progress.u === userId && progress.dt === todayStr
        ? progress.ts
        : 0;
    const todaySeconds = Math.max(computedTodaySeconds, cookieTodaySeconds);

    const comfortLogs = db.daily_comfort_logs
      .filter((c) => c.user_id === userId)
      .sort((a, b) => b.log_date.localeCompare(a.log_date))
      .slice(0, 14);
    return {
      recentSessions: sessions.slice(0, sessionLimit),
      todaySeconds,
      comfortLogs,
    };
  }

  const supabase = await createClient();
  const [sessRes, logRes] = await Promise.all([
    supabase
      .from('training_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(Math.max(25, sessionLimit)),
    supabase
      .from('daily_comfort_logs')
      .select('*')
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .limit(14),
  ]);

  const sessions = (sessRes.data ?? []) as TrainingSession[];
  const todaySeconds = sessions
    .filter((s) => s.completed_at.slice(0, 10) === todayStr)
    .reduce((sum, s) => sum + s.duration_seconds, 0);

  return {
    recentSessions: sessions.slice(0, sessionLimit),
    todaySeconds,
    comfortLogs: (logRes.data ?? []) as DailyComfortLog[],
  };
}

export async function recordTrainingSessionData(
  userId: string,
  input: {
    mode: GameMode;
    duration_seconds: number;
    speed_setting: number;
    score: number;
    accuracy_pct: number | null;
    avg_reaction_ms: number | null;
    dichoptic_mode_used?: boolean;
    blink_count_total?: number | null;
    blink_completeness_pct?: number | null;
  }
): Promise<{
  record: TrainingSession;
  progressSnapshot: LocalProgressSnapshot | null;
}> {
  const clampedDuration = Math.min(3600, Math.max(1, Math.round(input.duration_seconds)));
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const todayStr = now.slice(0, 10);

    // Hydrate prior progress from signed cookie before applying the new
    // session so streaks & today's total accumulate across serverless instances.
    const cookieStore = await cookies();
    const prior = verifyDevProgress(
      cookieStore.get(DEV_PROGRESS_COOKIE)?.value
    );
    if (prior && prior.u === userId) {
      const profile = db.profiles.find((p) => p.id === userId);
      if (profile) {
        if (
          prior.ld &&
          (!profile.last_training_date ||
            prior.ld >= profile.last_training_date)
        ) {
          profile.current_streak_days = Math.max(
            profile.current_streak_days,
            prior.cs
          );
          profile.last_training_date = prior.ld;
        }
        profile.longest_streak_days = Math.max(
          profile.longest_streak_days,
          prior.ls
        );
      }
      const existingIds = new Set(db.training_sessions.map((s) => s.id));
      for (const compact of prior.s) {
        if (!existingIds.has(compact.id)) {
          db.training_sessions.push(fromCompactLocalSession(userId, compact));
        }
      }
    }

    const record: TrainingSession = {
      id: crypto.randomUUID(),
      user_id: userId,
      mode: input.mode,
      duration_seconds: clampedDuration,
      speed_setting: Number(input.speed_setting.toFixed(2)),
      score: Math.max(0, Math.round(input.score)),
      accuracy_pct:
        input.accuracy_pct !== null
          ? Math.min(100, Math.max(0, Number(input.accuracy_pct.toFixed(2))))
          : null,
      avg_reaction_ms:
        input.avg_reaction_ms !== null
          ? Math.max(0, Math.round(input.avg_reaction_ms))
          : null,
      dichoptic_mode_used: Boolean(input.dichoptic_mode_used),
      max_prism_diopter: null,
      arkit_enabled: false,
      avg_viewing_distance_cm: null,
      blink_count_total: input.blink_count_total ?? null,
      blink_completeness_pct: input.blink_completeness_pct ?? null,
      completed_at: now,
    };

    db.training_sessions.unshift(record);
    applyStreakUpdateLocal(db, userId, now);
    writeLocalDb(db);

    const userSessions = db.training_sessions
      .filter((s) => s.user_id === userId)
      .sort((a, b) => b.completed_at.localeCompare(a.completed_at));
    const computedTodaySeconds = userSessions
      .filter((s) => s.completed_at.slice(0, 10) === todayStr)
      .reduce((sum, s) => sum + s.duration_seconds, 0);
    const priorTodaySeconds =
      prior && prior.u === userId && prior.dt === todayStr
        ? prior.ts + clampedDuration
        : clampedDuration;
    const updatedProfile = db.profiles.find((p) => p.id === userId);

    const progressSnapshot: LocalProgressSnapshot = {
      u: userId,
      dt: todayStr,
      ts: Math.max(computedTodaySeconds, priorTodaySeconds),
      cs: updatedProfile?.current_streak_days ?? 1,
      ls: updatedProfile?.longest_streak_days ?? 1,
      ld: updatedProfile?.last_training_date ?? todayStr,
      s: userSessions.slice(0, 12).map(toCompactLocalSession),
    };

    return { record, progressSnapshot };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('training_sessions')
    .insert({
      user_id: userId,
      mode: input.mode,
      duration_seconds: clampedDuration,
      speed_setting: Number(input.speed_setting.toFixed(2)),
      score: Math.max(0, Math.round(input.score)),
      accuracy_pct: input.accuracy_pct,
      avg_reaction_ms: input.avg_reaction_ms,
      dichoptic_mode_used: Boolean(input.dichoptic_mode_used),
      arkit_enabled: false,
      blink_count_total: input.blink_count_total ?? null,
      blink_completeness_pct: input.blink_completeness_pct ?? null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return { record: data as TrainingSession, progressSnapshot: null };
}

export async function upsertComfortLogData(
  userId: string,
  input: {
    log_date: string;
    eye_strain_score: number;
    dryness_score: number;
    screen_hours_estimate: number | null;
    notes: string | null;
  }
): Promise<void> {
  const eyeStrain = Math.min(10, Math.max(1, Math.round(input.eye_strain_score)));
  const dryness = Math.min(10, Math.max(1, Math.round(input.dryness_score)));
  const screenHours =
    input.screen_hours_estimate !== null
      ? Math.min(24, Math.max(0, Number(input.screen_hours_estimate.toFixed(1))))
      : null;

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const existing = db.daily_comfort_logs.find(
      (c) => c.user_id === userId && c.log_date === input.log_date
    );
    if (existing) {
      existing.eye_strain_score = eyeStrain;
      existing.dryness_score = dryness;
      existing.screen_hours_estimate = screenHours;
      existing.notes = input.notes;
    } else {
      db.daily_comfort_logs.unshift({
        id: crypto.randomUUID(),
        user_id: userId,
        log_date: input.log_date,
        eye_strain_score: eyeStrain,
        dryness_score: dryness,
        screen_hours_estimate: screenHours,
        notes: input.notes,
        created_at: new Date().toISOString(),
      });
    }
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase.from('daily_comfort_logs').upsert(
    {
      user_id: userId,
      log_date: input.log_date,
      eye_strain_score: eyeStrain,
      dryness_score: dryness,
      screen_hours_estimate: screenHours,
      notes: input.notes,
    },
    { onConflict: 'user_id,log_date' }
  );
  if (error) throw new Error(error.message);
}

export async function acceptWellnessDisclaimerData(userId: string): Promise<void> {
  const now = new Date().toISOString();
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const profile = db.profiles.find((p) => p.id === userId);
    if (profile) {
      profile.wellness_disclaimer_accepted_at = now;
      profile.updated_at = now;
      writeLocalDb(db);
    }
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ wellness_disclaimer_accepted_at: now })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}

export async function updateOwnProfileData(
  userId: string,
  input: {
    display_name: string;
    daily_goal_minutes: number;
    preferred_speed_preset: string;
  }
): Promise<void> {
  const clampedGoal = Math.min(60, Math.max(1, Math.round(input.daily_goal_minutes)));

  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) throw new Error('Profile not found');
    profile.display_name = input.display_name || null;
    profile.daily_goal_minutes = clampedGoal;
    profile.preferred_speed_preset = input.preferred_speed_preset;
    profile.updated_at = new Date().toISOString();
    writeLocalDb(db);
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: input.display_name || null,
      daily_goal_minutes: clampedGoal,
      preferred_speed_preset: input.preferred_speed_preset,
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}

export async function deleteOwnAccountData(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const db = readLocalDb();
    db.profiles = db.profiles.filter((p) => p.id !== userId);
    db.user_entitlements = db.user_entitlements.filter((e) => e.user_id !== userId);
    db.training_sessions = db.training_sessions.filter((s) => s.user_id !== userId);
    db.daily_comfort_logs = db.daily_comfort_logs.filter((c) => c.user_id !== userId);
    writeLocalDb(db);

    const cookieStore = await cookies();
    cookieStore.delete(DEV_SESSION_COOKIE);
    cookieStore.delete(DEV_PROGRESS_COOKIE);
    cookieStore.delete(DEV_FAVORITES_COOKIE);
    return;
  }

  // In Supabase mode, submit an account deletion ticket & sign out
  // (full auth.users deletion runs via server-side Edge Function / service role)
  const supabase = await createClient();
  await supabase.from('support_tickets').insert({
    user_id: userId,
    category: 'account',
    message: 'User requested account deletion via Settings -> Delete Account.',
    app_version: 'web-mvp',
    device_model: 'web-browser',
  });
  await supabase.auth.signOut();
}

function ensureOwnerProfile(
  db: LocalDbSchema,
  phone: string,
  id: string = ownerProfileIdForPhone(phone)
): Profile {
  const existing = db.profiles.find(
    (p) => p.phone_number === phone || p.id === id
  );
  if (existing) {
    existing.role = 'super_admin';
    existing.is_banned = false;
    return existing;
  }
  const now = new Date().toISOString();
  const profile: Profile = {
    id,
    phone_number: phone,
    display_name: 'Owner (Super Admin)',
    role: 'super_admin',
    is_banned: false,
    wellness_disclaimer_accepted_at: null,
    daily_goal_minutes: 3,
    preferred_speed_preset: 'standard',
    current_streak_days: 0,
    longest_streak_days: 0,
    last_training_date: null,
    created_at: now,
    updated_at: now,
  };
  db.profiles.unshift(profile);
  return profile;
}

export async function signInLocalOwnerAccount(phone: string): Promise<Profile> {
  const db = readLocalDb();
  const normalized = phone.trim();
  let profile = db.profiles.find((p) => p.phone_number === normalized);
  if (!profile) {
    profile = ensureOwnerProfile(db, normalized);
    writeLocalDb(db);
  } else if (profile.role !== 'super_admin' || profile.is_banned) {
    profile.role = 'super_admin';
    profile.is_banned = false;
    profile.updated_at = new Date().toISOString();
    writeLocalDb(db);
  }

  return profile;
}

function hashLocalPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHashedLocalPin(pin: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function registerLocalConsumerAccount(input: {
  phone: string;
  displayName: string;
  pin: string;
}): Promise<Profile> {
  const db = readLocalDb();
  const normalized = input.phone.trim();

  if (db.profiles.some((p) => p.phone_number === normalized)) {
    throw new Error('An account with this phone number already exists. Please sign in.');
  }

  const now = new Date().toISOString();
  const profile: Profile = {
    id: crypto.randomUUID(),
    phone_number: normalized,
    display_name: input.displayName.trim() || null,
    role: 'free_user',
    is_banned: false,
    wellness_disclaimer_accepted_at: now,
    daily_goal_minutes: 3,
    preferred_speed_preset: 'standard',
    current_streak_days: 0,
    longest_streak_days: 0,
    last_training_date: null,
    created_at: now,
    updated_at: now,
  };

  db.profiles.unshift(profile);
  if (!db.local_pins) db.local_pins = {};
  db.local_pins[profile.id] = hashLocalPin(input.pin);
  writeLocalDb(db);

  return profile;
}

export async function verifyAndSignInLocalConsumer(
  phone: string,
  pin: string
): Promise<Profile | null> {
  const db = readLocalDb();
  const normalized = phone.trim();
  const profile = db.profiles.find((p) => p.phone_number === normalized);
  if (!profile) return null;

  const storedHash = db.local_pins?.[profile.id];
  if (!storedHash || !verifyHashedLocalPin(pin, storedHash)) {
    return null;
  }

  if (profile.is_banned) {
    throw new Error('This account is currently restricted.');
  }

  return profile;
}

export async function signInOrCreateLocalEmailAccount(input: {
  email: string;
  displayName?: string;
  isOwner?: boolean;
}): Promise<Profile> {
  const db = readLocalDb();
  const normalized = normalizeEmail(input.email);
  let profile = db.profiles.find(
    (p) => p.email && normalizeEmail(p.email) === normalized
  );

  if (!profile) {
    const now = new Date().toISOString();
    profile = {
      id: profileIdForEmail(normalized),
      phone_number: null,
      email: normalized,
      display_name:
        input.displayName?.trim() ||
        (input.isOwner ? 'Owner (Super Admin)' : normalized.split('@')[0]),
      role: input.isOwner ? 'super_admin' : 'free_user',
      is_banned: false,
      wellness_disclaimer_accepted_at: now,
      daily_goal_minutes: 3,
      preferred_speed_preset: 'standard',
      current_streak_days: 0,
      longest_streak_days: 0,
      last_training_date: null,
      created_at: now,
      updated_at: now,
    };
    db.profiles.unshift(profile);
    writeLocalDb(db);
  } else {
    let dirty = false;
    if (input.displayName?.trim() && !profile.display_name) {
      profile.display_name = input.displayName.trim();
      dirty = true;
    }
    if (input.isOwner && profile.role !== 'super_admin') {
      profile.role = 'super_admin';
      profile.is_banned = false;
      dirty = true;
    }
    if (dirty) {
      profile.updated_at = new Date().toISOString();
      writeLocalDb(db);
    }
  }

  if (profile.is_banned) {
    throw new Error('This account is currently restricted.');
  }

  return profile;
}
