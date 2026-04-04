// FILE: src/lib/external/barcodelookup.ts
// Barcode Lookup API — best MENA/Moroccan coverage
// Sign up: https://www.barcodelookup.com/api
// Free tier: 50 calls/day | Paid: $9/mo for 50K calls
// Add to .env.local: BARCODE_LOOKUP_API_KEY=your_key_here

export interface BarcodeLookupProduct {
  barcode_number: string
  barcode_type: string
  mpn: string
  model: string
  asin: string
  title: string
  category: string
  manufacturer: string
  brand: string
  contributors: string[]
  age_group: string
  ingredients: string
  nutrition_facts: string
  energy_kcal_100g: string
  description: string
  keywords: string
  images: string[]
  stores: { store: string; store_price: string; product_url: string }[]
  reviews: { name: string; rating: string; review: string }[]
  website: string
  color: string
  gender: string
  material: string
  pattern: string
  format: string
  multipack: string
  size: string
  length: string
  width: string
  height: string
  weight: string
  last_update: string
  features: string[]
}

interface BarcodeLookupResponse {
  products?: BarcodeLookupProduct[]
}

const BL_BASE_URL = 'https://api.barcodelookup.com/v3'

/**
 * Fetch product from Barcode Lookup API
 * Returns null if not found, API key missing, or request fails
 */
export async function fetchFromBarcodeLookup(
  barcode: string
): Promise<BarcodeLookupProduct | null> {
  const apiKey = process.env.BARCODE_LOOKUP_API_KEY
  if (!apiKey) {
    // Silently skip if no key configured — not an error
    return null
  }

  try {
    const url = `${BL_BASE_URL}/products?barcode=${encodeURIComponent(barcode)}&formatted=y&key=${apiKey}`
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ProdX/1.0 (Product Intelligence Platform)' },
      signal: AbortSignal.timeout(6000),
    })

    if (res.status === 404) return null
    if (res.status === 429) {
      console.warn('[BarcodeLookup] rate limited')
      return null
    }
    if (!res.ok) {
      console.warn(`[BarcodeLookup] HTTP ${res.status} for ${barcode}`)
      return null
    }

    const data: BarcodeLookupResponse = await res.json()
    return data.products?.[0] ?? null
  } catch (err: any) {
    console.warn(`[BarcodeLookup] error for ${barcode}: ${err?.message}`)
    return null
  }
}

/**
 * Convert Barcode Lookup product to our DB format
 */
export function convertBarcodeLookupToProduct(p: BarcodeLookupProduct) {
  // Parse weight from string like "400 g" or "1.5 kg"
  let weight: number | null = null
  let weight_unit: string | null = null
  let volume: number | null = null
  let volume_unit: string | null = null

  if (p.weight) {
    const wMatch = p.weight.match(/([\d.]+)\s*(kg|g|mg|lb|oz|l|cl|ml)/i)
    if (wMatch) {
      const val = parseFloat(wMatch[1])
      const unit = wMatch[2].toLowerCase()
      if (['kg', 'g', 'mg', 'lb', 'oz'].includes(unit)) {
        weight = val; weight_unit = unit
      } else {
        volume = val; volume_unit = unit
      }
    }
  }

  const image_url = p.images?.[0] ?? null

  const ingredients = p.ingredients
    ? p.ingredients.split(',').map(s => s.trim()).filter(Boolean)
    : null

  // Guess category from BL category string
  const category = p.category?.split(' > ').pop()?.trim() ?? null

  return {
    barcode: p.barcode_number,
    name: p.title || 'Unknown Product',
    brand: p.brand || p.manufacturer || null,
    category,
    image_url,
    origin_country: null,   // BL doesn't reliably return this
    origin_regions: null,
    manufacturing_country: null,
    external_id: p.barcode_number,
    external_source: 'barcodelookup' as const,
    external_data: p as unknown as Record<string, unknown>,
    last_fetched_at: new Date().toISOString(),
    description: p.description || null,
    ingredients,
    allergens: null,
    certifications: null,
    weight,
    weight_unit,
    volume,
    volume_unit,
    price_range: null,
    shelf_life_days: null,
    storage_instructions: null,
    usage_instructions: null,
    warnings: null,
    age_restriction: null,
    is_organic: false,
    is_vegan: false,
    is_halal: false,
    is_kosher: false,
    external_url: p.website || `https://www.barcodelookup.com/${p.barcode_number}`,
  }
}