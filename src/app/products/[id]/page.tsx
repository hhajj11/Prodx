// FILE: src/app/products/[id]/page.tsx
// v3 — barcode fallback: if [id] is not a UUID, try looking up by barcode
import { notFound } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { calculateTrustScore } from '@/lib/scoring/trust-score'
import { assessCounterfeitRisk } from '@/lib/scoring/counterfeit'
import { assessProductSafety } from '@/lib/scoring/safety'
import { analyzeProduct } from '@/lib/scoring/analysis'
import { buildSupplyChainRoute } from '@/lib/utils/supply-chain'
import { classifyIngredients, getIngredientStats } from '@/lib/analysis/ingredients'
import { computeHealthMetrics, type NutritionFacts } from '@/lib/analysis/health'
import { assessSuitability } from '@/lib/analysis/suitability'
import type { AIInsightsPayload, UserHealthProfile } from '@/app/api/ai-insights/route'
import { ProductPageClient } from '@/components/product/product-page-client'

interface PageProps { params: Promise<{ id: string }> }

const COUNTRY: Record<string, string> = {
  MA:'Morocco',US:'United States',FR:'France',DE:'Germany',GB:'United Kingdom',
  IT:'Italy',ES:'Spain',CN:'China',JP:'Japan',NL:'Netherlands',BE:'Belgium',
  CH:'Switzerland',CA:'Canada',AU:'Australia',IN:'India',KR:'South Korea',
  BR:'Brazil',SA:'Saudi Arabia',AE:'UAE',TH:'Thailand',MY:'Malaysia',
  SG:'Singapore',EG:'Egypt',TR:'Turkey',PL:'Poland',PT:'Portugal',MX:'Mexico',ZA:'South Africa',
}
const cname = (c: string) => COUNTRY[c] || c

interface OFFData { image: string|null; nutrition: NutritionFacts|null; additives: string[] }
type Verdict = 'avoid' | 'caution' | 'good'

async function fetchOFFData(barcode: string): Promise<OFFData> {
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=image_front_url,image_url,nutriments,additives_tags`,
      { headers: { 'User-Agent': 'ProdX/1.0' }, signal: AbortSignal.timeout(6000) }
    )
    if (!res.ok) return { image: null, nutrition: null, additives: [] }
    const data = await res.json()
    if (data.status !== 1 || !data.product) return { image: null, nutrition: null, additives: [] }
    const p = data.product; const nm = p.nutriments ?? {}
    const kcal = nm['energy-kcal_100g'] ?? (nm.energy_100g ? Math.round(nm.energy_100g / 4.184) : undefined)
    const nutr: NutritionFacts = {
      energy_kcal: kcal, fat: nm.fat_100g, saturated_fat: nm['saturated-fat_100g'],
      sugars: nm.sugars_100g, salt: nm.salt_100g, sodium: nm.sodium_100g,
      fiber: nm.fiber_100g, proteins: nm.proteins_100g, carbohydrates: nm.carbohydrates_100g,
    }
    Object.keys(nutr).forEach(k => { if ((nutr as any)[k] === undefined) delete (nutr as any)[k] })
    return {
      image: p.image_front_url || p.image_url || null,
      nutrition: Object.keys(nutr).length > 0 ? nutr : null,
      additives: Array.isArray(p.additives_tags) ? p.additives_tags : [],
    }
  } catch { return { image: null, nutrition: null, additives: [] } }
}

function parseAdditives(tags: string[]): string[] {
  return tags.map(t => { const m = t.match(/en:e(\d{3,4}[a-z]?)/i); return m ? `E${m[1].toUpperCase()}` : null }).filter(Boolean) as string[]
}

async function recordScan(supabase: any, userId: string, productId: string, barcode: string, trustScore: number, counterfeitRisk: string) {
  try { await supabase.from('scan_history').insert({ user_id: userId, product_id: productId, barcode, scanned_at: new Date().toISOString(), scan_method: 'page_view', trust_score: trustScore, counterfeit_risk: counterfeitRisk }) } catch {}
}

/** True if the string looks like a Supabase UUID. */
function isUUID(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
}

/** True if the string looks like a barcode (8–13 digits). */
function isBarcode(s: string): boolean {
  return /^\d{8,13}$/.test(s)
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  // ── Resolve product: UUID first, then barcode fallback ──────────────────────
  let product: any = null
  let resolvedId = id // the UUID we'll use for downstream queries

  if (isUUID(id)) {
    // Normal path: navigate with a real UUID
    console.log(`[ProductPage] id=${id} looks like UUID, doing direct lookup`)
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single()
    if (!error && data) product = data
  }

  if (!product && isBarcode(id)) {
    // Fallback path: id is a raw barcode (e.g. scan error path or old link)
    console.log(`[ProductPage] id=${id} looks like barcode, trying barcode lookup`)
    const { data, error } = await supabase.from('products').select('*').eq('barcode', id).single()
    if (!error && data) {
      product = data
      resolvedId = data.id
      console.log(`[ProductPage] barcode=${id} resolved to product id=${resolvedId}`)
    }
  }

  if (!product) {
    console.warn(`[ProductPage] product not found for id=${id}`)
    notFound()
  }

  const needsImg = !product.image_url || (product.image_url as string).trim() === ''
  let offData: OFFData = { image: null, nutrition: null, additives: [] }
  if (product.barcode && (needsImg || !(product as any).nutrition_facts)) {
    offData = await fetchOFFData(product.barcode)
    if (offData.image && needsImg) void (async () => { try { await supabase.from('products').update({ image_url: offData.image }).eq('id', resolvedId) } catch {} })()
  }

  const imageUrl = needsImg ? offData.image : product.image_url
  const nutrition: NutritionFacts = ((product as any).nutrition_facts ?? offData.nutrition) ?? {}
  const offAdditives = parseAdditives(offData.additives)
  const rawIng: string[] = product.ingredients ?? []

  const ingAnalysis = classifyIngredients(rawIng)
  const ingStats = getIngredientStats(ingAnalysis)
  const HIGH_E = ['E102','E110','E123','E124','E127','E129','E211','E249','E250','E320','E321']
  const allHighRisk = [...new Set([...offAdditives.filter(e => HIGH_E.includes(e)), ...ingAnalysis.filter(a => a.risk === 'high' && a.eNumber).map(a => a.eNumber!)])]
  const totalAdditives = Math.max(ingStats.additives, offAdditives.length)

  let userCountry: string | null = null, userCountryDisplay: string | null = null
  let userHealthProfile: UserHealthProfile | null = null, profileCompleted = false

  if (user) {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    userCountry = prof?.country_code || prof?.country || null
    userCountryDisplay = prof?.country || null
    profileCompleted = prof?.health_completed ?? false
    if (prof) {
      userHealthProfile = {
        age: prof.age, has_diabetes: prof.has_diabetes, has_hypertension: prof.has_hypertension,
        has_heart_disease: prof.has_heart_disease, is_pregnant: prof.is_pregnant,
        allergy_gluten: prof.allergy_gluten, allergy_lactose: prof.allergy_lactose,
        allergy_nuts: prof.allergy_nuts, allergy_eggs: prof.allergy_eggs,
        allergy_soy: prof.allergy_soy, allergy_shellfish: prof.allergy_shellfish,
        diet_vegan: prof.diet_vegan, diet_vegetarian: prof.diet_vegetarian,
        diet_halal: prof.diet_halal, diet_kosher: prof.diet_kosher, diet_keto: prof.diet_keto,
        goal_weight_loss: prof.goal_weight_loss, goal_muscle: prof.goal_muscle,
        goal_heart_health: prof.goal_heart_health, goal_diabetes_mgmt: prof.goal_diabetes_mgmt,
        goal_general: prof.goal_general,
      }
    }
  }

  const health = computeHealthMetrics(nutrition, totalAdditives, userHealthProfile as any)
  const suit = assessSuitability({
    ingredients: rawIng, allergens: product.allergens ?? [],
    is_gluten_free: (product as any).is_gluten_free ?? false,
    is_vegan: product.is_vegan ?? false, is_halal: product.is_halal ?? false, is_kosher: product.is_kosher ?? false,
    high_risk_additives: allHighRisk, additives_count: totalAdditives, sugars: nutrition.sugars,
  }, userHealthProfile as any)

  let country_data: any = null
  if (product.origin_country) {
    const { data } = await supabase.from('country_indicators').select('*').eq('country_code', product.origin_country).single()
    country_data = data
  }

  const trust = calculateTrustScore(
    { origin_country: product.origin_country, manufacturing_country: product.manufacturing_country, brand: product.brand, category: product.category, external_source: product.external_source },
    country_data,
  )
  const cfeit = assessCounterfeitRisk(
    { origin_country: product.origin_country, manufacturing_country: product.manufacturing_country, brand: product.brand, external_source: product.external_source },
    country_data?.counterfeit_risk ?? null,
  )
  const safety = assessProductSafety({ name: product.name, category: product.category, brand: product.brand })
  const analysis = analyzeProduct(
    trust.total, cfeit.risk,
    country_data ? { labor_rights_score: country_data.labor_rights_score, environmental_score: country_data.environmental_score, product_safety_standards: country_data.product_safety_standards } : null,
    { origin_country: product.origin_country, brand: product.brand, external_source: product.external_source, is_organic: product.is_organic, is_vegan: product.is_vegan, is_halal: product.is_halal, is_gluten_free: (product as any).is_gluten_free },
    health.hasData ? { score: health.score, grade: health.grade, processedLevel: health.processedLevel, sugars: nutrition.sugars ?? 0, salt: nutrition.salt ?? 0, saturated_fat: nutrition.saturated_fat ?? 0, fiber: nutrition.fiber ?? 0, proteins: nutrition.proteins ?? 0, additives_count: totalAdditives } : null,
    userHealthProfile as any,
  )

  // Use resolvedId (UUID) for all DB relations queries
  const { data: altData } = await supabase.from('product_alternatives').select(`id,reason,score_improvement,alternative_product:alternative_product_id(id,name,brand,image_url,barcode)`).eq('product_id', resolvedId).limit(6)
  const alternatives = (altData || []).map((a: any) => ({ id: a.id, reason: a.reason, score_improvement: a.score_improvement, alternative_product: Array.isArray(a.alternative_product) ? a.alternative_product[0] : a.alternative_product }))

  let isFav = false
  if (user) { const { data: fav } = await supabase.from('favourites').select('id').eq('user_id', user.id).eq('product_id', resolvedId).single(); isFav = !!fav }

  const { data: dbWp } = await supabase.from('supply_chain_nodes').select('*').eq('product_id', resolvedId).order('step', { ascending: true })
  const supplyChain = buildSupplyChainRoute({ origin_country: product.origin_country, manufacturing_country: product.manufacturing_country, user_country: userCountry, dbWaypoints: dbWp || [] })

  const aiPayload: AIInsightsPayload = {
    name: product.name, brand: product.brand, category: product.category, origin_country: product.origin_country,
    ingredients: rawIng.slice(0, 15), allergens: product.allergens ?? [], is_organic: product.is_organic ?? false,
    trust_score: trust.total, health_score: health.score, health_grade: health.grade,
    additives_count: totalAdditives, high_risk_additives: allHighRisk, processed_level: health.processedLevel,
    nutrition: Object.fromEntries(Object.entries(nutrition).filter(([, v]) => v !== undefined)) as Record<string, number>,
    user_profile: userHealthProfile,
  }

  if (user) void recordScan(supabase, user.id, resolvedId, product.barcode, trust.total, cfeit.risk)

  // Compute personal verdict (rule-based, NOT AI)
  const personalVerdict: Verdict = suit.some(s => s.relevantToUser && s.status === 'avoid') ? 'avoid'
    : suit.some(s => s.relevantToUser && s.status === 'caution') ? 'caution'
    : health.score < 35 ? 'caution'
    : 'good'

  const confidenceLevel = Math.min(95, 40 + [product.origin_country, product.brand, product.external_source, rawIng.length > 0, Object.values(nutrition).some(v => v !== undefined)].filter(Boolean).length * 12)

  // Top reasons (rule-based)
  const topReasons: { text: string; type: 'danger' | 'warning' | 'good'; source: 'verified' | 'rule' | 'estimated' }[] = []
  const userSuitRelevant = suit.filter(s => s.relevantToUser)
  userSuitRelevant.filter(s => s.status === 'avoid').forEach(s => topReasons.push({ text: s.reason, type: 'danger', source: 'rule' }))
  userSuitRelevant.filter(s => s.status === 'caution').forEach(s => topReasons.push({ text: s.reason, type: 'warning', source: 'rule' }))
  if (allHighRisk.length > 0) topReasons.push({ text: `Contains ${allHighRisk.length} high-risk additive${allHighRisk.length > 1 ? 's' : ''}: ${allHighRisk.slice(0, 3).join(', ')}`, type: 'danger', source: 'verified' })
  if ((nutrition.sugars ?? 0) > 22.5) topReasons.push({ text: `Very high sugar: ${(nutrition.sugars ?? 0).toFixed(1)}g per 100g`, type: 'danger', source: 'verified' })
  if (health.processedLevel === 'ultra') topReasons.push({ text: 'Ultra-processed product (NOVA Group 4)', type: 'warning', source: 'rule' })
  if (health.score >= 75 && topReasons.length === 0) topReasons.push({ text: 'Good nutritional profile with no major concerns', type: 'good', source: 'rule' })
  if (topReasons.length === 0) topReasons.push({ text: 'No personalised concerns — review details below', type: 'good', source: 'estimated' })

  // Serializable props for client
  const clientProps = {
    productId: resolvedId,  // always a UUID, even if [id] param was a barcode
    product: {
      name: product.name, brand: product.brand, category: product.category,
      barcode: product.barcode, image_url: imageUrl,
      origin_country: product.origin_country, manufacturing_country: product.manufacturing_country,
      description: product.description, allergens: product.allergens ?? [],
      certifications: product.certifications ?? [],
      is_organic: product.is_organic ?? false, is_vegan: product.is_vegan ?? false,
      is_halal: product.is_halal ?? false, is_kosher: product.is_kosher ?? false,
      is_gluten_free: (product as any).is_gluten_free ?? false,
      weight: product.weight, weight_unit: product.weight_unit,
      volume: product.volume, volume_unit: product.volume_unit,
      price_range: product.price_range, shelf_life_days: product.shelf_life_days,
      storage_instructions: product.storage_instructions, usage_instructions: product.usage_instructions,
      warnings: product.warnings, age_restriction: product.age_restriction,
      external_source: product.external_source, external_url: product.external_url,
    },
    health: {
      score: health.score, grade: health.grade, gradeBg: health.gradeBg, gradeLabel: health.gradeLabel,
      metrics: health.metrics, processedLevel: health.processedLevel, processLabel: health.processLabel,
      processColor: health.processColor, hasData: health.hasData,
      profileAdjusted: health.profileAdjusted, profileWarnings: health.profileWarnings,
    },
    trust, cfeit, safety, analysis,
    suit: suit.map(s => ({ ...s })),
    ingAnalysis: ingAnalysis.map(a => ({ name: a.name, risk: a.risk, role: a.role, healthImpact: a.healthImpact, isAdditive: a.isAdditive, eNumber: a.eNumber })),
    ingStats,
    nutrition: Object.fromEntries(Object.entries(nutrition).filter(([, v]) => v !== undefined)) as Record<string, number>,
    totalAdditives,
    allHighRisk,
    alternatives,
    supplyChain,
    aiPayload,
    isFav,
    isLoggedIn: !!user,
    profileCompleted,
    userHealthProfile,
    userCountryDisplay,
    countryData: country_data ? {
      country_name: country_data.country_name,
      labor_rights_score: country_data.labor_rights_score,
      environmental_score: country_data.environmental_score,
      product_safety_standards: country_data.product_safety_standards,
      counterfeit_risk: country_data.counterfeit_risk,
    } : null,
    personalVerdict,
    confidenceLevel,
    topReasons,
    cname: product.origin_country ? cname(product.origin_country) : null,
    mcname: product.manufacturing_country ? cname(product.manufacturing_country) : null,
  }

  return <ProductPageClient {...clientProps} />
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()

  // Also support barcode in metadata lookup
  let product: any = null
  if (isUUID(id)) {
    const { data } = await supabase.from('products').select('name,brand').eq('id', id).single()
    product = data
  } else if (isBarcode(id)) {
    const { data } = await supabase.from('products').select('name,brand').eq('barcode', id).single()
    product = data
  }

  return {
    title: product ? `${product.name}${product.brand ? ` by ${product.brand}` : ''} | ProdX` : 'Product | ProdX',
    description: 'Personalised product intelligence — health analysis, trust score, ingredient breakdown & AI insights.',
  }
}