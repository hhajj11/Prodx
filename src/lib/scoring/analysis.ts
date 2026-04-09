// FILE: src/lib/scoring/analysis.ts
// Product analysis engine — generates positives, negatives, neutral findings
// REFACTORED: added user profile awareness, health metric integration

import type { UserHealthProfile } from '@/lib/supabase/queries/user-profile'

export interface ProductAnalysis {
  positives: string[]
  negatives: string[]
  neutral: string[]
}

export function analyzeProduct(
  trustScore: number,
  counterfeitRisk: 'low' | 'medium' | 'high',
  countryData: {
    labor_rights_score: number
    environmental_score: number
    product_safety_standards: number
  } | null,
  product: {
    origin_country: string | null
    brand: string | null
    external_source: string | null
    is_organic?: boolean
    is_vegan?: boolean
    is_halal?: boolean
    is_gluten_free?: boolean
  },
  healthData?: {
    score: number
    grade: string
    processedLevel: string
    sugars: number
    salt: number
    saturated_fat: number
    fiber: number
    proteins: number
    additives_count: number
  } | null,
  userProfile?: UserHealthProfile | null,
): ProductAnalysis {
  const positives: string[] = []
  const negatives: string[] = []
  const neutral: string[] = []

  // ── Trust score ─────────────────────────────────────────────────────
  if (trustScore >= 80) positives.push('High trust score indicates reliable product')
  else if (trustScore >= 60) neutral.push('Moderate trust score - generally reliable')
  else negatives.push('Lower trust score - additional verification recommended')

  // ── Counterfeit risk ────────────────────────────────────────────────
  if (counterfeitRisk === 'low') positives.push('Low counterfeit risk')
  else if (counterfeitRisk === 'medium') neutral.push('Moderate counterfeit risk - verify authenticity')
  else negatives.push('High counterfeit risk - purchase from authorized retailers only')

  // ── Country indicators ──────────────────────────────────────────────
  if (countryData) {
    if (countryData.product_safety_standards >= 90) positives.push('Excellent safety and quality standards')
    else if (countryData.product_safety_standards >= 70) positives.push('Good safety standards')
    else if (countryData.product_safety_standards < 60) negatives.push('Lower safety standards in manufacturing country')

    if (countryData.environmental_score >= 80) positives.push('Strong environmental practices')
    else if (countryData.environmental_score >= 60) neutral.push('Moderate environmental impact')
    else negatives.push('Environmental concerns in production')

    if (countryData.labor_rights_score >= 80) positives.push('Good labor and ethical practices')
    else if (countryData.labor_rights_score >= 60) neutral.push('Acceptable labor practices')
    else negatives.push('Potential ethical sourcing concerns')
  }

  // ── Brand & data source ─────────────────────────────────────────────
  if (product.brand) positives.push('Branded product with traceable manufacturer')
  else neutral.push('Unbranded product')

  if (product.external_source === 'openfoodfacts') positives.push('Product verified through Open Food Facts database')
  if (product.origin_country) positives.push('Clear origin information available')
  else negatives.push('Limited origin information')

  // ── Certifications ──────────────────────────────────────────────────
  if (product.is_organic) positives.push('Certified organic — no synthetic pesticides')
  if (product.is_vegan) positives.push('Certified vegan product')
  if (product.is_halal) positives.push('Halal certified')
  if (product.is_gluten_free) positives.push('Gluten-free certified')

  // ── Health metrics (NEW) ────────────────────────────────────────────
  if (healthData) {
    // Grade
    if (healthData.grade === 'A') positives.push(`Health grade A (score ${healthData.score}/100) — excellent nutritional profile`)
    else if (healthData.grade === 'B') positives.push(`Health grade B (score ${healthData.score}/100) — good nutritional profile`)
    else if (healthData.grade === 'D' || healthData.grade === 'E') negatives.push(`Health grade ${healthData.grade} (score ${healthData.score}/100) — poor nutritional profile`)

    // Specific nutrients
    if (healthData.sugars > 22.5) negatives.push(`Very high sugar content (${healthData.sugars}g/100g)`)
    else if (healthData.sugars <= 5 && healthData.sugars > 0) positives.push(`Low sugar content (${healthData.sugars}g/100g)`)

    if (healthData.salt > 1.5) negatives.push(`High salt content (${healthData.salt}g/100g)`)
    if (healthData.saturated_fat > 5) negatives.push(`High saturated fat (${healthData.saturated_fat}g/100g)`)

    if (healthData.fiber >= 6) positives.push(`High fiber content (${healthData.fiber}g/100g)`)
    if (healthData.proteins >= 10) positives.push(`Good protein content (${healthData.proteins}g/100g)`)

    // Processing
    if (healthData.processedLevel === 'ultra') negatives.push('Ultra-processed product (NOVA 4)')
    else if (healthData.processedLevel === 'minimal') positives.push('Minimally processed product')

    if (healthData.additives_count === 0) positives.push('No food additives detected')
    else if (healthData.additives_count > 5) negatives.push(`High number of additives (${healthData.additives_count})`)
  }

  // ── Profile-aware analysis (NEW) ────────────────────────────────────
  if (userProfile && healthData) {
    if (userProfile.has_diabetes && healthData.sugars > 10) {
      negatives.push('Sugar level is concerning for your diabetes condition')
    }
    if (userProfile.has_hypertension && healthData.salt > 0.6) {
      negatives.push('Salt level warrants caution given your hypertension')
    }
    if (userProfile.goal_weight_loss && healthData.score < 50) {
      negatives.push('Low health score — not ideal for your weight loss goal')
    }
    if (userProfile.goal_muscle && healthData.proteins >= 15) {
      positives.push('Excellent protein content for your muscle building goal')
    }
  }

  return { positives, negatives, neutral }
}