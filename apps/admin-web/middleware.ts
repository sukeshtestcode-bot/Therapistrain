import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  decodeDevSession,
  DEV_SESSION_COOKIE,
  isSupabaseConfigured,
} from '@/lib/env';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!request.nextUrl.pathname.startsWith('/admin')) {
    return response;
  }

  // Local Dev Mode (when Supabase credentials are not configured)
  if (!isSupabaseConfigured()) {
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

  // Production / Supabase Connected Mode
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
  matcher: ['/admin/:path*'],
};
