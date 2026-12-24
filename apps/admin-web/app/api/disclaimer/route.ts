import { NextResponse } from 'next/server';
import { acceptWellnessDisclaimerData, getCurrentSession } from '@/lib/data';

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: true, guest: true });
  }

  try {
    await acceptWellnessDisclaimerData(session.userId);
    return NextResponse.json({ ok: true, guest: false });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save consent' },
      { status: 500 }
    );
  }
}
