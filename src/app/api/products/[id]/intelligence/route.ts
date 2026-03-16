// FILE: src/app/api/products/[id]/intelligence/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { calculateTrustScore } from '@/server/scoring/trust-score'
import { assessCounterfeitRisk } from '@/server/scoring/counterfeit'
import { assessProductSafety } from '@/server/scoring/safety'
import { analyzeProduct } from '@/server/scoring/analysis'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }  // FIXED: params is now Promise
) {
  try {
    const { id } = await context.params  // FIXED: await the params
    const supabase = await createServerSupabaseClient()

    // Get product
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single()

    if (productError || !product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Get country indicators
    let countryData = null
    if (product.origin_country) {
      const { data } = await supabase
        .from('country_indicators')
        .select('*')
        .eq('country_code', product.origin_country)
        .single()
      
      countryData = data
    }

    // Calculate scores and assessments
    const trustScoreData = calculateTrustScore(product, countryData)
    
    const counterfeitAssessment = assessCounterfeitRisk(
      product,
      countryData?.counterfeit_risk || null
    )

    const safetyAssessment = assessProductSafety(product)

    const analysis = analyzeProduct(
      trustScoreData.total,
      counterfeitAssessment.risk,
      countryData,
      product
    )

    // Get alternatives
    const { data: alternatives } = await supabase
      .from('product_alternatives')
      .select('*, alternative_product:alternative_product_id(*)')
      .eq('product_id', id)
      .limit(3)

    return NextResponse.json({
      product,
      country_data: countryData,
      trust_score: trustScoreData,
      counterfeit: counterfeitAssessment,
      safety: safetyAssessment,
      analysis,
      alternatives: alternatives || [],
    })
  } catch (error) {
    console.error('Intelligence API error:', error)
    return NextResponse.json(
      { error: 'Failed to generate intelligence' },
      { status: 500 }
    )
  }
}