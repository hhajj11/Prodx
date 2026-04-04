// FILE: src/lib/external/upcitemdb.ts
// UPC Item Database — global fallback, free tier 100/day
// Sign up: https://www.upcitemdb.com/api/trial
// Free tier: 100 calls/day | Paid: from $9/mo
// Add to .env.local: UPC_ITEM_DB_API_KEY=your_key_here
// Without a key it still works but is limited to 100/day shared

export interface UPCItemDBProduct {
  ean: string
  title: string
  description: string
  upc: string
  brand: string
  model: string
  color: string
  size: string
  dimension: string
  weight: string
  category: string
  currency: string
  lowest_recorded_price: number
  highest_recorded_price: number
  images: string[]
  offers: { merchant: string; domain: string; title: string; currency: string; list_price: string; price: number; shipping: string; condition: string; availability: string; link: string; updated_t: number }[]
  asin: string
  elid: string
}

interface UPCItemDBResponse {
  code: string
  total: number
  offset: number
  items?: UPCItemDBProduct[]
}

const UPCDB_BASE_URL = 'https://api.upcitemdb.com/prod/trial'

/**
 * Fetch product from UPC Item Database
 * Works without API key (free trial, 100/day)
 * Set UPC_ITEM_DB_API_KEY for higher limits
 */
export async function fetchFromUPCItemDB(
  barcode: string
): Promise<UPCItemDBProduct | null> {
  try {
    const apiKey = process.env.UPC_ITEM_DB_API_KEY
    const headers: Record<string, string> = {
      'User-Agent': 'ProdX/1.0 (Product Intelligence Platform)',
      'Accept': 'application/json',
    }
    if (apiKey) {
      headers['user_key'] = apiKey
    }

    const res = await fetch(
      `${UPCDB_BASE_URL}/lookup?upc=${encodeURIComponent(barcode)}`,
      {
        headers,
        signal: AbortSignal.timeout(6000),
      }
    )

    if (res.status === 404) return null
    if (res.status === 429) {
      console.warn('[UPCItemDB] rate limited — upgrade plan or add API key')
      return null
    }
    if (!res.ok) {
      console.warn(`[UPCItemDB] HTTP ${res.status} for ${barcode}`)
      return null
    }

    const data: UPCItemDBResponse = await res.json()
    if (data.code !== 'OK' || !data.items?.length) return null

    return data.items[0]
  } catch (err: any) {
    console.warn(`[UPCItemDB] error for ${barcode}: ${err?.message}`)
    return null
  }
}

/**
 * Convert UPC Item DB product to our DB format
 */
export function convertUPCItemDBToProduct(p: UPCItemDBProduct) {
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

  // Price range from recorded prices
  let price_range: string | null = null
  if (p.lowest_recorded_price && p.highest_recorded_price) {
    price_range = `$${p.lowest_recorded_price}–$${p.highest_recorded_price}`
  }

  return {
    barcode: p.ean || p.upc,
    name: p.title || 'Unknown Product',
    brand: p.brand || null,
    category: p.category || null,
    image_url: p.images?.[0] ?? null,
    origin_country: null,
    origin_regions: null,
    manufacturing_country: null,
    external_id: p.ean || p.upc,
    external_source: 'upcitemdb' as const,
    external_data: p as unknown as Record<string, unknown>,
    last_fetched_at: new Date().toISOString(),
    description: p.description || null,
    ingredients: null,
    allergens: null,
    certifications: null,
    weight,
    weight_unit,
    volume,
    volume_unit,
    price_range,
    shelf_life_days: null,
    storage_instructions: null,
    usage_instructions: null,
    warnings: null,
    age_restriction: null,
    is_organic: false,
    is_vegan: false,
    is_halal: false,
    is_kosher: false,
    external_url: `https://www.upcitemdb.com/upc/${p.ean || p.upc}`,
  }
}