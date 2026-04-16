'use server'
// FILE: src/app/admin/users/actions.ts
//
// Hardened version:
//  - Writes audit_logs entries for every promote/demote
//  - Only super_admin can promote anyone to super_admin
//  - Only super_admin can demote another super_admin
//  - Still prevents self-demotion
//  - Consistent return shape for the UI

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

type AdminRole = 'admin' | 'moderator' | 'super_admin'
type ActionResult = { success: boolean; error?: string }

// ── Guard: caller must be an admin themselves ──────────────────
async function requireAdmin() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthenticated')

  const { data } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!data) throw new Error('Forbidden: admin access required')
  return { supabase, callerId: user.id, callerRole: data.role as AdminRole }
}

// ── Audit log writer (best-effort; never throws) ──────────────
async function writeAudit(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  params: {
    adminId: string
    action: string
    entityId: string
    entityName?: string | null
    oldValues?: Record<string, unknown>
    newValues?: Record<string, unknown>
  },
) {
  try {
    await supabase.from('audit_logs').insert({
      admin_id: params.adminId,
      action: params.action,
      entity_type: 'user',
      entity_id: params.entityId,
      entity_name: params.entityName ?? null,
      old_values: params.oldValues ?? null,
      new_values: params.newValues ?? null,
    })
  } catch (e) {
    // Audit failure should not block the action
    console.error('[audit] failed to write log:', e)
  }
}

// ── Promote a user to a given admin role ──────────────────────
export async function promoteUser(
  userId: string,
  role: AdminRole = 'admin',
): Promise<ActionResult> {
  try {
    const { supabase, callerId, callerRole } = await requireAdmin()

    // Only super_admin can mint another super_admin
    if (role === 'super_admin' && callerRole !== 'super_admin') {
      return { success: false, error: 'Only Super Admins can grant the Super Admin role.' }
    }

    // Fetch prior role for audit diff
    const { data: prior } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()

    // Block non-super-admins from overwriting a super_admin
    if (prior?.role === 'super_admin' && callerRole !== 'super_admin') {
      return { success: false, error: 'You cannot modify a Super Admin.' }
    }

    const { error } = await supabase.from('admin_roles').upsert(
      {
        user_id: userId,
        role,
        granted_by: callerId,
        granted_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )

    if (error) return { success: false, error: error.message }

    // Fetch target name for a nicer audit entry
    const { data: target } = await supabase
      .from('profiles')
      .select('full_name, username')
      .eq('id', userId)
      .maybeSingle()

    await writeAudit(supabase, {
      adminId: callerId,
      action: prior ? 'update' : 'create',
      entityId: userId,
      entityName: target?.full_name ?? target?.username ?? null,
      oldValues: prior ? { role: prior.role } : undefined,
      newValues: { role },
    })

    revalidatePath('/admin/users')
    revalidatePath(`/admin/users/${userId}`)
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message ?? 'Unknown error' }
  }
}

// ── Remove admin role from a user ─────────────────────────────
export async function demoteUser(
  userId: string,
): Promise<ActionResult> {
  try {
    const { supabase, callerId, callerRole } = await requireAdmin()

    if (userId === callerId) {
      return { success: false, error: 'You cannot remove your own admin role.' }
    }

    const { data: prior } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()

    if (!prior) {
      return { success: false, error: 'User is not an admin.' }
    }

    if (prior.role === 'super_admin' && callerRole !== 'super_admin') {
      return { success: false, error: 'Only Super Admins can demote another Super Admin.' }
    }

    const { error } = await supabase
      .from('admin_roles')
      .delete()
      .eq('user_id', userId)

    if (error) return { success: false, error: error.message }

    const { data: target } = await supabase
      .from('profiles')
      .select('full_name, username')
      .eq('id', userId)
      .maybeSingle()

    await writeAudit(supabase, {
      adminId: callerId,
      action: 'delete',
      entityId: userId,
      entityName: target?.full_name ?? target?.username ?? null,
      oldValues: { role: prior.role },
      newValues: { role: null },
    })

    revalidatePath('/admin/users')
    revalidatePath(`/admin/users/${userId}`)
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message ?? 'Unknown error' }
  }
}