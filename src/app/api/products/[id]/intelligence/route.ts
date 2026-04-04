// FILE: src/app/api/products/[id]/intelligence/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { calculateTrustScore } from '@/server/scoring/trust-score'
import { assessCounterfeitRisk } from '@/server/scoring/counterfeit'
import { assessProductSafety } from '@/server/scoring/safety'
import { analyzeProduct } from '@/server/scoring/analysis'
import { fetchFromOpenFoodFacts, convertToProduct } from '@/lib/external/openfoodfacts'
import { buildSupplyChainRoute } from '@/lib/utils/supply-chain'

function isStale(lastFetchedAt?: string | null, maxAgeHours = 24): boolean {
  if (!lastFetchedAt) return true
  const last = new Date(lastFetchedAt).getTime()
  if (Number.isNaN(last)) return true
  return Date.now() - last > maxAgeHours * 3_600_000
}

function coalesceText<T extends string | null | undefined>(current: T, incoming: T): T {
  if (current && String(current).trim()) return current
  return incoming
}

function coalesceArray<T>(
  current: T[] | null | undefined,
  incoming: T[] | null | undefined
): T[] | null | undefined {
  if (current && current.length > 0) return current
  return incoming
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const supabase = await createServerSupabaseClient()

    // ── 1. Auth user (optional) ─────────────────────────────────────
    const { data: { user } } = await supabase.auth.getUser()

    // ── 2. User profile → country ───────────────────────────────────
    let userCountry: string | null = null
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('country, country_code')
        .eq('id', user.id)
        .single()
      userCountry = profile?.country_code || profile?.country || null
    }

    // ── 3. Fetch product ────────────────────────────────────────────
    const { data: productData, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single()

    if (productError || !productData) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    let product = productData

    // ── 4. Enrich from Open Food Facts if needed ────────────────────
    const shouldRefresh =
      Boolean(product.barcode) &&
      (product.external_source === 'openfoodfacts' ||
        isStale(product.last_fetched_at) ||
        !product.description ||
        !product.image_url ||
        !product.ingredients ||
        product.ingredients?.length === 0)

    if (shouldRefresh) {
      const offProduct = await fetchFromOpenFoodFacts(product.barcode)
      if (offProduct) {
        const converted = convertToProduct(offProduct)
        const merged = {
          ...product,
          name: coalesceText(product.name, converted.name),
          brand: coalesceText(product.brand, converted.brand),
          category: coalesceText(product.category, converted.category),
          image_url: coalesceText(product.image_url, converted.image_url),
          origin_country: coalesceText(product.origin_country, converted.origin_country),
          origin_regions: coalesceArray(product.origin_regions, converted.origin_regions),
          manufacturing_country: coalesceText(
            product.manufacturing_country,
            converted.manufacturing_country
          ),
          external_id: coalesceText(product.external_id, converted.external_id),
          external_source: product.external_source || converted.external_source,
          external_data: converted.external_data,
          description: coalesceText(product.description, converted.description),
          ingredients: coalesceArray(product.ingredients, converted.ingredients),
          allergens: coalesceArray(product.allergens, converted.allergens),
          certifications: coalesceArray(product.certifications, converted.certifications),
          weight: product.weight ?? converted.weight,
          weight_unit: coalesceText(product.weight_unit, converted.weight_unit),
          volume: product.volume ?? converted.volume,
          volume_unit: coalesceText(product.volume_unit, converted.volume_unit),
          storage_instructions: coalesceText(
            product.storage_instructions,
            converted.storage_instructions
          ),
          usage_instructions: coalesceText(
            product.usage_instructions,
            converted.usage_instructions
          ),
          warnings: coalesceText(product.warnings, converted.warnings),
          is_organic: product.is_organic ?? converted.is_organic,
          is_vegan: product.is_vegan ?? converted.is_vegan,
          is_halal: product.is_halal ?? converted.is_halal,
          is_kosher: product.is_kosher ?? converted.is_kosher,
          external_url: coalesceText(product.external_url, converted.external_url),
          last_fetched_at: converted.last_fetched_at,
        }
        product = merged

        // Persist enriched data (fire-and-forget)
        supabase.from('products').update({
          name: merged.name, brand: merged.brand, category: merged.category,
          image_url: merged.image_url, origin_country: merged.origin_country,
          origin_regions: merged.origin_regions,
          manufacturing_country: merged.manufacturing_country,
          external_id: merged.external_id, external_source: merged.external_source,
          external_data: merged.external_data, description: merged.description,
          ingredients: merged.ingredients, allergens: merged.allergens,
          certifications: merged.certifications, weight: merged.weight,
          weight_unit: merged.weight_unit, volume: merged.volume,
          volume_unit: merged.volume_unit,
          storage_instructions: merged.storage_instructions,
          usage_instructions: merged.usage_instructions, warnings: merged.warnings,
          is_organic: merged.is_organic, is_vegan: merged.is_vegan,
          is_halal: merged.is_halal, is_kosher: merged.is_kosher,
          external_url: merged.external_url, last_fetched_at: merged.last_fetched_at,
        }).eq('id', id).then(() => {})
      }
    }

    // ── 5. Country indicators ───────────────────────────────────────
    let countryData = null
    if (product.origin_country) {
      const { data } = await supabase
        .from('country_indicators')
        .select('*')
        .eq('country_code', product.origin_country)
        .single()
      countryData = data
    }

    // ── 6. Scores ───────────────────────────────────────────────────
    const trustScoreData = calculateTrustScore(product, countryData)
    const counterfeitAssessment = assessCounterfeitRisk(
      product,
      countryData?.counterfeit_risk ?? null
    )
    const safetyAssessment = assessProductSafety(product)
    const analysis = analyzeProduct(
      trustScoreData.total,
      counterfeitAssessment.risk,
      countryData,
      product
    )

    // ── 7. Alternatives ─────────────────────────────────────────────
    const { data: alternatives } = await supabase
      .from('product_alternatives')
      .select('*, alternative_product:alternative_product_id(*)')
      .eq('product_id', id)
      .limit(3)

    // ── 8. Supply chain waypoints ───────────────────────────────────
    const { data: dbWaypoints } = await supabase
      .from('supply_chain_waypoints')
      .select('*')
      .eq('product_id', id)
      .order('step', { ascending: true })

    const supplyChainRoute = buildSupplyChainRoute({
      origin_country: product.origin_country,
      manufacturing_country: product.manufacturing_country,
      user_country: userCountry,
      dbWaypoints: dbWaypoints || [],
    })

    // ── 9. Response ─────────────────────────────────────────────────
    return NextResponse.json({
      product,
      country_data: countryData,
      trust_score: trustScoreData,
      counterfeit: counterfeitAssessment,
      safety: safetyAssessment,
      analysis,
      alternatives: alternatives || [],
      supply_chain: supplyChainRoute,
      user_country: userCountry,
    })
  } catch (error) {
    console.error('Intelligence API error:', error)
    return NextResponse.json({ error: 'Failed to generate intelligence' }, { status: 500 })
  }
}