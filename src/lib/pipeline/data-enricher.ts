// FILE: src/lib/pipeline/data-enricher.ts
// Step 3 of the data pipeline: enrich validated data with computed fields and fallbacks

import type { NormalizedProduct, NormalizedNutrition } from './data-normalizer'
import type { ValidationResult } from './data-validator'

export interface EnrichedProduct extends NormalizedProduct {
  // Computed fields
  display_name: string             // "Brand – Name" or just "Name"
  origin_country_code: string | null
  manufacturing_country_code: string | null
  has_nutrition_data: boolean
  has_ingredients_data: boolean
  ingredient_count: number
  allergen_count: number
  // Nutrition fallbacks (null replaced with 0 for engine consumption)
  nutrition_safe: Required<NormalizedNutrition>
  // Data quality
  data_completeness: number
  data_quality: 'high' | 'medium' | 'low'
}

// ── Country name → ISO code (partial, for DB lookups) ─────────────────────

const COUNTRY_CODES: Record<string, string> = {
  'france': 'FR', 'united states': 'US', 'germany': 'DE', 'united kingdom': 'GB',
  'morocco': 'MA', 'spain': 'ES', 'italy': 'IT', 'netherlands': 'NL',
  'belgium': 'BE', 'canada': 'CA', 'china': 'CN', 'india': 'IN',
  'japan': 'JP', 'turkey': 'TR', 'brazil': 'BR', 'australia': 'AU',
  'switzerland': 'CH', 'portugal': 'PT', 'poland': 'PL', 'austria': 'AT',
  'sweden': 'SE', 'norway': 'NO', 'denmark': 'DK', 'finland': 'FI',
  'ireland': 'IE', 'mexico': 'MX', 'south korea': 'KR', 'russia': 'RU',
  'south africa': 'ZA', 'argentina': 'AR', 'egypt': 'EG', 'tunisia': 'TN',
  'algeria': 'DZ', 'nigeria': 'NG', 'indonesia': 'ID', 'thailand': 'TH',
  'vietnam': 'VN', 'malaysia': 'MY', 'philippines': 'PH', 'singapore': 'SG',
  'saudi arabia': 'SA', 'uae': 'AE', 'united arab emirates': 'AE',
  'new zealand': 'NZ', 'colombia': 'CO', 'chile': 'CL', 'peru': 'PE',
  'czech republic': 'CZ', 'greece': 'GR', 'romania': 'RO', 'hungary': 'HU',
  'ukraine': 'UA', 'israel': 'IL', 'pakistan': 'PK', 'bangladesh': 'BD',
  'sri lanka': 'LK', 'taiwan': 'TW',
}

function toCountryCode(country: string | null): string | null {
  if (!country) return null
  // Already a code?
  if (/^[A-Z]{2}$/.test(country)) return country
  return COUNTRY_CODES[country.toLowerCase()] ?? null
}

// ── Nutrition fallback (null → 0) ─────────────────────────────────────────

function safeNutrition(n: NormalizedNutrition): Required<NormalizedNutrition> {
  return {
    energy_kcal:   n.energy_kcal   ?? 0,
    fat:           n.fat           ?? 0,
    saturated_fat: n.saturated_fat ?? 0,
    carbohydrates: n.carbohydrates ?? 0,
    sugars:        n.sugars        ?? 0,
    fiber:         n.fiber         ?? 0,
    proteins:      n.proteins      ?? 0,
    salt:          n.salt          ?? (n.sodium ? n.sodium / 400 : 0),
    sodium:        n.sodium        ?? (n.salt ? n.salt * 400 : 0),
  }
}

// ── Category normalization ────────────────────────────────────────────────

const CATEGORY_MAP: Record<string, string> = {
  'snacks': 'Snacks', 'dairies': 'Dairy', 'beverages': 'Beverages',
  'cereals': 'Cereals & Grains', 'meats': 'Meat', 'seafoods': 'Seafood',
  'fruits': 'Fruits', 'vegetables': 'Vegetables', 'frozen': 'Frozen Foods',
  'canned': 'Canned Foods', 'bakery': 'Bakery', 'confectioneries': 'Confectionery',
  'chocolate': 'Chocolate', 'spreads': 'Spreads', 'sauces': 'Sauces & Condiments',
  'oils': 'Oils & Fats', 'baby': 'Baby Food', 'pet': 'Pet Food',
  'personal care': 'Personal Care', 'household': 'Household',
  'electronics': 'Electronics',
}

function normalizeCategory(cat: string | null): string | null {
  if (!cat) return null
  const lower = cat.toLowerCase()
  for (const [key, value] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(key)) return value
  }
  // Return original with title case
  return cat.charAt(0).toUpperCase() + cat.slice(1)
}

// ── Main enricher ─────────────────────────────────────────────────────────

export function enrichProduct(
  product: NormalizedProduct,
  validation: ValidationResult,
): EnrichedProduct {
  const hasNutrition = Object.values(product.nutrition).some(v => v !== null)
  const normalizedCategory = normalizeCategory(product.category)

  return {
    ...product,
    category: normalizedCategory,
    display_name: product.brand
      ? `${product.brand} – ${product.name}`
      : product.name,
    origin_country_code: toCountryCode(product.origin_country),
    manufacturing_country_code: toCountryCode(product.manufacturing_country),
    has_nutrition_data: hasNutrition,
    has_ingredients_data: product.ingredients.length > 0,
    ingredient_count: product.ingredients.length,
    allergen_count: product.allergens.length,
    nutrition_safe: safeNutrition(product.nutrition),
    data_completeness: validation.completeness,
    data_quality: validation.dataQuality,
  }
}

// ── Pipeline orchestrator ─────────────────────────────────────────────────

export { normalizeProduct } from './data-normalizer'
export { validateProduct } from './data-validator'

/**
 * Run the full pipeline: normalize → validate → enrich
 */
export function processProductData(
  rawData: Record<string, unknown>,
  barcode: string,
) {
  // Dynamic import workaround for re-exports
  const { normalizeProduct } = require('./data-normalizer')
  const { validateProduct } = require('./data-validator')

  const normalized = normalizeProduct(rawData, barcode)
  const validation = validateProduct(normalized)
  const enriched   = enrichProduct(normalized, validation)

  return { normalized, validation, enriched }
}