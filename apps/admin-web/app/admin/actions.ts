'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import {
  DEV_FAVORITES_COOKIE,
  DEV_PROGRESS_COOKIE,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import {
  deleteArticleData,
  grantProCompData,
  requireSuperAdminContext,
  revokeEntitlementData,
  saveArticleData,
  updateUserAccessData,
} from '@/lib/data';
import type { AppRole, ArticleCategory, PlanTier } from '@/lib/database.types';

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } else {
    const cookieStore = await cookies();
    cookieStore.delete(DEV_SESSION_COOKIE);
    cookieStore.delete(DEV_PROGRESS_COOKIE);
    cookieStore.delete(DEV_FAVORITES_COOKIE);
  }
  redirect('/login');
}

// 1. Update RBAC Role & Ban Status
export async function updateUserAccess(formData: FormData): Promise<void> {
  const { adminId } = await requireSuperAdminContext();

  const targetUserId = String(formData.get('user_id') ?? '');
  const role = String(formData.get('role') ?? 'free_user') as AppRole;
  const isBanned = formData.get('is_banned') === 'on';

  try {
    await updateUserAccessData(adminId, targetUserId, role, isBanned);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Update failed';
    redirect(`/admin/users?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/admin/users');
  revalidatePath('/admin/audit');
  redirect('/admin/users?status=Role+and+access+updated');
}

// 2. Grant Manual Pro Comp Entitlement
export async function grantProComp(formData: FormData): Promise<void> {
  const { adminId } = await requireSuperAdminContext();

  const targetUserId = String(formData.get('user_id') ?? '');
  const planTier = String(formData.get('plan_tier') ?? 'pro_yearly') as PlanTier;
  const durationDaysRaw = String(formData.get('duration_days') ?? '').trim();
  const notes = String(formData.get('notes') ?? '').trim();

  try {
    await grantProCompData(adminId, targetUserId, planTier, durationDaysRaw, notes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to grant comp';
    redirect(`/admin/users?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/admin/users');
  revalidatePath('/admin/audit');
  revalidatePath('/articles');
  redirect('/admin/users?status=Pro+comp+granted');
}

// 3. Revoke Active Entitlement
export async function revokeEntitlement(formData: FormData): Promise<void> {
  const { adminId } = await requireSuperAdminContext();

  const entitlementId = String(formData.get('entitlement_id') ?? '');
  const targetUserId = String(formData.get('user_id') ?? '');

  try {
    await revokeEntitlementData(adminId, entitlementId, targetUserId);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to revoke entitlement';
    redirect(`/admin/users?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/admin/users');
  revalidatePath('/admin/audit');
  revalidatePath('/articles');
  redirect('/admin/users?status=Entitlement+revoked');
}

// 4. Create or Update "Details of Vision" CMS Article
export async function saveVisionArticle(formData: FormData): Promise<void> {
  const { adminId } = await requireSuperAdminContext();

  const id = String(formData.get('id') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const slug = String(formData.get('slug') ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const category = String(formData.get('category') ?? 'ergonomics') as ArticleCategory;
  const summary = String(formData.get('summary') ?? '').trim();
  const bodyMarkdown = String(formData.get('body_markdown') ?? '').trim();
  const sortOrder = Number(formData.get('sort_order') ?? 0);
  const isProOnly = formData.get('is_pro_only') === 'on';
  const isPublished = formData.get('is_published') === 'on';

  try {
    await saveArticleData(adminId, {
      id,
      title,
      slug,
      category,
      summary,
      body_markdown: bodyMarkdown,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
      is_pro_only: isProOnly,
      is_published: isPublished,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save article';
    redirect(`/admin/cms?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/admin/cms');
  revalidatePath('/admin/audit');
  revalidatePath('/articles');
  redirect(
    `/admin/cms?status=${encodeURIComponent(id ? 'Article updated' : 'Article created')}`
  );
}

// 5. Delete CMS Article
export async function deleteVisionArticle(formData: FormData): Promise<void> {
  const { adminId } = await requireSuperAdminContext();
  const id = String(formData.get('id') ?? '');
  const slug = String(formData.get('slug') ?? '');

  try {
    await deleteArticleData(adminId, id, slug);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete article';
    redirect(`/admin/cms?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/admin/cms');
  revalidatePath('/admin/audit');
  revalidatePath('/articles');
  redirect('/admin/cms?status=Article+deleted');
}
