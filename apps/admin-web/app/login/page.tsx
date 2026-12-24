import { isSupabaseConfigured } from '@/lib/env';
import LoginClient from './login-client';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; mode?: string }>;
}) {
  const { error, next, mode } = await searchParams;
  return (
    <LoginClient
      supabaseConfigured={isSupabaseConfigured()}
      initialError={error ?? null}
      nextPath={next ?? null}
      initialMode={mode === 'signup' ? 'signup' : 'signin'}
    />
  );
}
