// FILE: src/lib/pipeline/data-normalizer.ts

export interface NormalizedNutrition {
  energy_kcal: number | null
  fat: number | null
  saturated_fat: number | null
  carbohydrates: number | null
  sugars: number | null
  fiber: number | null
  proteins: number | null
  salt: number | null         // grams
  sodium: number | null       // grams (NOT mg — the UI multiplies by 1000 for display)
}

export interface NormalizedProduct {
  barcode: string
  name: string
  brand: string | null
  category: string | null
  image_url: string | null
  origin_country: string | null
  manufacturing_country: string | null
  description: string | null
  ingredients: string[]
  allergens: string[]
  certifications: string[]
  is_organic: boolean
  is_vegan: boolean
  is_halal: boolean
  is_kosher: boolean
  is_gluten_free: boolean
  nutrition: NormalizedNutrition
  nova_group: number | null
  nutriscore: string | null
  ecoscore: string | null
  weight: string | null
  external_source: string
}

export interface RawProductData {
  product_name?: string
  brands?: string
  categories?: string
  image_url?: string
  image_front_url?: string
  origins?: string
  countries?: string
  manufacturing_places?: string
  ingredients_text?: string
  allergens_tags?: string[]
  allergens?: string
  labels_tags?: string[]
  nutriments?: Record<string, number | string | undefined>
  nova_group?: number | string
  nutrition_grades?: string
  ecoscore_grade?: string
  quantity?: string
}

// ── Helpers ────────────────────────────────────────────────────────────────

function extractCountry(value: string | undefined): string | null {
  if (!value) return null
  return value.split(',')[0]?.trim() || null
}

function parseIngredients(text: string | undefined): string[] {
  if (!text) return []
  return text
    .split(/[,;]/)
    .map(s => s.trim().replace(/^[_*\s]+|[_*\s]+$/g, ''))
    .filter(Boolean)
}

function parseAllergens(tags: string[] | undefined, fallback: string | undefined): string[] {
  if (tags?.length) {
    return tags.map(t => t.replace(/^en:/, '').replace(/-/g, ' ').trim()).filter(Boolean)
  }
  if (fallback) {
    return fallback.split(',').map(s => s.trim()).filter(Boolean)
  }
  return []
}

function parseCertifications(tags: string[]): string[] {
  const known = ['organic', 'bio', 'fair-trade', 'rainforest', 'halal', 'kosher', 'vegan', 'vegetarian', 'gluten-free']
  return tags
    .map(t => t.replace(/^en:/, '').replace(/-/g, ' ').trim())
    .filter(t => known.some(k => t.toLowerCase().includes(k)))
}

function hasLabel(tags: string[] | undefined, keywords: string[]): boolean {
  if (!tags) return false
  const joined = tags.join(' ').toLowerCase()
  return keywords.some(kw => joined.includes(kw))
}

// ── Nutrition extraction ──────────────────────────────────────────────────

function toNum(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null
  const n = typeof val === 'string' ? parseFloat(val) : Number(val)
  return isNaN(n) ? null : Math.round(n * 100) / 100
}

/**
 * Read a nutrient from OFF, trying multiple field shapes in priority order.
 * This is the FIX for issue #2 — OFF records inconsistently use
 * `<nutrient>_100g`, `<nutrient>_value`, or the bare key.
 */
function readNutrient(
  nutriments: Record<string, unknown>,
  ...keys: string[]
): number | null {
  for (const key of keys) {
    const v = toNum(nutriments[key])
    if (v !== null) return v
  }
  return null
}

function extractNutrition(nutriments: Record<string, unknown> | undefined): NormalizedNutrition {
  if (!nutriments) {
    return {
      energy_kcal: null, fat: null, saturated_fat: null, carbohydrates: null,
      sugars: null, fiber: null, proteins: null, salt: null, sodium: null,
    }
  }

  const energy_kcal = readNutrient(nutriments,
    'energy-kcal_100g', 'energy_kcal_100g',
    'energy-kcal_value', 'energy_kcal_value',
    'energy-kcal', 'energy_kcal',
    // Energy in kJ — convert to kcal (÷ 4.184)
  )
  // If still null, try kJ and convert
  const energyFinal = energy_kcal ?? (() => {
    const kj = readNutrient(nutriments, 'energy_100g', 'energy_value', 'energy')
    return kj !== null ? Math.round((kj / 4.184) * 100) / 100 : null
  })()

  const fat = readNutrient(nutriments,
    'fat_100g', 'fat_value', 'fat',
  )

  const saturated_fat = readNutrient(nutriments,
    'saturated-fat_100g', 'saturated_fat_100g',
    'saturated-fat_value', 'saturated_fat_value',
    'saturated-fat', 'saturated_fat',
  )

  // ── FIX #2: multiple carbs field variants ────────────────
  const carbohydrates = readNutrient(nutriments,
    'carbohydrates_100g',
    'carbohydrates_value',
    'carbohydrates',
  )

  const sugars = readNutrient(nutriments,
    'sugars_100g', 'sugars_value', 'sugars',
  )

  const fiber = readNutrient(nutriments,
    'fiber_100g', 'fiber_value', 'fiber',
    'fibers_100g', 'fibers_value', 'fibers', // British spelling
  )

  const proteins = readNutrient(nutriments,
    'proteins_100g', 'proteins_value', 'proteins',
    'protein_100g', 'protein_value', 'protein',
  )

  const saltRaw = readNutrient(nutriments,
    'salt_100g', 'salt_value', 'salt',
  )

  const sodiumRaw = readNutrient(nutriments,
    'sodium_100g', 'sodium_value', 'sodium',
  )

  // ── FIX #2: derive sodium from salt (or salt from sodium) ──
  // OFF convention: sodium_g = salt_g / 2.5
  // If we have one but not the other, derive it.
  let salt = saltRaw
  let sodium = sodiumRaw

  if (sodium === null && salt !== null) {
    sodium = Math.round((salt / 2.5) * 100) / 100
  }
  if (salt === null && sodium !== null) {
    salt = Math.round(sodium * 2.5 * 100) / 100
  }

  return {
    energy_kcal: energyFinal,
    fat,
    saturated_fat,
    carbohydrates,
    sugars,
    fiber,
    proteins,
    salt,
    sodium,
  }
}

// ── Main normalizer ───────────────────────────────────────────────────────

export function normalizeProduct(raw: RawProductData, barcode: string): NormalizedProduct {
  const labels = raw.labels_tags ?? []

  return {
    barcode,
    name:                  (raw.product_name ?? 'Unknown Product').trim(),
    brand:                 raw.brands?.split(',')[0]?.trim() || null,
    category:              raw.categories?.split(',')[0]?.trim() || null,
    image_url:             raw.image_front_url ?? raw.image_url ?? null,
    origin_country:        extractCountry(raw.origins ?? raw.countries),
    manufacturing_country: extractCountry(raw.manufacturing_places),
    description:           null,
    ingredients:           parseIngredients(raw.ingredients_text),
    allergens:             parseAllergens(raw.allergens_tags, raw.allergens),
    certifications:        parseCertifications(labels),
    is_organic:            hasLabel(labels, ['organic', 'bio']),
    is_vegan:              hasLabel(labels, ['vegan']),
    is_halal:              hasLabel(labels, ['halal']),
    is_kosher:             hasLabel(labels, ['kosher']),
    is_gluten_free:        hasLabel(labels, ['gluten-free', 'no-gluten']),
    nutrition:             extractNutrition(raw.nutriments as Record<string, unknown>),
    nova_group:            raw.nova_group ? Number(raw.nova_group) : null,
    nutriscore:            raw.nutrition_grades ?? null,
    ecoscore:              raw.ecoscore_grade ?? null,
    weight:                raw.quantity ?? null,
    external_source:       'openfoodfacts',
  }
}