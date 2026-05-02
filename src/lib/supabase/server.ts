// FILE: src/lib/supabase/server.ts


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
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            // Only succeeds in Server Actions, not Server Components.
            // Middleware owns token refresh — this is a fallback only.
            cookieStore.set({
              name,
              value,
              ...options,
              // DO NOT override httpOnly or secure here.
              // Supabase sets httpOnly=false on purpose for client-readable
              // token parts. Overriding breaks Vercel session reads.
              sameSite: options.sameSite || 'lax',
              path: options.path || '/',
            })
          } catch {
            // Expected in Server Components — silently ignored.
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
          } catch {
            // Expected in Server Components — silently ignored.
          }
        },
      },
    },
  )
}