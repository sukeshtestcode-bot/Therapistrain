'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentSession, upsertComfortLogData } from '@/lib/data';

export async function saveComfortLogAction(formData: FormData): Promise<void> {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login?next=/comfort');
  }

  const logDate =
    String(formData.get('log_date') ?? '').trim() ||
    new Date().toISOString().slice(0, 10);
  const eyeStrain = Number(formData.get('eye_strain_score') ?? 5);
  const dryness = Number(formData.get('dryness_score') ?? 5);
  const screenHoursRaw = String(formData.get('screen_hours_estimate') ?? '').trim();
  const screenHours = screenHoursRaw ? Number(screenHoursRaw) : null;
  const notes = String(formData.get('notes') ?? '').trim() || null;

  try {
    await upsertComfortLogData(session.userId, {
      log_date: logDate,
      eye_strain_score: eyeStrain,
      dryness_score: dryness,
      screen_hours_estimate:
        screenHours !== null && Number.isFinite(screenHours) ? screenHours : null,
      notes,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to save comfort log';
    redirect(`/comfort?error=${encodeURIComponent(msg)}`);
  }

  revalidatePath('/comfort');
  redirect('/comfort?status=Daily+comfort+log+saved');
}
