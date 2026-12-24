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
  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'contact' | 'otp'>('contact');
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
    setStep('contact');
    setOtp('');
    setMessage(null);
    setIsError(false);
  }

  function switchChannel(next: 'email' | 'phone') {
    setChannel(next);
    setStep('contact');
    setOtp('');
    setMessage(null);
    setIsError(false);
  }

  function resolveRedirectTarget(role?: string): string {
    const isSafeNext =
      Boolean(nextPath) &&
      nextPath!.startsWith('/') &&
      !nextPath!.startsWith('//') &&
      !nextPath!.startsWith('/login') &&
      !(nextPath!.startsWith('/admin') && role !== 'super_admin');
    if (isSafeNext) return nextPath!;
    return role === 'super_admin' ? '/admin/users' : '/';
  }

  // -------------------------------------------------------------------------
  // EMAIL OTP FLOW (Sign In & Create Account)
  // -------------------------------------------------------------------------
  async function handleSendEmailOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter a valid email address (e.g. you@example.com).');
      return;
    }

    if (authMode === 'signup') {
      if (!displayName.trim() || displayName.trim().length < 2) {
        setLoading(false);
        setIsError(true);
        setMessage('Please enter your name (at least 2 characters).');
        return;
      }
      if (!acceptedWellness) {
        setLoading(false);
        setIsError(true);
        setMessage('Please acknowledge the general wellness notice to continue.');
        return;
      }
    }

    setEmail(normalizedEmail);

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/send-email-otp', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalizedEmail,
            displayName: authMode === 'signup' ? displayName.trim() : undefined,
          }),
        });
        const data = (await res.json()) as { error?: string; message?: string };
        setLoading(false);
        if (!res.ok) {
          setIsError(true);
          setMessage(data.error ?? 'Unable to send email verification code.');
          return;
        }
        setStep('otp');
        setOtp('');
        setMessage(
          data.message ??
            `We sent a 6-digit verification code to ${normalizedEmail}.`
        );
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
          data:
            authMode === 'signup' && displayName.trim()
              ? { display_name: displayName.trim() }
              : undefined,
        },
      });

      setLoading(false);
      if (error) {
        setIsError(true);
        setMessage(error.message);
        return;
      }
      setStep('otp');
      setOtp('');
      setMessage(
        `Verification code sent to ${normalizedEmail}. Enter the 6-digit code from your email below.`
      );
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage(
        'Unable to reach the authentication server. Please refresh and try again.'
      );
    }
  }

  async function handleVerifyEmailOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedEmail = email.trim().toLowerCase();
    const cleanOtp = normalizeOtpCode(otp);

    if (cleanOtp.length !== 6) {
      setLoading(false);
      setIsError(true);
      setMessage('Enter the 6-digit verification code from your email.');
      return;
    }

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/verify-email-otp', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalizedEmail,
            token: cleanOtp,
            displayName: authMode === 'signup' ? displayName.trim() : undefined,
          }),
        });
        const data = (await res.json()) as { error?: string; role?: string };
        if (!res.ok) {
          setLoading(false);
          setIsError(true);
          setMessage(data.error ?? 'Verification failed.');
          return;
        }

        const target = resolveRedirectTarget(data.role);
        setMessage('Signed in! Opening TherapiStrain...');
        window.location.replace(target);
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: cleanOtp,
        type: 'email',
      });

      if (error) {
        setLoading(false);
        setIsError(true);
        setMessage(error.message);
        return;
      }

      setMessage('Signed in! Opening TherapiStrain...');
      window.location.replace(resolveRedirectTarget());
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to verify code right now. Please refresh and try again.');
    }
  }

  // -------------------------------------------------------------------------
  // PHONE OTP FLOW (Sign In & Create Account)
  // -------------------------------------------------------------------------
  async function handleSendPhoneOtp(e: FormEvent) {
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

  async function handleVerifyPhoneOtp(e: FormEvent) {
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

        const target = resolveRedirectTarget(data.role);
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

      setMessage('Signed in! Opening TherapiStrain...');
      window.location.replace(resolveRedirectTarget());
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to verify code right now. Please refresh and try again.');
    }
  }

  async function handleLocalPhoneSignUp(e: FormEvent) {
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

      const target = resolveRedirectTarget('free_user');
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
        <div className="rounded-3xl glass-panel p-7 space-y-5">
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

            {/* Email OTP / Phone Number Method Switch */}
            <div
              role="tablist"
              aria-label="Verification method"
              className="grid grid-cols-2 gap-2 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={channel === 'email'}
                onClick={() => switchChannel('email')}
                className={`rounded-xl border py-2 px-3 font-medium transition-all ${
                  channel === 'email'
                    ? 'border-teal-400/50 bg-teal-500/15 text-teal-100'
                    : 'border-white/[0.08] bg-slate-950/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                Email OTP
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={channel === 'phone'}
                onClick={() => switchChannel('phone')}
                className={`rounded-xl border py-2 px-3 font-medium transition-all ${
                  channel === 'phone'
                    ? 'border-teal-400/50 bg-teal-500/15 text-teal-100'
                    : 'border-white/[0.08] bg-slate-950/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                Phone Number
              </button>
            </div>

            <div>
              <h1 className="text-lg font-bold text-white">
                {authMode === 'signin'
                  ? 'Welcome Back'
                  : 'Create Your Free Account'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {channel === 'email'
                  ? authMode === 'signin'
                    ? 'Enter your email address to receive a 6-digit sign-in code.'
                    : 'Enter your name and email to receive a 6-digit verification code and unlock all free drills.'
                  : authMode === 'signin'
                    ? 'Enter your registered phone number to sign in.'
                    : 'Unlock all 12 regular dynamic games, Color Blindness drills, Calm Screen Recovery, Favorites, Weekly Plans, and streak tracking.'}
              </p>
            </div>
          </div>

          {/* =============================================================== */}
          {/* EMAIL OTP FLOW (Both Sign In & Create Account)                  */}
          {/* =============================================================== */}
          {channel === 'email' && (
            <>
              {step === 'contact' ? (
                <form onSubmit={handleSendEmailOtp} className="space-y-4">
                  {authMode === 'signup' && (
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
                  )}

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                    />
                  </div>

                  {authMode === 'signup' && (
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
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Sending Email Code...' : 'Send Email OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      6-Digit Email Code sent to{' '}
                      <span className="font-mono text-slate-200">{email}</span>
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
                    {loading
                      ? 'Verifying...'
                      : authMode === 'signup'
                        ? 'Verify & Create Account'
                        : 'Verify & Sign In'}
                  </button>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('contact');
                        setOtp('');
                        setMessage(null);
                      }}
                      className="hover:text-slate-200 transition"
                    >
                      Use a different email
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={(e) => void handleSendEmailOtp(e)}
                      className="text-teal-300 hover:text-emerald-300 transition disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* PHONE SIGN IN FLOW                                              */}
          {/* =============================================================== */}
          {channel === 'phone' && authMode === 'signin' && (
            <>
              {step === 'contact' ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-4">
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
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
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
                      setStep('contact');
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
          {/* PHONE CREATE ACCOUNT (SIGN UP) FLOW                             */}
          {/* =============================================================== */}
          {channel === 'phone' && authMode === 'signup' && (
            <>
              {!supabaseConfigured ? (
                <form onSubmit={handleLocalPhoneSignUp} className="space-y-4">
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
              ) : step === 'contact' ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-4">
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
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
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
