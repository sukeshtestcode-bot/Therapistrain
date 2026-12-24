'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TherapiStrainLogo } from '@/components/therapistrain-logo';
import { normalizeOtpCode, normalizePhoneE164 } from '@/lib/phone';

interface LoginClientProps {
  supabaseConfigured: boolean;
  initialError: string | null;
  nextPath: string | null;
  initialMode?: 'signin' | 'signup';
}

export default function LoginClient({
  supabaseConfigured,
  initialError,
  nextPath,
  initialMode = 'signin',
}: LoginClientProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [acceptedWellness, setAcceptedWellness] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(
    initialError === 'unauthorized'
      ? 'Super-Admin access required. Sign in with an authorized account.'
      : null
  );
  const [isError, setIsError] = useState(initialError === 'unauthorized');

  function switchMode(next: 'signin' | 'signup') {
    setAuthMode(next);
    setStep('phone');
    setOtp('');
    setMessage(null);
    setIsError(false);
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedPhone = normalizePhoneE164(phone);
    if (!/^\+[1-9]\d{6,14}$/.test(normalizedPhone)) {
      setLoading(false);
      setIsError(true);
      setMessage('Enter a valid phone number (e.g. +1XXXXXXXXXX).');
      return;
    }
    setPhone(normalizedPhone);

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/send-otp', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: normalizedPhone }),
        });
        const data = (await res.json()) as { error?: string; message?: string };
        setLoading(false);
        if (!res.ok) {
          setIsError(true);
          setMessage(data.error ?? 'Unable to continue.');
          return;
        }
        setStep('otp');
        setOtp('');
        setMessage(
          data.message ?? 'Enter your 6-digit verification code to continue.'
        );
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        phone: normalizedPhone,
        options:
          authMode === 'signup'
            ? {
                shouldCreateUser: true,
                data: { display_name: displayName.trim() || undefined },
              }
            : undefined,
      });

      setLoading(false);
      if (error) {
        setIsError(true);
        setMessage(error.message);
        return;
      }
      setStep('otp');
      setOtp('');
      setMessage('Verification code sent. Enter the 6-digit SMS code below.');
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage(
        'Unable to reach the authentication server. Please refresh and try again.'
      );
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedPhone = normalizePhoneE164(phone);
    const cleanOtp = normalizeOtpCode(otp);

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/verify-otp', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: normalizedPhone, token: cleanOtp }),
        });
        const data = (await res.json()) as {
          error?: string;
          role?: string;
        };
        if (!res.ok) {
          setLoading(false);
          setIsError(true);
          setMessage(data.error ?? 'Verification failed.');
          return;
        }

        const isSafeNext =
          Boolean(nextPath) &&
          nextPath!.startsWith('/') &&
          !nextPath!.startsWith('//') &&
          !nextPath!.startsWith('/login') &&
          !(nextPath!.startsWith('/admin') && data.role !== 'super_admin');
        const target = isSafeNext
          ? nextPath!
          : data.role === 'super_admin'
            ? '/admin/users'
            : '/';
        setMessage('Signed in! Opening TherapiStrain...');
        window.location.replace(target);
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        phone: normalizedPhone,
        token: cleanOtp,
        type: 'sms',
      });

      if (error) {
        setLoading(false);
        setIsError(true);
        setMessage(error.message);
        return;
      }

      const safeNext =
        nextPath &&
        nextPath.startsWith('/') &&
        !nextPath.startsWith('//') &&
        !nextPath.startsWith('/login')
          ? nextPath
          : '/';
      setMessage('Signed in! Opening TherapiStrain...');
      window.location.replace(safeNext);
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to verify code right now. Please refresh and try again.');
    }
  }

  async function handleLocalSignUp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedPhone = normalizePhoneE164(phone);
    const cleanPin = normalizeOtpCode(otp);

    if (!displayName.trim() || displayName.trim().length < 2) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter your name (at least 2 characters).');
      return;
    }

    if (!/^\+[1-9]\d{6,14}$/.test(normalizedPhone)) {
      setLoading(false);
      setIsError(true);
      setMessage('Enter a valid phone number (e.g. +1XXXXXXXXXX).');
      return;
    }

    if (cleanPin.length !== 6) {
      setLoading(false);
      setIsError(true);
      setMessage('Choose a 6-digit numeric login code.');
      return;
    }

    if (!acceptedWellness) {
      setLoading(false);
      setIsError(true);
      setMessage('Please acknowledge the general wellness notice to continue.');
      return;
    }

    try {
      const res = await fetch('/api/dev-auth/signup', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          phone: normalizedPhone,
          pin: cleanPin,
        }),
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setLoading(false);
        setIsError(true);
        setMessage(data.error ?? 'Could not create account.');
        return;
      }

      const target =
        nextPath &&
        nextPath.startsWith('/') &&
        !nextPath.startsWith('//') &&
        !nextPath.startsWith('/login') &&
        !nextPath.startsWith('/admin')
          ? nextPath
          : '/';
      setMessage('Account created! Opening TherapiStrain...');
      window.location.replace(target);
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to reach the server. Please refresh and try again.');
    }
  }

  return (
    <div className="aurora-bg min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="animate-fade-up w-full max-w-md space-y-4">
        <div className="rounded-3xl glass-panel p-7 space-y-6">
          <div className="space-y-4">
            <TherapiStrainLogo size="lg" animateEye />

            {/* Sign In / Create Account Segmented Switch */}
            <div
              role="tablist"
              aria-label="Account access mode"
              className="grid grid-cols-2 gap-1 rounded-full border border-white/[0.08] bg-slate-950/75 p-1 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`rounded-full py-2 font-semibold transition-all ${
                  authMode === 'signin'
                    ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-sky-500/20 text-white border border-teal-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`rounded-full py-2 font-semibold transition-all ${
                  authMode === 'signup'
                    ? 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-sky-500/20 text-white border border-teal-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Create Account
              </button>
            </div>

            <div>
              <h1 className="text-lg font-bold text-white">
                {authMode === 'signin'
                  ? 'Welcome Back'
                  : 'Create Your Free Account'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {authMode === 'signin'
                  ? 'Enter your registered phone number to sign in.'
                  : 'Unlock all 12 regular dynamic games, Color Blindness drills, Calm Screen Recovery, Weekly Plans, and streak tracking.'}
              </p>
            </div>
          </div>

          {/* =============================================================== */}
          {/* SIGN IN FLOW                                                    */}
          {/* =============================================================== */}
          {authMode === 'signin' && (
            <>
              {step === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1XXXXXXXXXX"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Sending...' : 'Continue'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      6-Digit Verification Code for{' '}
                      <span className="font-mono text-slate-200">{phone}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      value={otp}
                      onChange={(e) => setOtp(normalizeOtpCode(e.target.value))}
                      placeholder="6-digit code"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white font-mono tracking-widest placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setMessage(null);
                    }}
                    className="w-full text-xs text-slate-400 hover:text-slate-200 transition"
                  >
                    Use a different phone number
                  </button>
                </form>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* CREATE ACCOUNT (SIGN UP) FLOW                                   */}
          {/* =============================================================== */}
          {authMode === 'signup' && (
            <>
              {!supabaseConfigured ? (
                <form onSubmit={handleLocalSignUp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1XXXXXXXXXX"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Create a 6-Digit Login Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={otp}
                      onChange={(e) => setOtp(normalizeOtpCode(e.target.value))}
                      placeholder="Choose 6 digits"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white font-mono tracking-widest placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      You&apos;ll use this 6-digit code with your phone number to sign back in.
                    </p>
                  </div>

                  <label className="flex items-start gap-2.5 text-[11px] text-slate-400 cursor-pointer leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedWellness}
                      onChange={(e) => setAcceptedWellness(e.target.checked)}
                      className="mt-0.5 accent-teal-400 h-4 w-4 shrink-0"
                    />
                    <span>
                      I understand TherapiStrain is a general wellness &amp; eye-ergonomics tool and not a medical device.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Creating Account...' : 'Create Free Account'}
                  </button>
                </form>
              ) : step === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1XXXXXXXXXX"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Sending SMS...' : 'Send Sign-Up Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      6-Digit SMS Code for{' '}
                      <span className="font-mono text-slate-200">{phone}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      value={otp}
                      onChange={(e) => setOtp(normalizeOtpCode(e.target.value))}
                      placeholder="6-digit code"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white font-mono tracking-widest placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Creating Account...' : 'Verify & Create Account'}
                  </button>
                </form>
              )}
            </>
          )}

          {message && (
            <p
              className={`rounded-xl border p-3 text-xs ${
                isError
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                  : 'border-teal-500/35 bg-teal-950/40 text-teal-200'
              }`}
            >
              {message}
            </p>
          )}

          <div className="border-t border-white/[0.08] pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-teal-300 transition">
              &larr; Back to TherapiStrain
            </Link>
            {authMode === 'signin' ? (
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-teal-300 hover:text-emerald-300 font-medium transition"
              >
                New here? Create an account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-teal-300 hover:text-emerald-300 font-medium transition"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
