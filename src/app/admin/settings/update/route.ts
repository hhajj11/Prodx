// FILE: src/app/api/admin/settings/update/route.ts

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()

  // Auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  // Must be super_admin
  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (!adminRole || adminRole.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only super admins can change settings' }, { status: 403 })
  }

  const { key, value, category, description } = await request.json()

  if (!key) return NextResponse.json({ error: 'Key is required' }, { status: 400 })

  // Coerce value to correct JSON type
  let coerced: any = value
  if (value === 'true')  coerced = true
  if (value === 'false') coerced = false
  const asNum = Number(value)
  if (!isNaN(asNum) && value !== '' && typeof value === 'string' && value.trim() !== '') {
    coerced = asNum
  }

  const { error } = await supabase
    .from('system_settings')
    .upsert({
      key,
      value: coerced,
      category: category || 'general',
      description: description || null,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Audit log
  await supabase.from('audit_logs').insert({
    admin_id:    user.id,
    action:      'update',
    entity_type: 'settings',
    entity_name: key,
    new_values:  { [key]: coerced },
  })

  return NextResponse.json({ success: true })
}