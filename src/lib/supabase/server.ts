// FILE: src/lib/supabase/server.ts
// v3 — Vercel Production Fix
//
// Key changes:
// 1. Improved error handling for production environments
// 2. Better cookie configuration with proper defaults
// 3. Console logging for debugging (only on non-production)
// 4. Explicit httpOnly, Secure, and SameSite flags
//
// This server client reads cookies that were set by middleware.ts.
// It does NOT set cookies on Server Components (middleware does that).
// However, it still needs proper cookie handlers for Supabase library.

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createServerSupabaseClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          const value = cookieStore.get(name)?.value
          if (process.env.NODE_ENV !== 'production' && !value) {
            console.debug(`[Supabase] Cookie not found: ${name}`)
          }
          return value
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            // Try to set the cookie (works in Server Actions)
            cookieStore.set({
              name,
              value,
              ...options,
              // Ensure these are set on production
              httpOnly: process.env.NODE_ENV === 'production' ? true : options.httpOnly !== false,
              secure: process.env.NODE_ENV === 'production' ? true : options.secure !== false,
              sameSite: options.sameSite || 'lax',
              path: options.path || '/',
            })
          } catch (err) {
            // Server Components can't set cookies directly.
            // This is expected — middleware handles cookie refresh.
            // On production, silently ignore. On dev, log for debugging.
            if (process.env.NODE_ENV !== 'production') {
              console.debug(`[Supabase] Cannot set cookie in Server Component: ${name}`)
            }
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({
              name,
              value: '',
              ...options,
              maxAge: 0,
              path: options.path || '/',
            })
          } catch (err) {
            if (process.env.NODE_ENV !== 'production') {
              console.debug(`[Supabase] Cannot remove cookie in Server Component: ${name}`)
            }
          }
        },
      },
    },
  )
}