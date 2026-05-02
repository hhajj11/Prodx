// FILE: src/app/api/reports/submit/route.ts

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const body = await request.json()
  const {
    product_id,
    barcode_scanned,
    title,
    description,
    purchase_location,
    purchase_date,
    severity,
    evidence_urls,
  } = body

  if (!title || !description) {
    return NextResponse.json({ error: 'Title and description are required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('counterfeit_reports')
    .insert({
      reporter_id: user.id,
      product_id: product_id || null,
      barcode_scanned: barcode_scanned || null,
      title,
      description,
      purchase_location: purchase_location || null,
      purchase_date: purchase_date || null,
      severity: severity || 'medium',
      evidence_urls: evidence_urls || [],
      status: 'pending',
    })
    .select()
    .single()

  if (error) {
    console.error('Report submission error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, report: data }, { status: 201 })
}