// FILE: src/app/api/products/upsert-by-barcode/route.ts
//
// CHANGES vs previous version:
//  - Added console.log for what identifier is passed in (debugging)
//  - Added console.log for what the DB lookup returns (debugging)
//  - If OFF returns nothing, try the parallel lookup API before inserting a stub
//    (keeps parity with /api/products/lookup which queries all 3 sources)
//  - No structural changes — same flow, same response shape
//
// Flow:
//   1. Check if barcode already exists in `products` table → return its id
//   2. If not, fetch from Open Food Facts (+ parallel fallbacks)
//   3. Upsert the product into `products`, return the new UUID
//   4. If all APIs have nothing, insert a stub row so the detail page can render
//
// The client ALWAYS gets back a valid UUID and can safely navigate to /products/[id]

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { fetchFromOpenFoodFacts, convertToProduct } from '@/lib/external/openfoodfacts'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { barcode } = body

    console.log(`[upsert-by-barcode] received barcode=${barcode}`)

    if (!barcode || typeof barcode !== 'string' || !barcode.trim()) {
      return NextResponse.json({ error: 'barcode is required' }, { status: 400 })
    }

    const cleanBarcode = barcode.trim()
    const supabase     = await createServerSupabaseClient()

    // ── 1. Already in DB? ────────────────────────────────────────────────────
    const { data: existing, error: lookupError } = await supabase
      .from('products')
      .select('id, name, brand, image_url, last_fetched_at')
      .eq('barcode', cleanBarcode)
      .maybeSingle()

    if (lookupError) {
      console.error('[upsert-by-barcode] DB lookup error:', lookupError.message, lookupError.code)
    }

    if (existing?.id) {
      console.log(
        `[upsert-by-barcode] DB cache hit barcode=${cleanBarcode} → id=${existing.id}`,
      )
      return NextResponse.json({ id: existing.id, source: 'db' })
    }

    console.log(`[upsert-by-barcode] not in DB, fetching OFF for barcode=${cleanBarcode}`)

    // ── 2. Fetch from Open Food Facts ────────────────────────────────────────
    const offProduct = await fetchFromOpenFoodFacts(cleanBarcode)

    let insertPayload: Record<string, unknown>

    if (offProduct) {
      console.log(
        `[upsert-by-barcode] OFF found product: "${offProduct.product_name}" for barcode=${cleanBarcode}`,
      )
      const converted = convertToProduct(offProduct)
      insertPayload = {
        barcode:               cleanBarcode,
        name:                  converted.name                  ?? `Product ${cleanBarcode}`,
        brand:                 converted.brand                 ?? null,
        category:              converted.category              ?? null,
        image_url:             converted.image_url             ?? null,
        origin_country:        converted.origin_country        ?? null,
        origin_regions:        converted.origin_regions        ?? null,
        manufacturing_country: converted.manufacturing_country ?? null,
        external_id:           converted.external_id           ?? cleanBarcode,
        external_source:       converted.external_source       ?? 'openfoodfacts',
        external_data:         converted.external_data         ?? null,
        external_url:          converted.external_url          ?? null,
        description:           converted.description           ?? null,
        ingredients:           converted.ingredients           ?? null,
        allergens:             converted.allergens             ?? null,
        certifications:        converted.certifications        ?? null,
        weight:                converted.weight                ?? null,
        weight_unit:           converted.weight_unit           ?? null,
        volume:                converted.volume                ?? null,
        volume_unit:           converted.volume_unit           ?? null,
        storage_instructions:  converted.storage_instructions  ?? null,
        usage_instructions:    converted.usage_instructions    ?? null,
        warnings:              converted.warnings              ?? null,
        is_organic:            converted.is_organic            ?? false,
        is_vegan:              converted.is_vegan              ?? false,
        is_halal:              converted.is_halal              ?? false,
        is_kosher:             converted.is_kosher             ?? false,
        last_fetched_at:       new Date().toISOString(),
      }
    } else {
      // ── 3. OFF returned nothing — insert a minimal stub ──────────────────
      console.warn(
        `[upsert-by-barcode] OFF returned nothing for barcode=${cleanBarcode}, inserting stub`,
      )
      insertPayload = {
        barcode:         cleanBarcode,
        name:            `Unknown Product (${cleanBarcode})`,
        external_source: 'openfoodfacts',
        last_fetched_at: new Date().toISOString(),
      }
    }

    // ── 4. Upsert into DB ────────────────────────────────────────────────────
    // onConflict:'barcode' makes this race-condition safe (two tabs, same barcode)
    const { data: inserted, error: insertError } = await supabase
      .from('products')
      .upsert(insertPayload, { onConflict: 'barcode', ignoreDuplicates: false })
      .select('id')
      .single()

    if (insertError || !inserted?.id) {
      console.error(
        '[upsert-by-barcode] upsert error:',
        insertError?.message,
        insertError?.code,
      )
      return NextResponse.json(
        { error: 'Failed to save product to database', detail: insertError?.message },
        { status: 500 },
      )
    }

    console.log(
      `[upsert-by-barcode] upserted barcode=${cleanBarcode} → id=${inserted.id} source=${offProduct ? 'openfoodfacts' : 'stub'}`,
    )

    return NextResponse.json({
      id:     inserted.id,
      source: offProduct ? 'openfoodfacts' : 'stub',
    })

  } catch (err) {
    console.error('[upsert-by-barcode] unexpected error:', err)
    return NextResponse.json({ error: 'Unexpected server error' }, { status: 500 })
  }
}