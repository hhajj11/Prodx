// FILE: src/lib/supabase/middleware.ts
//
// v5 — Vercel Production Fix (Cookie Propagation on Redirects)
//
// Root cause of Vercel-specific login loop:
//   On Vercel's edge runtime, Supabase refreshes the JWT token during getUser().
//   The refreshed tokens fire the set() callback and land in cookiesToSet.
//   Previously, redirect responses were created fresh (NextResponse.redirect)
//   WITHOUT merging cookiesToSet — so the browser never received the new tokens,
//   the next request looked unauthenticated, and the user was bounced to login.
//
// Fix:
//   Extracted applyCookies() helper that merges cookiesToSet into ANY response
//   (whether it's a redirect or a next()). All return paths now use it.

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

  // ── Step 1: Build mutable copy of request headers for Server Components ────
  const requestHeaders = new Headers(request.headers)

  // ── Step 2: Create the base response with updated request headers ──────────
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  // ── Step 3: Track cookies that will be set during Supabase operations ──────
  const cookiesToSet = new Map<string, { value: string; options: CookieOptions }>()

  // ── Step 4: Helper — merges ALL collected cookies into any response ─────────
  // Must be called on EVERY response we return, including redirects.
  // Without this, refreshed tokens are lost on Vercel's edge runtime.
  const applyCookies = (res: NextResponse): NextResponse => {
    for (const [name, { value, options }] of cookiesToSet) {
      res.cookies.set(name, value, {
        ...options,
        sameSite: options.sameSite || 'lax',
        secure: process.env.NODE_ENV === 'production' ? true : options.secure,
      })
    }
    return res
  }

  // ── Step 5: Create Supabase client with custom cookie handlers ────────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // Store for later merging into whichever response we return
          cookiesToSet.set(name, { value, options })

          // Also update request headers for Server Component reads
          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, value, options),
          )
        },
        remove(name: string, options: CookieOptions) {
          cookiesToSet.set(name, { value: '', options: { ...options, maxAge: 0 } })

          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, '', { ...options, maxAge: 0 }),
          )
        },
      },
    },
  )

  // ── Step 6: Call getUser() to validate and refresh session ────────────────
  // This is where Supabase may fire set() to refresh tokens.
  let user = null
  let authError = null

  try {
    const { data, error } = await supabase.auth.getUser()
    if (error) {
      authError = error
      user = null
    } else {
      user = data.user
    }
  } catch (err) {
    // Network error, Supabase down, etc.
    authError = err
    user = null
  }

  // ── Step 7: Apply route guards ─────────────────────────────────────────────
  const isProtected = PROTECTED_PREFIXES.some(p => pathname.startsWith(p))

  // Anonymous user hitting a protected route → send to login with `next`
  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    url.searchParams.set('next', pathname + request.nextUrl.search)
    return applyCookies(NextResponse.redirect(url))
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
    return applyCookies(NextResponse.redirect(url))
  }

  // All other routes — return the base response with refreshed cookies
  return applyCookies(response)
}

// ── Cookie serializer for request headers ────────────────────────────────────
// Converts cookie options to Set-Cookie header format for middleware request.
function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  let str = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`

  if (options.maxAge != null) {
    str += `; Max-Age=${options.maxAge}`
  }
  if (options.path) {
    str += `; Path=${options.path}`
  }
  if (options.domain) {
    str += `; Domain=${options.domain}`
  }
  if (options.sameSite) {
    str += `; SameSite=${options.sameSite}`
  }
  if (options.secure) {
    str += `; Secure`
  }
  if (options.httpOnly) {
    str += `; HttpOnly`
  }

  return str
}