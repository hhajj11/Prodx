// FILE: src/lib/supabase/middleware.ts
//
// v4 — Vercel Production Fix
//
// Root cause of Vercel-specific failures:
//   1. Edge runtime has different cookie handling than Node.js
//   2. Cookies must be explicitly merged from response into final response
//   3. Missing fallback error handling for auth failures
//   4. SameSite and Secure flags not always set correctly on Vercel
//
// Solution:
//   1. Create response with updated request headers FIRST
//   2. Collect ALL cookies set during getUser() into a separate object
//   3. Merge cookies into response AFTER getUser() completes
//   4. Return response with ALL cookies properly set
//   5. Add error handling with fallback to unauthenticated state
//   6. Ensure SameSite and Secure flags are always set on production
//   7. Explicitly handle route guards with proper error cases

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

  // ── Step 2: Create the response with updated request headers ──────────────
  // This is the ONLY response object we'll return. We update it as we go.
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  // ── Step 3: Track cookies that will be set during Supabase operations ─────
  // We'll collect them here and merge into the response after getUser()
  const cookiesToSet = new Map<string, { value: string; options: CookieOptions }>()

  // ── Step 4: Create Supabase client with custom cookie handlers ────────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // Store for later merging
          cookiesToSet.set(name, { value, options })
          
          // Also update request headers for Server Component reads
          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, value, options),
          )
        },
        remove(name: string, options: CookieOptions) {
          // Store removal in cookies map
          cookiesToSet.set(name, { value: '', options: { ...options, maxAge: 0 } })
          
          // Update request headers
          requestHeaders.append(
            'set-cookie',
            serializeCookie(name, '', { ...options, maxAge: 0 }),
          )
        },
      },
    },
  )

  // ── Step 5: Call getUser() to validate and refresh session ────────────────
  // This is where cookies get refreshed (set() callback fires)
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

  // ── Step 6: Merge collected cookies into response ──────────────────────────
  // This ensures ALL cookies (including refreshed auth tokens) are in response
  for (const [name, { value, options }] of cookiesToSet) {
    // Ensure SameSite is set (required for cross-site cookie transmission)
    const finalOptions = {
      ...options,
      sameSite: options.sameSite || 'lax' as const,
      // On production, Secure is required for SameSite=None
      secure: process.env.NODE_ENV === 'production' ? true : options.secure,
    }
    
    response.cookies.set(name, value, finalOptions)
  }

  // ── Step 7: Apply route guards ─────────────────────────────────────────────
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
    url.pathname =
      nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
        ? nextParam
        : '/dashboard'
    url.searchParams.delete('next')
    return NextResponse.redirect(url)
  }

  return response
}

// ── Cookie serializer for request headers ────────────────────────────────
// Converts cookie options to Set-Cookie header format for middleware request.
function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  let str = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`
  
  // Add cookie directives in order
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