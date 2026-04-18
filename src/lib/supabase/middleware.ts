// FILE: src/lib/supabase/middleware.ts
//
// v3 — FIX: Admin logout & session drop on page navigation
//
// Root cause of the logout bug:
//   The previous version wrote refreshed cookies to response.cookies AND
//   request.cookies (an in-memory map). However, Next.js App Router Server
//   Components read cookies from the ORIGINAL incoming request *headers*,
//   not from the mutable request.cookies object. So when the middleware
//   refreshed an expired access token, the new token was written to the
//   response (browser gets it) but the Server Component on the same request
//   still read the OLD expired token from headers → supabase.auth.getUser()
//   failed → admin guard fired → redirect to /auth/login.
//
// Fix:
//   Build a mutable copy of the request headers BEFORE creating the Supabase
//   client. Pass those headers into NextResponse.next() so Server Components
//   receive the updated cookies. Write every cookie set/remove to this header
//   copy as well as to the response. This is the official Supabase SSR pattern
//   for Next.js App Router.

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Routes that REQUIRE a valid session. Anything not listed is public.
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/profile',
  '/admin',
  '/favourites',
]

// Auth-flow routes — never redirect these even for anonymous users.
const AUTH_ROUTE_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/callback',
  '/auth/forgot-password',
  '/auth/reset-password',
]

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ── Build a mutable copy of request headers ──────────────────────────────
  // This is the key fix: we pass these headers into NextResponse.next() so
  // that Server Components on the same request can read the refreshed cookies.
  const requestHeaders = new Headers(request.headers)

  // ── Create Supabase client ────────────────────────────────────────────────
  // The response starts pointing at our mutable requestHeaders. We update
  // `response` once below after getUser() so we don't recreate it inside
  // cookie callbacks (that was the original cookie-loss bug).
  let response = NextResponse.next({
    request: { headers: requestHeaders },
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
          // 1. Write to the mutable request headers so the Server Component
          //    on THIS request can read the refreshed token immediately.
          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, value, options),
          )
          // 2. Write to request.cookies (in-memory, used by middleware itself).
          request.cookies.set({ name, value, ...options })
          // 3. Write to the outgoing response so the browser stores it.
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, '', { ...options, maxAge: 0 }),
          )
          request.cookies.set({ name, value: '', ...options })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    },
  )

  // ── Validated user fetch ──────────────────────────────────────────────────
  // getUser() hits the Supabase auth server and refreshes the access token if
  // it is expired. The refreshed token is written via the set() callback above.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // After getUser() the cookies may have been updated. Re-create the response
  // with the latest requestHeaders so all refreshed cookies are forwarded.
  response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  // Re-apply any cookies that were set during getUser() to the new response.
  // (The set() callback already appended them to requestHeaders; here we also
  // make sure the browser-facing Set-Cookie headers are present.)
  for (const cookie of request.cookies.getAll()) {
    response.cookies.set(cookie)
  }

  // ── Route guards ──────────────────────────────────────────────────────────
  const isProtected = PROTECTED_PREFIXES.some(p => pathname.startsWith(p))
  const isAuthRoute  = AUTH_ROUTE_PREFIXES.some(p => pathname.startsWith(p))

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
    url.pathname =
      nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
        ? nextParam
        : '/dashboard'
    url.searchParams.delete('next')
    return NextResponse.redirect(url)
  }

  return response
}

// ── Minimal cookie serializer ─────────────────────────────────────────────
// Used to write cookies into the request headers (for Server Components).
// We only need name=value plus a few key directives — the browser-facing
// Set-Cookie is handled by response.cookies.set() above.
function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  let str = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`
  if (options.maxAge != null)  str += `; Max-Age=${options.maxAge}`
  if (options.path)            str += `; Path=${options.path}`
  if (options.domain)          str += `; Domain=${options.domain}`
  if (options.sameSite)        str += `; SameSite=${options.sameSite}`
  if (options.secure)          str += `; Secure`
  if (options.httpOnly)        str += `; HttpOnly`
  return str
}