// FILE: src/lib/supabase/middleware.ts
// v2 — FIXES:
//   • Cookie loss bug: the old code re-created `response` on every set() call,
//     losing any cookies written earlier in the same request.
//     The new code uses request.cookies for reads/writes and writes ALL cookies
//     to a single final response at the end.
//   • Uses getUser() (validated, hits Supabase) instead of getSession()
//     (unvalidated cookie parse) — required for production security.
//   • Protected-route guard: anonymous users hitting /dashboard, /profile,
//     /admin, /favourites get redirected to /auth/login?next=<path>.
//   • Redirect loop prevention: never redirects /auth/* or the callback route.

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Routes that REQUIRE a valid session. Anything not listed is public.
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/profile',
  '/admin',
  '/favourites',
]

// Auth-flow routes — never redirect these even for anonymous users,
// and never inherit stale auth state from them.
const AUTH_ROUTE_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/callback',
  '/auth/forgot-password',
  '/auth/reset-password',
]

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Start with a pass-through response. We'll mutate its cookies as Supabase
  // refreshes the session.
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // Write to BOTH request (so downstream can read) and response
          // (so browser receives it). Do NOT recreate `response` here —
          // that was the bug: every set() wiped previous cookies.
          request.cookies.set({ name, value, ...options })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    },
  )

  // VALIDATED user fetch — hits Supabase auth server.
  // This also triggers the automatic access-token refresh if expired.
  // Must be called before any access to request.auth for correct cookie handling.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // ── Route guards ────────────────────────────────────────────────────
  const isProtected = PROTECTED_PREFIXES.some(p => pathname.startsWith(p))
  const isAuthRoute = AUTH_ROUTE_PREFIXES.some(p => pathname.startsWith(p))

  // Anonymous user hitting a protected route → send to login with `next`
  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    url.searchParams.set('next', pathname + request.nextUrl.search)
    return NextResponse.redirect(url)
  }

  // Logged-in user hitting login/register → bounce to dashboard (or `next`)
  if (user && (pathname === '/auth/login' || pathname === '/auth/register')) {
    const nextParam = request.nextUrl.searchParams.get('next')
    const url = request.nextUrl.clone()
    url.pathname = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard'
    url.searchParams.delete('next')
    return NextResponse.redirect(url)
  }

  return response
}