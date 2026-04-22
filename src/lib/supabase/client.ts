// FILE: src/lib/supabase/client.ts
// v3 — Vercel Production Fix
//
// This creates a browser Supabase client using @supabase/ssr.
// The createBrowserClient automatically handles cookies for auth.
//
// Important notes:
// - Browser client is used in client components (@client directive)
// - It reads cookies set by middleware automatically
// - Auth state syncs via onAuthStateChange listener
// - No special configuration needed; @supabase/ssr handles everything

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Missing Supabase environment variables. ' +
      'Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.' +
      (process.env.NODE_ENV === 'production'
        ? ' Check Vercel environment variables.'
        : '')
    )
  }

  return createBrowserClient(supabaseUrl, supabaseKey)
}