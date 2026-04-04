// FILE: src/app/api/products/lookup/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { fetchFromOpenFoodFacts, convertToProduct } from '@/lib/external/openfoodfacts'
import { fetchFromBarcodeLookup, convertBarcodeLookupToProduct } from '@/lib/external/barcodelookup'
import { fetchFromUPCItemDB, convertUPCItemDBToProduct } from '@/lib/external/upcitemdb'
import { z } from 'zod'

const lookupSchema = z.object({
  barcode: z.string().regex(/^\d{8,13}$/, 'Invalid barcode format'),
})

/**
 * Save a converted product to Supabase.
 * Returns the saved product row, or null if saving failed.
 */
async function saveProduct(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  converted: ReturnType<typeof convertToProduct>,
) {
  const { data, error } = await supabase
    .from('products')
    .upsert(converted, { onConflict: 'barcode' })
    .select('*')
    .single()

  if (error) {
    console.error('[lookup] save error:', error.message)
    return null
  }
  return data
}

export async function GET(request: NextRequest) {
  try {
    const barcode = request.nextUrl.searchParams.get('barcode')
    const validated = lookupSchema.parse({ barcode })

    const supabase = await createServerSupabaseClient()

    // ── 1. Local DB — fastest, always first ──────────────────────────
    const { data: localProduct, error: dbError } = await supabase
      .from('products')
      .select('*')
      .eq('barcode', validated.barcode)
      .single()

    if (dbError && dbError.code !== 'PGRST116') {
      console.error('[lookup] DB error:', dbError)
      return NextResponse.json({ error: 'Failed to lookup product' }, { status: 500 })
    }

    if (localProduct) {
      return NextResponse.json({ product: localProduct, source: 'local' })
    }

    console.log(`[lookup] ${validated.barcode} not in DB, trying external APIs`)

    // ── 2. Open Food Facts — free, 3.5M products, best global coverage ─
    const offProduct = await fetchFromOpenFoodFacts(validated.barcode)
    if (offProduct) {
      console.log(`[lookup] found in OpenFoodFacts: ${offProduct.product_name}`)
      const converted = convertToProduct(offProduct)
      const saved = await saveProduct(supabase, converted)
      return NextResponse.json({
        product: saved ?? { id: `external-${validated.barcode}`, ...converted },
        source: 'openfoodfacts',
        saved: !!saved,
      })
    }

    // ── 3. Barcode Lookup — best MENA/Moroccan coverage ──────────────
    // Requires BARCODE_LOOKUP_API_KEY in .env.local
    const blProduct = await fetchFromBarcodeLookup(validated.barcode)
    if (blProduct) {
      console.log(`[lookup] found in BarcodeLookup: ${blProduct.title}`)
      const converted = convertBarcodeLookupToProduct(blProduct)
      const saved = await saveProduct(supabase, converted as any)
      return NextResponse.json({
        product: saved ?? { id: `external-${validated.barcode}`, ...converted },
        source: 'barcodelookup',
        saved: !!saved,
      })
    }

    // ── 4. UPC Item Database — global fallback ────────────────────────
    // Works without key (100/day free) or with UPC_ITEM_DB_API_KEY
    const upcProduct = await fetchFromUPCItemDB(validated.barcode)
    if (upcProduct) {
      console.log(`[lookup] found in UPCItemDB: ${upcProduct.title}`)
      const converted = convertUPCItemDBToProduct(upcProduct)
      const saved = await saveProduct(supabase, converted as any)
      return NextResponse.json({
        product: saved ?? { id: `external-${validated.barcode}`, ...converted },
        source: 'upcitemdb',
        saved: !!saved,
      })
    }

    // ── 5. Not found anywhere ─────────────────────────────────────────
    console.log(`[lookup] ${validated.barcode} not found in any source`)
    return NextResponse.json(
      { error: 'Product not found', barcode: validated.barcode },
      { status: 404 }
    )

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid barcode', details: error.errors },
        { status: 400 }
      )
    }
    console.error('[lookup] Unexpected error:', error)
    return NextResponse.json({ error: 'Failed to lookup product' }, { status: 500 })
  }
}

// ── .env.local additions needed ──────────────────────────────────────────────
// BARCODE_LOOKUP_API_KEY=your_key_here   # get at barcodelookup.com/api
// UPC_ITEM_DB_API_KEY=your_key_here      # get at upcitemdb.com/api/trial (optional)