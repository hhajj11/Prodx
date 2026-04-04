// FILE 1: src/components/providers/auth-provider.tsx
// Adds profile (with country) to context
// ═══════════════════════════════════════════════════════════════════════════
'use client'
 
import { createContext, useContext, useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
 
interface UserProfile {
  first_name: string | null
  last_name:  string | null
  country:    string | null
  country_code: string | null
  city:       string | null
}
 
type AuthContextType = {
  user:    User | null
  profile: UserProfile | null
  loading: boolean
  signOut: () => Promise<void>
}
 
const AuthContext = createContext<AuthContextType>({
  user: null, profile: null, loading: true, signOut: async () => {},
})
 
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const router   = useRouter()
  const supabase = createClient()
 
  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('first_name, last_name, country, country_code, city')
      .eq('id', userId)
      .single()
    setProfile(data ?? null)
  }
 
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (user) await loadProfile(user.id)
      setLoading(false)
    }
    getUser()
 
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          await loadProfile(session.user.id)
        } else {
          setProfile(null)
        }
        setLoading(false)
        if (event === 'SIGNED_IN')  router.refresh()
        if (event === 'SIGNED_OUT') { router.push('/'); router.refresh() }
      }
    )
    return () => subscription.unsubscribe()
  }, [supabase, router])
 
  const signOut = async () => { await supabase.auth.signOut() }
 
  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
 
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
 