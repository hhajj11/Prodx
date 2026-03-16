// FILE: src/app/api/search/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { calculateOverallScore, normalizeQuery } from '@/lib/utils/search'
import { searchOpenFoodFacts, convertToProduct } from '@/lib/external/openfoodfacts'
import { z } from 'zod'

const searchSchema = z.object({
  q: z.string().min(1).max(200),
  limit: z.coerce.number().min(1).max(50).default(10),
  includeExternal: z.coerce.boolean().default(true),
})

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('q')
    const limit = searchParams.get('limit')
    const includeExternal = searchParams.get('includeExternal')

    // Validate input
    const validated = searchSchema.parse({
      q: query,
      limit,
      includeExternal,
    })

    const normalizedQuery = normalizeQuery(validated.q)

    // Search local database first
    const supabase = await createServerSupabaseClient()
    
    // Full-text search using PostgreSQL
    const { data: products, error } = await supabase
      .from('products')
      .select('*')
      .or(`name.ilike.%${validated.q}%,brand.ilike.%${validated.q}%,barcode.ilike.%${validated.q}%`)
      .limit(validated.limit)

    if (error) {
      console.error('Database search error:', error)
      return NextResponse.json(
        { error: 'Search failed' },
        { status: 500 }
      )
    }

    // Calculate confidence scores
    const scoredProducts = products.map((product) => ({
      ...product,
      confidence_score: calculateOverallScore(validated.q, product),
    }))

    // Sort by confidence score
    scoredProducts.sort((a, b) => b.confidence_score - a.confidence_score)

    // If we have good results (score > 70), return them
    const goodResults = scoredProducts.filter(p => p.confidence_score > 70)
    
    if (goodResults.length >= 3 || !validated.includeExternal) {
      return NextResponse.json({
        results: scoredProducts,
        source: 'local',
        query: validated.q,
        total: scoredProducts.length,
      })
    }

    // Search Open Food Facts if local results are insufficient
    try {
      const externalProducts = await searchOpenFoodFacts(validated.q, 1, 5)
      
      // Convert and add confidence scores
      const convertedExternal = externalProducts.map((offProduct) => {
        const converted = convertToProduct(offProduct)
        return {
          ...converted,
          id: `external-${offProduct.code}`,
          confidence_score: calculateOverallScore(validated.q, {
            ...converted,
            id: '',
            created_at: '',
            updated_at: '',
            last_fetched_at: null,
            origin_regions: null,
          }),
          external: true,
        }
      })

      // Merge results
      const allResults = [...scoredProducts, ...convertedExternal]
        .sort((a, b) => b.confidence_score - a.confidence_score)
        .slice(0, validated.limit)

      return NextResponse.json({
        results: allResults,
        source: 'mixed',
        query: validated.q,
        total: allResults.length,
      })
    } catch (externalError) {
      console.error('External search error:', externalError)
      // Return local results only if external search fails
      return NextResponse.json({
        results: scoredProducts,
        source: 'local',
        query: validated.q,
        total: scoredProducts.length,
      })
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid search parameters', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}