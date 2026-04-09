// FILE: src/lib/supabase/queries/user-profile.server.ts
// Server-side only — never import this from a Client Component

import { createServerSupabaseClient as createClient } from  '@/lib/supabase/server'
import { HEALTH_FIELDS, type UserHealthProfile } from './user-profile'

// ── Server-side ───────────────────────────────────────────────────────────

export async function getHealthProfileServer(userId: string): Promise<UserHealthProfile | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select(HEALTH_FIELDS)
    .eq('id', userId)
    .single()

  if (error || !data) return null
  return data as UserHealthProfile
}