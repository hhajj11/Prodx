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

async function saveProduct(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  converted: Record<string, any>,
) {
  const { data, error } = await supabase
    .from('products')
    .upsert(converted, { onConflict: 'barcode' })
    .select('*')
    .single()
  if (error) console.error('[lookup] save error:', error.message)
  return data
}

export async function GET(request: NextRequest) {
  try {
    const barcode = request.nextUrl.searchParams.get('barcode')
    const validated = lookupSchema.parse({ barcode })
    const supabase = await createServerSupabaseClient()

    // ── 1. Local DB — always first, instant ──────────────────────────
    const { data: local, error: dbError } = await supabase
      .from('products')
      .select('*')
      .eq('barcode', validated.barcode)
      .single()

    if (dbError && dbError.code !== 'PGRST116') {
      console.error('[lookup] DB error:', dbError)
      return NextResponse.json({ error: 'DB error' }, { status: 500 })
    }

    if (local) {
      return NextResponse.json({ product: local, source: 'local' })
    }

    // ── 2. All external APIs in PARALLEL — not sequential ─────────────
    // This cuts worst-case time from 9s (3×3s) to ~3s (max of all three)
    console.log(`[lookup] ${validated.barcode} not in DB — querying all APIs in parallel`)

    const [offResult, blResult, upcResult] = await Promise.allSettled([
      fetchFromOpenFoodFacts(validated.barcode),
      fetchFromBarcodeLookup(validated.barcode),
      fetchFromUPCItemDB(validated.barcode),
    ])

    // Pick the best result — prefer OFF (most complete data), then BL, then UPC
    let converted: Record<string, any> | null = null
    let source = ''

    const off = offResult.status === 'fulfilled' ? offResult.value : null
    const bl  = blResult.status  === 'fulfilled' ? blResult.value  : null
    const upc = upcResult.status === 'fulfilled' ? upcResult.value : null

    if (off) {
      converted = convertToProduct(off)
      source = 'openfoodfacts'
      console.log(`[lookup] OFF found: ${off.product_name}`)
    } else if (bl) {
      converted = convertBarcodeLookupToProduct(bl) as any
      source = 'barcodelookup'
      console.log(`[lookup] BarcodeLookup found: ${bl.title}`)
    } else if (upc) {
      converted = convertUPCItemDBToProduct(upc) as any
      source = 'upcitemdb'
      console.log(`[lookup] UPCItemDB found: ${upc.title}`)
    }

    if (!converted) {
      console.log(`[lookup] Not found in any API: ${validated.barcode}`)
      return NextResponse.json(
        { error: 'Product not found', barcode: validated.barcode },
        { status: 404 }
      )
    }

    // ── 3. Save to DB ─────────────────────────────────────────────────
    const saved = await saveProduct(supabase, converted)

    return NextResponse.json({
      product: saved ?? { id: `external-${validated.barcode}`, ...converted },
      source,
      saved: !!saved,
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid barcode', details: error.errors }, { status: 400 })
    }
    console.error('[lookup] error:', error)
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
  }
}