import { isSupabaseConfigured } from '@/lib/env';
import LoginClient from './login-client';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  return (
    <LoginClient
      supabaseConfigured={isSupabaseConfigured()}
      initialError={error ?? null}
      nextPath={next ?? null}
    />
  );
}
