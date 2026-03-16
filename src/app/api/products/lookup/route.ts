// FILE: src/app/api/products/lookup/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { fetchFromOpenFoodFacts, convertToProduct } from '@/lib/external/openfoodfacts'
import { z } from 'zod'

const lookupSchema = z.object({
  barcode: z.string().regex(/^\d{8,13}$/, 'Invalid barcode format'),
})

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const barcode = searchParams.get('barcode')

    // Validate input
    const validated = lookupSchema.parse({ barcode })

    const supabase = await createServerSupabaseClient()

    // Check local database first
    const { data: localProduct, error: dbError } = await supabase
      .from('products')
      .select('*')
      .eq('barcode', validated.barcode)
      .single()

    if (localProduct) {
      return NextResponse.json({
        product: localProduct,
        source: 'local',
      })
    }

    // Try Open Food Facts
    const externalProduct = await fetchFromOpenFoodFacts(validated.barcode)

    if (externalProduct) {
      // Save to database for future lookups
      const convertedProduct = convertToProduct(externalProduct)
      
      const { data: savedProduct, error: insertError } = await supabase
        .from('products')
        .insert(convertedProduct)
        .select()
        .single()

      if (savedProduct) {
        return NextResponse.json({
          product: savedProduct,
          source: 'external',
          saved: true,
        })
      }
    }

    // Product not found
    return NextResponse.json(
      {
        error: 'Product not found',
        barcode: validated.barcode,
      },
      { status: 404 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid barcode', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Product lookup error:', error)
    return NextResponse.json(
      { error: 'Failed to lookup product' },
      { status: 500 }
    )
  }
}