//FILE 2: src/app/api/favourites/route.ts
// ═══════════════════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { z } from 'zod'
 
const schema = z.object({ product_id: z.string().uuid() })
 
export async function GET(_request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
 
    const { data, error } = await supabase
      .from('favourites')
      .select('*, product:product_id(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
 
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ favourites: data || [] })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
 
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
 
    const body   = await request.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid product_id' }, { status: 400 })
 
    const { data, error } = await supabase
      .from('favourites')
      .insert({ user_id: user.id, product_id: parsed.data.product_id })
      .select()
      .single()
 
    if (error?.code === '23505') return NextResponse.json({ message: 'Already favourited' }, { status: 200 })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ favourite: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
 
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
 
    const body   = await request.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid product_id' }, { status: 400 })
 
    const { error } = await supabase
      .from('favourites')
      .delete()
      .eq('user_id', user.id)
      .eq('product_id', parsed.data.product_id)
 
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ message: 'Removed from favourites' })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}