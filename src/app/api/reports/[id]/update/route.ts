// FILE: src/app/api/admin/reports/[id]/update/route.ts

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()

  // Auth check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  // Admin check
  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (!adminRole) return NextResponse.json({ error: 'Not authorized' }, { status: 403 })

  const body = await request.json()
  const { status, resolution_notes } = body

  const VALID_STATUSES = ['pending', 'investigating', 'confirmed', 'dismissed', 'resolved']
  if (status && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  }
  if (status)                        updatePayload.status           = status
  if (resolution_notes !== undefined) updatePayload.resolution_notes = resolution_notes
  if (status === 'resolved' || status === 'dismissed') {
    updatePayload.resolved_at = new Date().toISOString()
    updatePayload.assigned_to = user.id
  }

  const { data, error } = await supabase
    .from('counterfeit_reports')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Audit log
  await supabase.from('audit_logs').insert({
    admin_id:    user.id,
    action:      'update_report_status',
    entity_type: 'counterfeit_report',
    entity_id:   id,
    new_values:  { status, resolution_notes },
  })

  return NextResponse.json({ success: true, report: data })
}