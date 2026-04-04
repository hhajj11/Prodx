// FILE: src/app/api/search/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

/**
 * Fetch product image from Open Food Facts by barcode.
 * Handles both null AND empty string image_url from DB.
 */
async function fetchOFFImage(barcode: string): Promise<string | null> {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=image_front_url,image_url,image_small_url`
    console.log(`[OFF] fetching image for barcode: ${barcode}`)

    const res = await fetch(url, {
      headers: { 'User-Agent': 'ProdX/1.0 (contact@prodx.app)' },
      signal: AbortSignal.timeout(5000), // 5s timeout
    })

    if (!res.ok) {
      console.log(`[OFF] HTTP ${res.status} for ${barcode}`)
      return null
    }

    const data = await res.json()

    if (data.status !== 1 || !data.product) {
      console.log(`[OFF] product not found for ${barcode}`)
      return null
    }

    const img =
      data.product.image_front_url ||
      data.product.image_url ||
      data.product.image_small_url ||
      null

    console.log(`[OFF] image for ${barcode}: ${img ? 'found' : 'none'}`)
    return img
  } catch (err: any) {
    console.log(`[OFF] error for ${barcode}: ${err?.message}`)
    return null
  }
}

/** True when image_url is missing — handles null, undefined, and empty string */
function isMissingImage(url: any): boolean {
  return !url || (typeof url === 'string' && url.trim() === '')
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const rawQuery = (searchParams.get('q') ?? '').trim()
  const category = searchParams.get('category') ?? ''
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)

  if (!rawQuery) {
    return NextResponse.json({ results: [] })
  }

  try {
    const supabase = await createServerSupabaseClient()

    // ── 1. Full-text search ───────────────────────────────────────────
    const tsQuery = rawQuery
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w.replace(/[^\w]/g, ''))
      .filter(Boolean)
      .join(' & ')

    let { data: ftsResults, error: ftsError } = await supabase
      .rpc('search_products_fts', { query: tsQuery, result_limit: limit })

    if (ftsError) {
      console.log('[search] FTS not available, using ILIKE:', ftsError.message)
      ftsResults = null
    }

    // ── 2. ILIKE fallback ─────────────────────────────────────────────
    let products: any[] = ftsResults ?? []

    if (!products.length) {
      let q = supabase
        .from('products')
        .select(`
          id,
          barcode,
          name,
          brand,
          category,
          image_url,
          origin_country,
          price_range,
          product_scores (
            trust_score,
            transparency_score,
            ethical_score,
            environmental_score
          )
        `)
        .or(`name.ilike.%${rawQuery}%,brand.ilike.%${rawQuery}%`)
        .order('name')
        .limit(limit)

      if (category && category !== 'All') {
        q = q.eq('category', category)
      }

      const { data, error } = await q

      if (error) {
        console.error('[search] ILIKE error:', error)
        return NextResponse.json({ error: 'Search failed', results: [] }, { status: 500 })
      }

      products = data ?? []
    }

    console.log(`[search] found ${products.length} products for "${rawQuery}"`)
    console.log(`[search] missing images: ${products.filter(p => isMissingImage(p.image_url)).length}`)

    // ── 3. Enrich images from Open Food Facts ─────────────────────────
    // Process up to 5 at a time to avoid overwhelming OFF
    const enriched: any[] = []

    for (let i = 0; i < products.length; i += 5) {
      const batch = products.slice(i, i + 5)
      const batchResults = await Promise.all(
        batch.map(async (p: any) => {
          if (!isMissingImage(p.image_url)) return p

          const offImage = await fetchOFFImage(p.barcode)
          if (!offImage) return p

          // Persist back to DB (fire-and-forget)
          supabase
            .from('products')
            .update({ image_url: offImage })
            .eq('id', p.id)
            .then(() => console.log(`[search] persisted image for ${p.barcode}`))
            .catch(() => {})

          return { ...p, image_url: offImage }
        })
      )
      enriched.push(...batchResults)
    }

    // ── 4. Shape response ─────────────────────────────────────────────
    const results = enriched.map((p: any) => {
      const scores = Array.isArray(p.product_scores)
        ? p.product_scores[0]
        : p.product_scores

      return {
        id: p.id,
        barcode: p.barcode,
        name: p.name,
        brand: p.brand ?? null,
        category: p.category ?? null,
        image_url: isMissingImage(p.image_url) ? null : p.image_url,
        origin: p.origin_country ?? null,
        price: p.price_range ?? null,
        confidence_score: scores?.trust_score ?? null,
        scores: {
          trust: scores?.trust_score ?? null,
          transparency: scores?.transparency_score ?? null,
          ethical: scores?.ethical_score ?? null,
          environmental: scores?.environmental_score ?? null,
        },
      }
    })

    return NextResponse.json({ results, total: results.length })
  } catch (err) {
    console.error('[search] Unexpected error:', err)
    return NextResponse.json({ error: 'Internal error', results: [] }, { status: 500 })
  }
}