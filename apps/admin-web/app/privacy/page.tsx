import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';

export const metadata = {
  title: 'Privacy Policy — TherapiStrain',
  description:
    'TherapiStrain privacy practices, zero-camera-upload commitment, and in-app account deletion.',
};

export default function PrivacyPolicyPage() {
  return (
    <ConsumerShell activeNav="settings">
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-up">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Privacy &amp; Data Protection
          </p>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            TherapiStrain Privacy Policy
          </h1>
          <p className="text-xs text-slate-400">
            Last updated: December 24, 2026
          </p>
        </div>

        <div className="rounded-3xl glass-panel p-7 sm:p-9 space-y-6 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              1. Zero Camera Video or Biometric Imagery Uploaded
            </h2>
            <p>
              When you enable optional on-device ARKit viewing-distance or blink
              coaching on iOS, all TrueDepth / face-mesh processing runs{' '}
              <strong className="text-white">100% locally on your device</strong>
              . TherapiStrain never records, saves, caches, or transmits camera
              frames, photos, video buffers, or facial geometry to any server or
              third party. Only anonymized numeric session summary metrics (such
              as blink count, average viewing distance in centimeters, duration,
              and accuracy) are stored to track your personal streaks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Account Information:</strong>{' '}
                Your phone number (used solely for sign-in authentication) and
                optional display name.
              </li>
              <li>
                <strong className="text-white">Wellness Activity Metrics:</strong>{' '}
                Training session durations, scores, reaction times, favorite
                drills, weekly plans, and voluntary daily eye-comfort logs.
              </li>
              <li>
                <strong className="text-white">Subscription Status:</strong>{' '}
                Apple App Store (StoreKit 2 via RevenueCat) or web entitlement
                tier (`pro_quarterly`, `pro_yearly`, `pro_lifetime`). We never
                see or store your credit card number or Apple ID password.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              3. How We Use Your Data
            </h2>
            <p>
              We use your data strictly to provide and sync your TherapiStrain
              workouts, daily progress ring, streaks, favorites, and Pro access
              across sessions. We never sell your personal data, and we do not
              display third-party behavioral advertising.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              4. Permanent Account Deletion
            </h2>
            <p>
              You can permanently delete your account and all associated
              training history at any time directly inside the app under{' '}
              <Link
                href="/settings#delete-account"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                Settings &rarr; Delete Account
              </Link>
              . Deletion permanently removes your profile, session logs,
              comfort logs, favorites, and weekly plans from our database.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">5. Contact</h2>
            <p>
              Questions about privacy or data requests? Visit our{' '}
              <Link
                href="/support"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                Support page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </ConsumerShell>
  );
}
