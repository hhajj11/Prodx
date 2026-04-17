// FILE: src/app/api/products/[id]/intelligence/route.ts
// v3 — adds barcode fallback:
//      if no product matches `id` as a UUID, retry lookup by `barcode` column.
//      This makes the route tolerant of callers that pass a barcode instead of a UUID.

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

function fromExternal<T>(externalData: unknown, key: string): T | null {
  if (!externalData || typeof externalData !== 'object') return null
  return (externalData as Record<string, unknown>)[key] as T ?? null
}

function extractCountriesSoldFromTags(tags: unknown): string[] | null {
  if (!Array.isArray(tags) || tags.length === 0) return null

  const CODE_TO_NAME: Record<string, string> = {
    AF:'Afghanistan',AL:'Albania',DZ:'Algeria',AR:'Argentina',AU:'Australia',
    AT:'Austria',BE:'Belgium',BR:'Brazil',CA:'Canada',CL:'Chile',CN:'China',
    CO:'Colombia',DK:'Denmark',EG:'Egypt',FI:'Finland',FR:'France',DE:'Germany',
    GH:'Ghana',GR:'Greece',HU:'Hungary',IN:'India',ID:'Indonesia',IE:'Ireland',
    IL:'Israel',IT:'Italy',JP:'Japan',JO:'Jordan',KE:'Kenya',KW:'Kuwait',
    LB:'Lebanon',MY:'Malaysia',MA:'Morocco',MX:'Mexico',NL:'Netherlands',
    NZ:'New Zealand',NG:'Nigeria',NO:'Norway',OM:'Oman',PK:'Pakistan',PE:'Peru',
    PH:'Philippines',PL:'Poland',PT:'Portugal',QA:'Qatar',RO:'Romania',
    RU:'Russia',SA:'Saudi Arabia',SN:'Senegal',ZA:'South Africa',ES:'Spain',
    SE:'Sweden',CH:'Switzerland',TH:'Thailand',TN:'Tunisia',TR:'Turkey',
    AE:'United Arab Emirates',GB:'United Kingdom',US:'United States',VN:'Vietnam',
  }

  const NAME_TO_CODE: Record<string, string> = {
    france:'FR',germany:'DE',spain:'ES',italy:'IT',morocco:'MA',portugal:'PT',
    belgium:'BE','united kingdom':'GB','united states':'US','great britain':'GB',
    netherlands:'NL',switzerland:'CH',austria:'AT',sweden:'SE',denmark:'DK',
    norway:'NO',finland:'FI',poland:'PL',russia:'RU',china:'CN',japan:'JP',
    india:'IN',brazil:'BR',canada:'CA',mexico:'MX','saudi arabia':'SA',
    'united arab emirates':'AE',egypt:'EG',turkey:'TR',australia:'AU',
  }

  const names: string[] = []
  for (const raw of tags) {
    if (typeof raw !== 'string') continue
    const stripped = raw.replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim().toLowerCase()

    if (/^[a-z]{2}$/.test(stripped)) {
      const name = CODE_TO_NAME[stripped.toUpperCase()]
      if (name) { names.push(name); continue }
    }
    const code = NAME_TO_CODE[stripped]
    if (code) {
      const name = CODE_TO_NAME[code]
      if (name) { names.push(name); continue }
    }
    const label = stripped.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    names.push(label)
  }

  const unique = [...new Set(names.filter(Boolean))]
  return unique.length ? unique : null
}

/** True if the string looks like a UUID (any version). */
function looksLikeUUID(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const supabase = await createServerSupabaseClient()

    console.log(`[intelligence] GET id=${id}`)

    // ── 1. Auth user (optional) ─────────────────────────────────────
    const { data: { user } } = await supabase.auth.getUser()

    // ── 2. User profile → country + health context ──────────────────
    let userCountry: string | null = null
    let userProfile: Record<string, unknown> | null = null

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      userCountry = profile?.country_code || profile?.country || null
      userProfile = profile ?? null
    }

    // ── 3. Fetch product — UUID first, then barcode fallback ────────
    let productData: Record<string, unknown> | null = null

    if (looksLikeUUID(id)) {
      // Primary path: look up by primary key
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (error) console.error('[intelligence] UUID lookup error:', error)
      productData = data ?? null
    }

    if (!productData) {
      // Fallback path: treat `id` as a barcode (handles old scan links and direct barcode navigation)
      console.warn(`[intelligence] UUID lookup miss for id=${id}, trying barcode fallback`)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('barcode', id)
        .maybeSingle()

      if (error) console.error('[intelligence] barcode fallback error:', error)
      productData = data ?? null
    }

    if (!productData) {
      console.warn(`[intelligence] product not found for id=${id}`)
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    let product = productData

    // ── 4. Enrich from Open Food Facts if needed ────────────────────
    const shouldRefresh =
      Boolean(product.barcode) &&
      (product.external_source === 'openfoodfacts' ||
        isStale(product.last_fetched_at as string | null) ||
        !product.description ||
        !product.image_url ||
        !product.ingredients ||
        (product.ingredients as unknown[])?.length === 0)

    let offProduct = null

    if (shouldRefresh) {
      offProduct = await fetchFromOpenFoodFacts(product.barcode as string)
      if (offProduct) {
        const converted = convertToProduct(offProduct)
        const merged = {
          ...product,
          name: coalesceText(product.name as string, converted.name),
          brand: coalesceText(product.brand as string, converted.brand),
          category: coalesceText(product.category as string, converted.category),
          image_url: coalesceText(product.image_url as string, converted.image_url),
          origin_country: coalesceText(product.origin_country as string, converted.origin_country),
          origin_regions: coalesceArray(product.origin_regions as unknown[], converted.origin_regions),
          manufacturing_country: coalesceText(
            product.manufacturing_country as string,
            converted.manufacturing_country
          ),
          external_id: coalesceText(product.external_id as string, converted.external_id),
          external_source: product.external_source || converted.external_source,
          external_data: converted.external_data,
          description: coalesceText(product.description as string, converted.description),
          ingredients: coalesceArray(product.ingredients as unknown[], converted.ingredients),
          allergens: coalesceArray(product.allergens as unknown[], converted.allergens),
          certifications: coalesceArray(product.certifications as unknown[], converted.certifications),
          weight: product.weight ?? converted.weight,
          weight_unit: coalesceText(product.weight_unit as string, converted.weight_unit),
          volume: product.volume ?? converted.volume,
          volume_unit: coalesceText(product.volume_unit as string, converted.volume_unit),
          storage_instructions: coalesceText(
            product.storage_instructions as string,
            converted.storage_instructions
          ),
          usage_instructions: coalesceText(
            product.usage_instructions as string,
            converted.usage_instructions
          ),
          warnings: coalesceText(product.warnings as string, converted.warnings),
          is_organic: product.is_organic ?? converted.is_organic,
          is_vegan: product.is_vegan ?? converted.is_vegan,
          is_halal: product.is_halal ?? converted.is_halal,
          is_kosher: product.is_kosher ?? converted.is_kosher,
          external_url: coalesceText(product.external_url as string, converted.external_url),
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
        }).eq('id', product.id as string).then(() => {})
      }
    }

    // ── 5. Extract extra OFF fields ─────────────────────────────────
    const extData = product.external_data

    const nutriscore_grade =
      offProduct?.nutriscore_grade ??
      fromExternal<string>(extData, 'nutriscore_grade')

    const nutriscore_score =
      offProduct?.nutriscore_score ??
      fromExternal<number>(extData, 'nutriscore_score')

    const ecoscore_grade =
      offProduct?.ecoscore_grade ??
      fromExternal<string>(extData, 'ecoscore_grade')

    const nova_group =
      offProduct?.nova_group ??
      fromExternal<number>(extData, 'nova_group')

    const countries_sold = extractCountriesSoldFromTags(
      offProduct?.countries_tags ??
      fromExternal<unknown[]>(extData, 'countries_tags')
    )

    const transformation_country: string | null =
      offProduct?.manufacturing_places ??
      fromExternal<string>(extData, 'manufacturing_places') ??
      null

    // ── 6. Country indicators ───────────────────────────────────────
    let countryData = null
    if (product.origin_country) {
      const { data } = await supabase
        .from('country_indicators')
        .select('*')
        .eq('country_code', product.origin_country)
        .single()
      countryData = data
    }

    // ── 7. Environmental data ───────────────────────────────────────
    let envData: {
      estimated_co2: number | null
      transport_distance_km: number | null
      impact_score: number | null
      methodology: string | null
    } | null = null

    const { data: envRow } = await supabase
      .from('product_environmental')
      .select('estimated_co2, transport_distance_km, impact_score, methodology')
      .eq('product_id', product.id)
      .single()

    if (envRow) envData = envRow

    // ── 8. Scores ───────────────────────────────────────────────────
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

    // ── 9. Alternatives ─────────────────────────────────────────────
    const { data: alternatives } = await supabase
      .from('product_alternatives')
      .select('*, alternative_product:alternative_product_id(*)')
      .eq('product_id', product.id)
      .limit(3)

    // ── 10. Supply chain waypoints ──────────────────────────────────
    const { data: dbWaypoints } = await supabase
      .from('supply_chain_waypoints')
      .select('*')
      .eq('product_id', product.id)
      .order('step', { ascending: true })

    const supplyChainRoute = buildSupplyChainRoute({
      origin_country: product.origin_country as string,
      manufacturing_country: product.manufacturing_country as string,
      user_country: userCountry,
      dbWaypoints: dbWaypoints || [],
    })

    // ── 11. Compose enriched product object ─────────────────────────
    const enrichedProduct = {
      ...product,
      nutriscore_grade: nutriscore_grade ?? null,
      nutriscore_score: nutriscore_score ?? null,
      ecoscore_grade: ecoscore_grade ?? null,
      nova_group: nova_group ?? null,
      countries_sold: countries_sold ?? null,
      transformation_country: transformation_country ?? null,
      estimated_co2: envData?.estimated_co2 ?? null,
      transport_distance_km: envData?.transport_distance_km ?? null,
      environmental_impact_score: envData?.impact_score ?? null,
      environmental_methodology: envData?.methodology ?? null,
    }

    // ── 12. Response ────────────────────────────────────────────────
    return NextResponse.json({
      product: enrichedProduct,
      country_data: countryData,
      trust_score: trustScoreData,
      counterfeit: counterfeitAssessment,
      safety: safetyAssessment,
      analysis,
      alternatives: alternatives || [],
      supply_chain: supplyChainRoute,
      user_country: userCountry,
      user_profile: userProfile,
    })
  } catch (error) {
    console.error('[intelligence] unexpected error:', error)
    return NextResponse.json({ error: 'Failed to generate intelligence' }, { status: 500 })
  }
}