import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';
import LoginClient from './login-client';

export const dynamic = 'force-dynamic';

function resolveSafeRedirect(
  next: string | undefined,
  isSuperAdmin: boolean
): string {
  if (
    next &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.startsWith('/login')
  ) {
    if (next.startsWith('/admin') && !isSuperAdmin) {
      return '/';
    }
    return next;
  }
  return isSuperAdmin ? '/admin/users' : '/';
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; mode?: string }>;
}) {
  const { error, next, mode } = await searchParams;
  const session = await getCurrentSession();

  if (session && error !== 'unauthorized') {
    redirect(resolveSafeRedirect(next, session.isSuperAdmin));
  }

  return (
    <LoginClient
      supabaseConfigured={isSupabaseConfigured()}
      initialError={error ?? null}
      nextPath={next ?? null}
      initialMode={mode === 'signup' ? 'signup' : 'signin'}
    />
  );
}
