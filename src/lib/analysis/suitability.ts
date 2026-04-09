// FILE: src/lib/analysis/suitability.ts
// Suitability assessment engine — checks product against dietary/health profiles
// REFACTORED: added user-profile-aware filtering and priority ordering

import type { UserHealthProfile } from '@/lib/supabase/queries/user-profile'

export type SuitabilityStatus = 'safe' | 'caution' | 'avoid' | 'unknown'

export interface SuitabilityProfile {
  id: string
  label: string
  icon: string
  status: SuitabilityStatus
  reason: string
  relevantToUser: boolean  // NEW: true if the user's profile makes this relevant
}

export interface SuitabilityInput {
  ingredients?: string[]
  allergens?: string[]
  is_gluten_free?: boolean
  is_vegan?: boolean
  is_halal?: boolean
  is_kosher?: boolean
  high_risk_additives?: string[]
  additives_count?: number
  sugars?: number  // g/100g
}

function has(haystack: string[], needles: string[]): boolean {
  return haystack.some(h => needles.some(n => h.includes(n)))
}

export function assessSuitability(
  input: SuitabilityInput,
  userProfile?: UserHealthProfile | null,
): SuitabilityProfile[] {
  const {
    ingredients      = [],
    allergens        = [],
    is_gluten_free,
    is_vegan,
    is_halal,
    is_kosher,
    high_risk_additives = [],
    additives_count  = 0,
    sugars           = 0,
  } = input

  const ing = ingredients.map(i => i.toLowerCase())
  const alg = allergens.map(a => a.toLowerCase())

  // ── Ingredient / allergen checks ─────────────────────────────────
  const glutenInAllergens = has(alg, ['wheat','gluten','barley','rye','malt','oats','spelt'])
  const glutenInIng       = has(ing, ['wheat flour','wheat starch','barley','rye flour','gluten','spelt','kamut'])
  const containsGluten    = glutenInAllergens || glutenInIng

  const dairyInAllergens  = has(alg, ['milk','dairy','lactose','whey','casein'])
  const dairyInIng        = has(ing, ['milk','lactose','whey','casein','cheese','cream','butter','yogurt','ghee','kefir'])
  const containsDairy     = dairyInAllergens || dairyInIng

  const nutsInAllergens   = has(alg, ['nut','peanut','almond','hazelnut','walnut','cashew','pistachio','pecan','macadamia'])
  const nutsInIng         = has(ing, ['peanut','almond','hazelnut','walnut','cashew','pistachio','nut'])
  const containsNuts      = nutsInAllergens || nutsInIng

  const hasCaffeine       = has(ing, ['caffeine','coffee','tea extract','guarana','matcha','cola extract','cocoa'])
  const hasAlcohol        = has(ing, ['alcohol','wine','beer','spirits','ethanol','liquor','brandy','rum','vodka'])
  const hasNitrites       = high_risk_additives.some(a => ['E249','E250'].includes(a))
  const hasHyperAdditives = high_risk_additives.some(a => ['E102','E110','E122','E124','E129','E211'].includes(a))
  const hasBannedHigh     = high_risk_additives.some(a => ['E123','E127','E320','E321'].includes(a))
  const hasRaw            = has(ing, ['raw','unpasteurized','uncooked sushi','raw fish','raw egg'])
  const hasAnimalIng      = has(ing, ['meat','beef','pork','chicken','fish','seafood','gelatin','lard','tallow','anchovy'])
  const hasE120           = high_risk_additives.includes('E120') || has(ing, ['carmine','cochineal','e120'])

  // ── Status calculations ──────────────────────────────────────────
  const diabStatus: SuitabilityStatus =
    sugars > 20 || has(ing, ['high fructose corn syrup','hfcs','glucose-fructose syrup']) ? 'avoid' :
    sugars > 8 || has(ing, ['sugar','honey','maple syrup','dextrose','maltose','glucose syrup']) ? 'caution' : 'safe'

  const childStatus: SuitabilityStatus =
    hasCaffeine || hasAlcohol || hasNitrites || hasHyperAdditives || hasBannedHigh ? 'avoid' :
    additives_count > 3 || sugars > 15 ? 'caution' : 'safe'

  const pregnantStatus: SuitabilityStatus =
    hasAlcohol || hasNitrites || hasBannedHigh ? 'avoid' :
    hasCaffeine || hasRaw || additives_count > 4 || hasHyperAdditives ? 'caution' : 'safe'

  const glutenStatus: SuitabilityStatus =
    containsGluten ? 'avoid' : is_gluten_free ? 'safe' : 'caution'

  const lactoseStatus: SuitabilityStatus = containsDairy ? 'avoid' : 'safe'
  const nutsStatus: SuitabilityStatus = containsNuts ? 'avoid' : 'safe'

  const veganStatus: SuitabilityStatus =
    is_vegan ? 'safe' :
    hasAnimalIng || containsDairy || hasE120 ? 'avoid' : 'caution'

  const halalStatus: SuitabilityStatus =
    is_halal ? 'safe' :
    hasAlcohol || has(ing, ['pork','lard','gelatin','carmine','e120','bacon','ham']) ? 'avoid' : 'caution'

  const kosherStatus: SuitabilityStatus =
    is_kosher ? 'safe' :
    has(ing, ['pork','shrimp','lobster','crab','oyster','shellfish','gelatin']) ? 'avoid' : 'caution'

  // ── Reason strings ────────────────────────────────────────────────
  const reasons: Record<string, Record<SuitabilityStatus, string>> = {
    diabetics: {
      safe: 'Low sugar content — suitable with normal portions',
      caution: 'Contains sugars — monitor portion size carefully',
      avoid: 'Very high sugar content — not recommended for diabetics',
      unknown: 'Sugar content unclear — check label',
    },
    children: {
      safe: 'No concerning additives or stimulants detected',
      caution: 'High sugar or additive count — limit intake',
      avoid: 'Contains additives or stimulants not recommended for children',
      unknown: 'Suitability for children could not be determined',
    },
    pregnant: {
      safe: 'No high-risk ingredients detected for pregnancy',
      caution: 'Some ingredients warrant caution during pregnancy',
      avoid: 'Contains substances to avoid during pregnancy',
      unknown: 'Pregnancy suitability could not be determined',
    },
    gluten: {
      safe: 'Certified gluten-free product',
      caution: 'No gluten detected but product is not certified GF',
      avoid: 'Contains gluten-based ingredients',
      unknown: 'Gluten status unclear — check packaging',
    },
    lactose: {
      safe: 'No dairy or lactose ingredients detected',
      caution: 'Dairy status unclear',
      avoid: 'Contains dairy or lactose-based ingredients',
      unknown: 'Lactose status unclear',
    },
    nuts: {
      safe: 'No nut ingredients detected',
      caution: 'Nut-free status unconfirmed',
      avoid: 'Contains nuts or nut-derived ingredients',
      unknown: 'Nut content unclear',
    },
    vegan: {
      safe: 'Certified vegan product',
      caution: 'Vegan status unconfirmed — check label',
      avoid: 'Contains animal-derived ingredients',
      unknown: 'Vegan status unclear',
    },
    halal: {
      safe: 'Certified halal product',
      caution: 'Halal certification not confirmed',
      avoid: 'Contains non-halal ingredients',
      unknown: 'Halal status unclear',
    },
    kosher: {
      safe: 'Certified kosher product',
      caution: 'Kosher certification not confirmed',
      avoid: 'Contains non-kosher ingredients',
      unknown: 'Kosher status unclear',
    },
  }

  // ── Build profiles with user relevance ────────────────────────────
  const p = userProfile

  const profiles: SuitabilityProfile[] = [
    { id: 'diabetics', label: 'Diabetics',    icon: '🩸', status: diabStatus,     reason: reasons.diabetics[diabStatus],   relevantToUser: !!(p?.has_diabetes || p?.goal_diabetes_mgmt) },
    { id: 'children',  label: 'Children',     icon: '👶', status: childStatus,    reason: reasons.children[childStatus],   relevantToUser: !!(p?.age && p.age < 12) },
    { id: 'pregnant',  label: 'Pregnant',     icon: '🤰', status: pregnantStatus, reason: reasons.pregnant[pregnantStatus], relevantToUser: !!p?.is_pregnant },
    { id: 'gluten',    label: 'Gluten-Free',  icon: '🌾', status: glutenStatus,   reason: reasons.gluten[glutenStatus],    relevantToUser: !!p?.allergy_gluten },
    { id: 'lactose',   label: 'Lactose-Free', icon: '🥛', status: lactoseStatus,  reason: reasons.lactose[lactoseStatus],  relevantToUser: !!p?.allergy_lactose },
    { id: 'nuts',      label: 'Nut Allergy',  icon: '🥜', status: nutsStatus,     reason: reasons.nuts[nutsStatus],        relevantToUser: !!p?.allergy_nuts },
    { id: 'vegan',     label: 'Vegan',        icon: '🌱', status: veganStatus,    reason: reasons.vegan[veganStatus],      relevantToUser: !!p?.diet_vegan },
    { id: 'halal',     label: 'Halal',        icon: '☪️', status: halalStatus,    reason: reasons.halal[halalStatus],      relevantToUser: !!p?.diet_halal },
  ]

  // Sort: user-relevant profiles first, then by risk (avoid > caution > safe)
  const statusOrder: Record<SuitabilityStatus, number> = { avoid: 0, caution: 1, unknown: 2, safe: 3 }

  return profiles.sort((a, b) => {
    // Relevant to user first
    if (a.relevantToUser && !b.relevantToUser) return -1
    if (!a.relevantToUser && b.relevantToUser) return 1
    // Then by risk level
    return statusOrder[a.status] - statusOrder[b.status]
  })
}