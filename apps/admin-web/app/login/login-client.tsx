'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { TherapiStrainLogo } from '@/components/therapistrain-logo';

interface LoginClientProps {
  supabaseConfigured: boolean;
  initialError: string | null;
  nextPath: string | null;
}

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', phone: '+15550109999', badge: 'super_admin' },
  { label: 'Free User', phone: '+15550101001', badge: 'free_user' },
  { label: 'Pro User', phone: '+15550102002', badge: 'pro_user' },
] as const;

export default function LoginClient({
  supabaseConfigured,
  initialError,
  nextPath,
}: LoginClientProps) {
  const router = useRouter();
  const [phone, setPhone] = useState(supabaseConfigured ? '' : '+15550109999');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(
    initialError === 'unauthorized'
      ? 'Super-Admin access required. Sign in with a promoted super_admin account.'
      : null
  );
  const [isError, setIsError] = useState(initialError === 'unauthorized');

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    if (!supabaseConfigured) {
      const res = await fetch('/api/dev-auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      setLoading(false);
      if (!res.ok) {
        setIsError(true);
        setMessage(data.error ?? 'Failed to send code.');
        return;
      }
      setStep('otp');
      setOtp('123456');
      setMessage(data.message ?? 'Local Dev OTP ready. Enter 123456.');
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMessage(error.message);
      return;
    }
    setStep('otp');
    setMessage('Verification code sent. Enter the 6-digit OTP below.');
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    if (!supabaseConfigured) {
      const res = await fetch('/api/dev-auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), token: otp.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        role?: string;
      };
      setLoading(false);
      if (!res.ok) {
        setIsError(true);
        setMessage(data.error ?? 'Verification failed.');
        return;
      }

      const target =
        nextPath && nextPath.startsWith('/')
          ? nextPath
          : data.role === 'super_admin'
            ? '/admin/users'
            : '/';
      router.push(target);
      router.refresh();
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      phone: phone.trim(),
      token: otp.trim(),
      type: 'sms',
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMessage(error.message);
      return;
    }

    router.push(nextPath && nextPath.startsWith('/') ? nextPath : '/admin/users');
    router.refresh();
  }

  return (
    <div className="aurora-bg min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="animate-fade-up w-full max-w-md space-y-4">
        <div className="rounded-3xl glass-panel p-7 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <TherapiStrainLogo size="lg" animateEye />
              <h1 className="text-lg font-bold mt-3">Phone OTP Sign In</h1>
              <p className="text-xs text-slate-400 mt-1">
                Sign in with your phone number for visual training streaks or Super-Admin console access.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
                supabaseConfigured
                  ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-300'
                  : 'border-amber-700/60 bg-amber-950/60 text-amber-300'
              }`}
            >
              {supabaseConfigured ? 'Supabase' : 'Local Dev Mode'}
            </span>
          </div>

          {!supabaseConfigured && step === 'phone' && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick-Fill Test Accounts (OTP: 123456)
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.phone}
                    type="button"
                    onClick={() => setPhone(acc.phone)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      phone === acc.phone
                        ? 'border-emerald-500 bg-emerald-950/50 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="font-medium">{acc.label}</span>
                    <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                      {acc.phone}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Phone Number (E.164 format)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+15550109999"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Sending OTP...' : 'Send OTP Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  6-Digit Verification Code for <span className="font-mono text-slate-200">{phone}</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white font-mono tracking-widest focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtp('');
                }}
                className="w-full text-xs text-slate-400 hover:text-slate-200"
              >
                Change phone number
              </button>
            </form>
          )}

          {message && (
            <p
              className={`rounded-lg border p-3 text-xs ${
                isError
                  ? 'border-red-800 bg-red-950/50 text-red-300'
                  : 'border-emerald-800/60 bg-emerald-950/40 text-emerald-200'
              }`}
            >
              {message}
            </p>
          )}

          <div className="border-t border-slate-800 pt-4 flex items-center justify-between text-xs text-slate-400">
            <Link href="/" className="hover:text-emerald-400 transition">
              &larr; Back to TherapiStrain
            </Link>
            {!supabaseConfigured && (
              <span>Add `.env.local` for Supabase</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
