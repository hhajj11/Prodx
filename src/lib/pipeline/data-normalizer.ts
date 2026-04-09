// FILE: src/lib/pipeline/data-normalizer.ts
// Step 1 of the data pipeline: normalize raw product data into a clean shape

export interface RawProductData {
  // From OpenFoodFacts or any external source
  code?: string
  product_name?: string
  brands?: string
  categories?: string
  countries?: string
  manufacturing_places?: string
  origins?: string
  image_url?: string
  image_front_url?: string
  image_front_small_url?: string
  ingredients_text?: string
  allergens_tags?: string[]
  allergens?: string
  labels_tags?: string[]
  labels?: string
  nutriments?: Record<string, number | string | undefined>
  nova_group?: number
  nutrition_grades?: string
  ecoscore_grade?: string
  quantity?: string
  // Extended fields
  [key: string]: unknown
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

export interface NormalizedNutrition {
  energy_kcal: number | null
  fat: number | null
  saturated_fat: number | null
  carbohydrates: number | null
  sugars: number | null
  fiber: number | null
  proteins: number | null
  salt: number | null
  sodium: number | null
}

// ── Country code → name lookup ────────────────────────────────────────────

const COUNTRY_MAP: Record<string, string> = {
  en: '', fr: '', // language codes to skip
  'en:france': 'France', 'en:united-states': 'United States', 'en:germany': 'Germany',
  'en:united-kingdom': 'United Kingdom', 'en:morocco': 'Morocco', 'en:spain': 'Spain',
  'en:italy': 'Italy', 'en:netherlands': 'Netherlands', 'en:belgium': 'Belgium',
  'en:canada': 'Canada', 'en:china': 'China', 'en:india': 'India',
  'en:japan': 'Japan', 'en:turkey': 'Turkey', 'en:brazil': 'Brazil',
  'en:australia': 'Australia', 'en:switzerland': 'Switzerland',
  'en:portugal': 'Portugal', 'en:poland': 'Poland', 'en:austria': 'Austria',
}

function extractCountry(raw: string | undefined): string | null {
  if (!raw) return null
  const cleaned = raw.toLowerCase().trim()

  // Check direct mapping
  if (COUNTRY_MAP[cleaned] !== undefined) {
    return COUNTRY_MAP[cleaned] || null
  }

  // Try "en:country-name" format
  const enMatch = cleaned.match(/^en:(.+)$/)
  if (enMatch) {
    return enMatch[1]
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  }

  // Take first comma-separated value, strip tags
  const first = raw.split(',')[0].trim()
  if (first.length > 1 && first.length < 50) {
    return first.replace(/^en:/i, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  }

  return null
}

// ── Ingredient parsing ────────────────────────────────────────────────────

function parseIngredients(raw: string | undefined): string[] {
  if (!raw || raw.trim().length === 0) return []

  return raw
    .replace(/_/g, ' ')           // OFF uses underscores
    .replace(/\([^)]*\)/g, '')    // remove parenthetical sub-ingredients
    .split(/[,;]/)                // split on comma or semicolon
    .map(i => i.trim())
    .filter(i => i.length > 1 && i.length < 100)
    .map(i => {
      // Capitalize first letter
      return i.charAt(0).toUpperCase() + i.slice(1).toLowerCase()
    })
}

// ── Allergen parsing ──────────────────────────────────────────────────────

function parseAllergens(tags: string[] | undefined, text: string | undefined): string[] {
  const result = new Set<string>()

  if (tags) {
    tags.forEach(tag => {
      const cleaned = tag.replace(/^en:/i, '').replace(/-/g, ' ').trim()
      if (cleaned.length > 0) result.add(cleaned.charAt(0).toUpperCase() + cleaned.slice(1))
    })
  }

  if (text) {
    text.split(',').forEach(a => {
      const cleaned = a.trim()
      if (cleaned.length > 1) result.add(cleaned.charAt(0).toUpperCase() + cleaned.slice(1))
    })
  }

  return Array.from(result)
}

// ── Label / certification parsing ─────────────────────────────────────────

function parseCertifications(tags: string[] | undefined): string[] {
  if (!tags) return []
  return tags
    .map(t => t.replace(/^en:/i, '').replace(/-/g, ' ').trim())
    .filter(t => t.length > 1)
    .map(t => t.charAt(0).toUpperCase() + t.slice(1))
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

function extractNutrition(nutriments: Record<string, unknown> | undefined): NormalizedNutrition {
  if (!nutriments) {
    return {
      energy_kcal: null, fat: null, saturated_fat: null, carbohydrates: null,
      sugars: null, fiber: null, proteins: null, salt: null, sodium: null,
    }
  }

  // OFF stores per-100g values with _100g suffix
  return {
    energy_kcal:   toNum(nutriments['energy-kcal_100g'] ?? nutriments['energy_100g']),
    fat:           toNum(nutriments['fat_100g']),
    saturated_fat: toNum(nutriments['saturated-fat_100g']),
    carbohydrates: toNum(nutriments['carbohydrates_100g']),
    sugars:        toNum(nutriments['sugars_100g']),
    fiber:         toNum(nutriments['fiber_100g']),
    proteins:      toNum(nutriments['proteins_100g']),
    salt:          toNum(nutriments['salt_100g']),
    sodium:        toNum(nutriments['sodium_100g']),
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