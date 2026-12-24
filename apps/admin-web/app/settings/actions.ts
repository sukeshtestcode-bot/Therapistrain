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
  deleteOwnAccountData,
  getCurrentSession,
  updateOwnProfileData,
} from '@/lib/data';

export async function updateSettingsAction(formData: FormData): Promise<void> {
  const session = await getCurrentSession();
  if (!session) redirect('/login?next=/settings');

  const displayName = String(formData.get('display_name') ?? '').trim();
  const dailyGoalMinutes = Number(formData.get('daily_goal_minutes') ?? 3);
  const preferredSpeedPreset = String(
    formData.get('preferred_speed_preset') ?? 'standard'
  );

  try {
    await updateOwnProfileData(session.userId, {
      display_name: displayName,
      daily_goal_minutes: dailyGoalMinutes,
      preferred_speed_preset: preferredSpeedPreset,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save settings';
    redirect(`/settings?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/settings');
  revalidatePath('/');
  redirect('/settings?status=Preferences+saved');
}

export async function consumerSignOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } else {
    const cookieStore = await cookies();
    cookieStore.delete(DEV_SESSION_COOKIE);
    cookieStore.delete(DEV_PROGRESS_COOKIE);
    cookieStore.delete(DEV_FAVORITES_COOKIE);
  }
  redirect('/');
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const session = await getCurrentSession();
  if (!session) redirect('/login?next=/settings');

  const confirmed = formData.get('confirm_delete') === 'on';
  if (!confirmed) {
    redirect('/settings?error=Please+check+the+confirmation+box+to+delete+your+account');
  }

  if (session.isSuperAdmin) {
    redirect(
      '/settings?error=Super-Admin+accounts+cannot+self-delete+from+consumer+settings'
    );
  }

  try {
    await deleteOwnAccountData(session.userId);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Account deletion failed';
    redirect(`/settings?error=${encodeURIComponent(msg)}`);
  }

  redirect('/login');
}
