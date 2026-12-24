import ConsumerShell from '@/components/consumer-shell';
import DailyRoutineRunner from '@/components/daily-routine-runner';
import { getCurrentSession } from '@/lib/data';

export default async function DailyWorkoutPage() {
  const session = await getCurrentSession();

  return (
    <ConsumerShell activeNav="home">
      <DailyRoutineRunner
        isPro={Boolean(session?.isPro)}
        initialSpeedPreset={session?.profile.preferred_speed_preset ?? 'standard'}
      />
    </ConsumerShell>
  );
}
