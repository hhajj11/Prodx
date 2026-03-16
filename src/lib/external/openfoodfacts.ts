// FILE: src/lib/external/openfoodfacts.ts
interface OpenFoodFactsProduct {
  code: string
  product_name?: string
  brands?: string
  categories?: string
  image_url?: string
  countries?: string
  manufacturing_places?: string
}

interface OpenFoodFactsResponse {
  status: number
  product?: OpenFoodFactsProduct
}

/**
 * Fetch product from Open Food Facts API
 */
export async function fetchFromOpenFoodFacts(
  barcode: string
): Promise<OpenFoodFactsProduct | null> {
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
      {
        headers: {
          'User-Agent': 'ProdX/1.0 (Product Intelligence Platform)',
        },
        next: { revalidate: 3600 }, // Cache for 1 hour
      }
    )

    if (!response.ok) {
      return null
    }

    const data: OpenFoodFactsResponse = await response.json()

    if (data.status === 1 && data.product) {
      return data.product
    }

    return null
  } catch (error) {
    console.error('Error fetching from Open Food Facts:', error)
    return null
  }
}

/**
 * Search products in Open Food Facts
 */
export async function searchOpenFoodFacts(
  query: string,
  page: number = 1,
  pageSize: number = 10
): Promise<OpenFoodFactsProduct[]> {
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&page=${page}&page_size=${pageSize}&json=1`,
      {
        headers: {
          'User-Agent': 'ProdX/1.0 (Product Intelligence Platform)',
        },
        next: { revalidate: 1800 }, // Cache for 30 minutes
      }
    )

    if (!response.ok) {
      return []
    }

    const data = await response.json()
    return data.products || []
  } catch (error) {
    console.error('Error searching Open Food Facts:', error)
    return []
  }
}

/**
 * Convert Open Food Facts product to our format
 */
export function convertToProduct(offProduct: OpenFoodFactsProduct) {
  return {
    barcode: offProduct.code,
    name: offProduct.product_name || 'Unknown Product',
    brand: offProduct.brands?.split(',')[0]?.trim() || null,
    category: offProduct.categories?.split(',')[0]?.trim() || null,
    image_url: offProduct.image_url || null,
    origin_country: extractCountryCode(offProduct.countries),
    manufacturing_country: extractCountryCode(offProduct.manufacturing_places),
    external_id: offProduct.code,
    external_source: 'openfoodfacts' as const,
    external_data: offProduct as any,
  }
}

/**
 * Extract country code from Open Food Facts country string
 */
function extractCountryCode(countries?: string): string | null {
  if (!countries) return null
  
  const countryMap: Record<string, string> = {
    'france': 'FR',
    'germany': 'DE',
    'united states': 'US',
    'united kingdom': 'GB',
    'spain': 'ES',
    'italy': 'IT',
    'morocco': 'MA',
    'china': 'CN',
    'japan': 'JP',
    'india': 'IN',
  }

  const normalized = countries.toLowerCase().split(',')[0].trim()
  return countryMap[normalized] || null
}