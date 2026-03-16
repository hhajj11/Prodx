// FILE: src/app/api/admin/products/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user.id).single()
  if (!adminRole) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const search = searchParams.get('search')
  const category = searchParams.get('category')

  let query = supabase.from('products').select('*', { count: 'exact' })
  if (search) query = query.or(`name.ilike.%${search}%,brand.ilike.%${search}%,barcode.ilike.%${search}%`)
  if (category) query = query.eq('category', category)

  const { data: products, count, error } = await query.order('created_at', { ascending: false }).range((page - 1) * limit, page * limit - 1)
  
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  
  return NextResponse.json({ products, total: count, page, limit, total_pages: Math.ceil((count || 0) / limit) })
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user.id).single()
  if (!adminRole) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  try {
    const body = await request.json()
    const { 
      barcode, 
      name, 
      brand, 
      category, 
      description,
      origin_country, 
      manufacturing_country, 
      image_url,
      // Extended fields
      ingredients,
      allergens,
      certifications,
      weight,
      weight_unit,
      volume,
      volume_unit,
      price_range,
      shelf_life_days,
      storage_instructions,
      usage_instructions,
      warnings,
      age_restriction,
      is_organic,
      is_vegan,
      is_halal,
      is_kosher,
      is_gluten_free,
      external_source,
      external_url,
    } = body

    if (!barcode || !name) return NextResponse.json({ error: 'Barcode and name are required' }, { status: 400 })

    const { data: existing } = await supabase.from('products').select('id').eq('barcode', barcode).single()
    if (existing) return NextResponse.json({ error: 'Product with this barcode already exists' }, { status: 409 })

    const productData: Record<string, any> = {
      barcode,
      name,
      brand: brand || null,
      category: category || null,
      description: description || null,
      origin_country: origin_country || null,
      manufacturing_country: manufacturing_country || null,
      image_url: image_url || null,
      // Extended fields
      ingredients: ingredients || null,
      allergens: allergens || null,
      certifications: certifications || null,
      weight: weight || null,
      weight_unit: weight_unit || null,
      volume: volume || null,
      volume_unit: volume_unit || null,
      price_range: price_range || null,
      shelf_life_days: shelf_life_days || null,
      storage_instructions: storage_instructions || null,
      usage_instructions: usage_instructions || null,
      warnings: warnings || null,
      age_restriction: age_restriction || null,
      is_organic: is_organic || false,
      is_vegan: is_vegan || false,
      is_halal: is_halal || false,
      is_kosher: is_kosher || false,
      is_gluten_free: is_gluten_free || false,
      external_source: external_source || null,
      external_url: external_url || null,
    }

    const { data: product, error } = await supabase
      .from('products')
      .insert(productData)
      .select()
      .single()

    if (error) {
      console.error('Supabase error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log the action
    await supabase.from('audit_logs').insert({
      admin_id: user.id,
      action: 'create',
      entity_type: 'product',
      entity_id: product.id,
      entity_name: product.name,
      new_values: product,
    })

    return NextResponse.json({ product }, { status: 201 })
  } catch (err: any) {
    console.error('API error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}