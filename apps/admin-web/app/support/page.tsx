import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';

export const metadata = {
  title: 'Support — TherapiStrain',
  description:
    'Get help with TherapiStrain workouts, subscriptions, Restore Purchases, and account deletion.',
};

export default function SupportPage() {
  return (
    <ConsumerShell activeNav="settings">
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-up">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Help &amp; App Support
          </p>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            TherapiStrain Support
          </h1>
          <p className="text-sm text-slate-300">
            Need help with your account, Pro subscription, or visual training
            drills? Check the quick guides below or reach out to our team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl glass-panel p-6 space-y-2">
            <h2 className="text-base font-bold text-white">
              Restore iOS Pro Purchases
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Open TherapiStrain on your iPhone, tap the <strong>Pro</strong>{' '}
              tab or <strong>Settings</strong>, and select{' '}
              <strong>Restore Purchases</strong> while signed into the Apple ID
              used for your original purchase.
            </p>
          </div>

          <div className="rounded-3xl glass-panel p-6 space-y-2">
            <h2 className="text-base font-bold text-white">
              Manage or Cancel Subscription
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Apple App Store subscriptions are managed directly in iOS{' '}
              <strong>Settings &rarr; Apple ID &rarr; Subscriptions</strong>.
            </p>
          </div>

          <div className="rounded-3xl glass-panel p-6 space-y-2">
            <h2 className="text-base font-bold text-white">
              Delete Your Account &amp; Data
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sign in and open{' '}
              <Link
                href="/settings#delete-account"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                Settings &rarr; Delete Account
              </Link>{' '}
              to permanently erase your profile, workout history, favorites, and
              comfort logs.
            </p>
          </div>

          <div className="rounded-3xl glass-panel p-6 space-y-2">
            <h2 className="text-base font-bold text-white">
              Voice Coach &amp; Audio Tips
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Make sure your device is not on Silent mode if you want spoken
              &ldquo;Close your eyes&rdquo; / &ldquo;Open your eyes&rdquo;
              cues and soothing spa music during drills and Roll &amp; Blink
              breaks.
            </p>
          </div>
        </div>

        <div className="rounded-3xl glass-panel p-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
          <div>
            <p className="font-semibold text-white">Direct Support</p>
            <p className="text-slate-400 mt-0.5">
              Email us at{' '}
              <a
                href="mailto:support@therapistrain.app"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                support@therapistrain.app
              </a>{' '}
              — typical response within 24–48 hours.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/privacy"
              className="text-teal-300 hover:text-emerald-300 underline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-teal-300 hover:text-emerald-300 underline"
            >
              Terms &amp; Wellness Notice
            </Link>
          </div>
        </div>
      </div>
    </ConsumerShell>
  );
}
