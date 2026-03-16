// FILE: src/lib/utils/admin.ts
import { createClient } from '@/lib/supabase/client'

// Add the type definition
export type AdminRole = 'super_admin' | 'admin' | 'moderator'

export async function checkIsAdmin(): Promise<boolean> {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { data, error } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  return !error && !!data
}

export async function getAdminRole(): Promise<AdminRole | null> {
  const supabase = createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (error || !data) return null
  return data.role as AdminRole
}

export async function canEditProducts(): Promise<boolean> {
  const role = await getAdminRole()
  return role === 'super_admin' || role === 'admin'
}

export async function canManageAdmins(): Promise<boolean> {
  const role = await getAdminRole()
  return role === 'super_admin'
}