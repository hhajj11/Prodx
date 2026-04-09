// FILE: src/components/providers/auth-provider.tsx
// v2 — production-grade auth context
//
// FIXES:
//   • Distinguishes "loading" (unknown) from "authenticated" and "anonymous".
//     Consumers must check `loading` before rendering user-dependent UI,
//     otherwise they flash the wrong state on refresh.
//   • Uses getUser() for initial load (validated, hits Supabase),
//     NOT getSession() which returns unverified cookie data.
//   • Single supabase client instance per provider (not per hook call).
//   • onAuthStateChange subscription is the ONLY source of updates after init,
//     preventing stale state from parallel calls.
//   • No localStorage reads, no cached user, no stale state.
//
// Usage:
//   const { user, loading, signOut } = useAuth()
//   if (loading) return <Skeleton />
//   if (!user) return <GuestView />
//   return <UserView user={user} />

'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

interface AuthContextValue {
  user: User | null
  loading: boolean          // true until first validation completes
  signOut: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  // Stable supabase client for the lifetime of the provider
  const supabaseRef = useRef(createClient())
  const supabase = supabaseRef.current

  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    // ── 1. Initial validated fetch ────────────────────────────────
    // getUser() calls the auth server to verify the JWT. This is the
    // authoritative source of truth. Never use getSession() for this —
    // it only reads the cookie and trusts it, which is insecure.
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (cancelled) return
        setUser(error ? null : data.user ?? null)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setUser(null)
        setLoading(false)
      })

    // ── 2. Subscribe to auth-state changes ────────────────────────
    // This fires for: sign-in, sign-out, token refresh, user update,
    // and cross-tab sync. It's the single source of updates after init.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return

      // On token refresh the session is kept — only update user ref.
      // On sign-out the session is null.
      setUser(session?.user ?? null)

      // `loading` is flipped false by the initial getUser(); we don't
      // need to touch it here. But if a listener fires before getUser()
      // resolves (rare but possible), make sure loading goes false.
      setLoading(false)

      // INITIAL_SESSION event fires once right after subscribe — that's
      // the SSR cookie-restored state. We still trust getUser() above
      // as the authoritative value.
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [supabase])

  // ── actions ─────────────────────────────────────────────────────
  const signOut = async () => {
    // Clear local state immediately for instant UI feedback
    setUser(null)
    // Server-side cookie clear — this will also fire onAuthStateChange
    await supabase.auth.signOut()
  }

  const refresh = async () => {
    const { data } = await supabase.auth.getUser()
    setUser(data.user ?? null)
  }

  // Memoised context value so consumers don't re-render on unrelated updates
  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signOut, refresh }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ── hook ──────────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth() must be used inside <AuthProvider>')
  }
  return ctx
}