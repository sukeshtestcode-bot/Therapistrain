import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  decodeDevSession,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');

  // Local Dev Mode (when Supabase credentials are not configured)
  if (!isSupabaseConfigured()) {
    if (!isAdminRoute) return response;

    const rawCookie = request.cookies.get(DEV_SESSION_COOKIE)?.value;
    const session = decodeDevSession(rawCookie);

    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'super_admin' || session.isBanned) {
      const deniedUrl = new URL('/login', request.url);
      deniedUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(deniedUrl);
    }

    return response;
  }

  // Production / Supabase Connected Mode:
  // Refresh auth cookies on every request so Web stays seamlessly synced with Supabase Auth.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options?: CookieOptions;
          }>
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isAdminRoute) {
    return response;
  }

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role, is_banned')
    .eq('id', user.id)
    .single();

  if (error || !profile || profile.role !== 'super_admin' || profile.is_banned) {
    const deniedUrl = new URL('/login', request.url);
    deniedUrl.searchParams.set('error', 'unauthorized');
    return NextResponse.redirect(deniedUrl);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
