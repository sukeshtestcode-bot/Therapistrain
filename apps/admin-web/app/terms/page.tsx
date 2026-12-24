import Link from 'next/link';
import ConsumerShell from '@/components/consumer-shell';

export const metadata = {
  title: 'Terms & Wellness Notice — TherapiStrain',
  description:
    'TherapiStrain general wellness disclaimer, subscription terms, and acceptable use.',
};

export default function TermsPage() {
  return (
    <ConsumerShell activeNav="settings">
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-up">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-semibold">
            Terms &amp; General Wellness Notice
          </p>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Terms of Use &amp; Wellness Disclaimer
          </h1>
          <p className="text-xs text-slate-400">
            Last updated: December 24, 2026
          </p>
        </div>

        <div className="rounded-3xl glass-panel p-7 sm:p-9 space-y-6 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              1. General Wellness Companion — Not a Medical Device
            </h2>
            <p>
              TherapiStrain is a consumer general-wellness and eye-ergonomics
              application built to support dynamic visual tracking, reaction
              speed, visual comfort, eye fatigue relief, and healthy blink
              habits. TherapiStrain is{' '}
              <strong className="text-white">not a medical device</strong> and
              is not intended to diagnose, treat, cure, mitigate, or prevent any
              eye disease, refractive error, or visual condition, nor to replace
              glasses, contact lenses, or licensed optometric care.
            </p>
            <p>
              Stop any session immediately and consult a licensed eye care
              professional if you experience eye pain, persistent discomfort,
              dizziness, double vision, or sudden visual changes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              2. Subscriptions &amp; Pro Unlocks
            </h2>
            <p>
              TherapiStrain Pro is available via Apple In-App Purchases
              (Quarterly, Yearly, and Lifetime) on iOS. Subscriptions renew
              automatically unless canceled at least 24 hours before the end of
              the current billing period in your Apple ID Account Settings.
              Existing iOS subscribers can restore access anytime using{' '}
              <strong className="text-white">Restore Purchases</strong> inside
              the iOS app.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              3. Privacy &amp; Account Deletion
            </h2>
            <p>
              Your use of TherapiStrain is also governed by our{' '}
              <Link
                href="/privacy"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                Privacy Policy
              </Link>
              . You may delete your account at any time in{' '}
              <Link
                href="/settings#delete-account"
                className="text-teal-300 underline hover:text-emerald-300"
              >
                Settings &rarr; Delete Account
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </ConsumerShell>
  );
}
