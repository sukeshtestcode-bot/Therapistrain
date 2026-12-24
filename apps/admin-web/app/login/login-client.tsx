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
  const [usePhoneAccess, setUsePhoneAccess] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [optionalPhone, setOptionalPhone] = useState('');

  // Discreet fallback for existing phone-code owner login
  const [phone, setPhone] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneStep, setPhoneStep] = useState<'phone' | 'code'>('phone');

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
    setUsePhoneAccess(false);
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
  // EMAIL + PASSWORD SIGN IN
  // -------------------------------------------------------------------------
  async function handleEmailSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter your password.');
      return;
    }

    setEmail(normalizedEmail);

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/login-password', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedEmail, password }),
        });
        const data = (await res.json()) as { error?: string; role?: string };
        if (!res.ok) {
          setLoading(false);
          setIsError(true);
          setMessage(data.error ?? 'Invalid email address or password.');
          return;
        }
        setMessage('Signed in! Opening TherapiStrain...');
        window.location.replace(resolveRedirectTarget(data.role));
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setLoading(false);
        setIsError(true);
        const msgLower = error.message.toLowerCase();
        setMessage(
          msgLower.includes('email not confirmed')
            ? 'Your email is not confirmed yet. Click the confirmation link in your inbox (or turn off "Confirm email" in Supabase Auth settings), then sign in.'
            : error.message
        );
        return;
      }

      setMessage('Signed in! Opening TherapiStrain...');
      window.location.replace(resolveRedirectTarget());
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage(
        'Unable to reach the authentication server. Please refresh and try again.'
      );
    }
  }

  // -------------------------------------------------------------------------
  // EMAIL + PASSWORD SIGN UP (Optional Phone Number)
  // -------------------------------------------------------------------------
  async function handleEmailSignUp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const trimmedName = displayName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPhone = optionalPhone.trim();
    const normalizedOptionalPhone = trimmedPhone
      ? normalizePhoneE164(trimmedPhone)
      : '';

    if (trimmedName.length < 2) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter your name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      setLoading(false);
      setIsError(true);
      setMessage('Please enter a valid email address (e.g. you@example.com).');
      return;
    }

    if (password.length < 8) {
      setLoading(false);
      setIsError(true);
      setMessage('Choose a password with at least 8 characters.');
      return;
    }

    if (
      normalizedOptionalPhone &&
      !/^\+[1-9]\d{6,14}$/.test(normalizedOptionalPhone)
    ) {
      setLoading(false);
      setIsError(true);
      setMessage(
        'Enter a valid phone number (e.g. +1XXXXXXXXXX) or leave it blank.'
      );
      return;
    }

    if (!acceptedWellness) {
      setLoading(false);
      setIsError(true);
      setMessage('Please acknowledge the general wellness notice to continue.');
      return;
    }

    setEmail(normalizedEmail);

    try {
      if (!supabaseConfigured) {
        const res = await fetch('/api/dev-auth/signup-password', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName: trimmedName,
            email: normalizedEmail,
            password,
            phone: normalizedOptionalPhone || undefined,
          }),
        });
        const data = (await res.json()) as { error?: string; role?: string };
        if (!res.ok) {
          setLoading(false);
          setIsError(true);
          setMessage(data.error ?? 'Could not create account.');
          return;
        }
        setMessage('Account created! Opening TherapiStrain...');
        window.location.replace(resolveRedirectTarget(data.role ?? 'free_user'));
        return;
      }

      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            display_name: trimmedName,
            ...(normalizedOptionalPhone
              ? { phone_number: normalizedOptionalPhone }
              : {}),
          },
        },
      });

      if (error) {
        setLoading(false);
        setIsError(true);
        const msgLower = error.message.toLowerCase();
        setMessage(
          msgLower.includes('email not confirmed')
            ? 'Your email is not confirmed yet. Click the confirmation link in your inbox (or turn off "Confirm email" in Supabase Auth settings), then sign in.'
            : error.message
        );
        return;
      }

      if (data.session) {
        // Persist display name, optional phone, and wellness acknowledgement to shared Supabase profile
        if (data.user?.id) {
          await supabase
            .from('profiles')
            .update({
              display_name: trimmedName,
              ...(normalizedOptionalPhone
                ? { phone_number: normalizedOptionalPhone }
                : {}),
              wellness_disclaimer_accepted_at: new Date().toISOString(),
            })
            .eq('id', data.user.id);
        }
        setMessage('Account created! Opening TherapiStrain...');
        window.location.replace(resolveRedirectTarget('free_user'));
        return;
      }

      setLoading(false);
      setMessage(
        `Account created! Please confirm your email at ${normalizedEmail}, then sign in with your password.`
      );
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to reach the server. Please refresh and try again.');
    }
  }

  // -------------------------------------------------------------------------
  // DISCREET PHONE CODE FALLBACK (Preserves Existing Owner Phone Login)
  // -------------------------------------------------------------------------
  async function handleSendPhoneFallback(e: FormEvent) {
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
      setPhoneStep('code');
      setPhoneCode('');
      setMessage(data.message ?? 'Enter your 6-digit code to continue.');
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to reach the server. Please refresh and try again.');
    }
  }

  async function handleVerifyPhoneFallback(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    const normalizedPhone = normalizePhoneE164(phone);
    const cleanCode = normalizeOtpCode(phoneCode);

    try {
      const res = await fetch('/api/dev-auth/verify-otp', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedPhone, token: cleanCode }),
      });
      const data = (await res.json()) as { error?: string; role?: string };
      if (!res.ok) {
        setLoading(false);
        setIsError(true);
        setMessage(data.error ?? 'Invalid phone number or verification code.');
        return;
      }
      setMessage('Signed in! Opening TherapiStrain...');
      window.location.replace(resolveRedirectTarget(data.role));
    } catch {
      setLoading(false);
      setIsError(true);
      setMessage('Unable to verify code right now. Please refresh and try again.');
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
                {usePhoneAccess
                  ? 'Phone Code Sign In'
                  : authMode === 'signin'
                    ? 'Welcome Back'
                    : 'Create Your Free Account'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {usePhoneAccess
                  ? 'Sign in with your registered phone number and 6-digit code.'
                  : authMode === 'signin'
                    ? 'Sign in with your email address and password.'
                    : 'Unlock all 12 regular dynamic games, Color Blindness drills, Calm Screen Recovery, Favorites, Weekly Plans, and streak tracking.'}
              </p>
            </div>
          </div>

          {/* =============================================================== */}
          {/* PRIMARY FLOW: EMAIL + PASSWORD SIGN IN                          */}
          {/* =============================================================== */}
          {!usePhoneAccess && authMode === 'signin' && (
            <form onSubmit={handleEmailSignIn} className="space-y-4">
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

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 pr-16 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 hover:text-teal-300 transition"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-fluid-primary w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* =============================================================== */}
          {/* PRIMARY FLOW: EMAIL + PASSWORD CREATE ACCOUNT (OPTIONAL PHONE)  */}
          {/* =============================================================== */}
          {!usePhoneAccess && authMode === 'signup' && (
            <form onSubmit={handleEmailSignUp} className="space-y-4">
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

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 pr-16 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 hover:text-teal-300 transition"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Phone Number{' '}
                  <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={optionalPhone}
                  onChange={(e) => setOptionalPhone(e.target.value)}
                  placeholder="+1XXXXXXXXXX (optional)"
                  className="w-full rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-teal-400 focus:outline-none transition"
                />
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
          )}

          {/* =============================================================== */}
          {/* DISCREET PHONE CODE FALLBACK (For Existing Phone/Owner Accounts)*/}
          {/* =============================================================== */}
          {usePhoneAccess && (
            <>
              {phoneStep === 'phone' ? (
                <form onSubmit={handleSendPhoneFallback} className="space-y-4">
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
                    {loading ? 'Checking...' : 'Continue'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPhoneFallback} className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      6-Digit Code for{' '}
                      <span className="font-mono text-slate-200">{phone}</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      value={phoneCode}
                      onChange={(e) =>
                        setPhoneCode(normalizeOtpCode(e.target.value))
                      }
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

          <div className="border-t border-white/[0.08] pt-4 space-y-2.5 text-xs text-slate-400">
            <div className="flex flex-wrap items-center justify-between gap-2">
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

            {!supabaseConfigured && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setUsePhoneAccess((prev) => !prev);
                    setPhoneStep('phone');
                    setMessage(null);
                    setIsError(false);
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-300 transition"
                >
                  {usePhoneAccess
                    ? 'Use Email & Password instead'
                    : 'Have a phone code? Sign in with phone'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
