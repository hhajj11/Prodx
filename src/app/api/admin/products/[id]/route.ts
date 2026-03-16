// FILE: src/app/api/admin/products/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user.id).single()
  if (!adminRole) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { data: product, error } = await supabase.from('products').select('*').eq('id', id).single()
  
  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  
  return NextResponse.json({ product })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user.id).single()
  if (!adminRole) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  try {
    const body = await request.json()
    
    // Get current product for audit log
    const { data: oldProduct } = await supabase.from('products').select('*').eq('id', id).single()
    if (!oldProduct) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    // Build update object - only include fields that exist in the database
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString()
    }
    
    // Basic fields (these should always exist)
    const basicFields = ['barcode', 'name', 'brand', 'category', 'origin_country', 'manufacturing_country', 'image_url']
    basicFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = body[field] || null
      }
    })

    // Extended fields (may or may not exist depending on migration)
    const extendedFields = [
      'description', 'ingredients', 'allergens', 'certifications',
      'weight', 'weight_unit', 'volume', 'volume_unit',
      'price_range', 'shelf_life_days', 'storage_instructions',
      'usage_instructions', 'warnings', 'age_restriction',
      'is_organic', 'is_vegan', 'is_halal', 'is_kosher', 'is_gluten_free',
      'external_source', 'external_url'
    ]
    
    extendedFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    })

    const { data: product, error } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Update error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log the action
    try {
      await supabase.from('audit_logs').insert({
        admin_id: user.id,
        action: 'update',
        entity_type: 'product',
        entity_id: product.id,
        entity_name: product.name,
        old_values: oldProduct,
        new_values: product,
      })
    } catch (logError) {
      // Don't fail the update if audit log fails
      console.error('Audit log error:', logError)
    }

    return NextResponse.json({ product })
  } catch (err: any) {
    console.error('API error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user.id).single()
  if (!adminRole || adminRole.role === 'moderator') {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
  }

  try {
    // Get product for audit log
    const { data: product } = await supabase.from('products').select('*').eq('id', id).single()
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    // Delete related records first (ignore errors if tables don't exist)
    try {
      await supabase.from('scan_history').delete().eq('product_id', id)
    } catch (e) {}
    
    try {
      await supabase.from('favourites').delete().eq('product_id', id)
    } catch (e) {}
    
    try {
      await supabase.from('product_alternatives').delete().eq('product_id', id)
      await supabase.from('product_alternatives').delete().eq('alternative_product_id', id)
    } catch (e) {}

    // Delete the product
    const { error } = await supabase.from('products').delete().eq('id', id)
    
    if (error) {
      console.error('Delete error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log the action
    try {
      await supabase.from('audit_logs').insert({
        admin_id: user.id,
        action: 'delete',
        entity_type: 'product',
        entity_id: id,
        entity_name: product.name,
        old_values: product,
      })
    } catch (logError) {
      console.error('Audit log error:', logError)
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('API error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}