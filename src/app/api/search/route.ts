// FILE: src/app/api/search/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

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

    // ── 1. Full-text search (preferred) ──────────────────────────────
    const tsQuery = rawQuery
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w.replace(/[^\w]/g, ''))
      .filter(Boolean)
      .join(' & ')

    let { data: ftsResults, error: ftsError } = await supabase
      .rpc('search_products_fts', { query: tsQuery, result_limit: limit })

    if (ftsError) ftsResults = null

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

    // ── 3. Shape response — images come from DB ───────────────────────
    const results = products.map((p: any) => {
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