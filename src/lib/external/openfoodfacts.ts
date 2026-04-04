// FILE: src/lib/external/openfoodfacts.ts

interface OpenFoodFactsNutriments {
  [key: string]: string | number | null | undefined
}

export interface OpenFoodFactsProduct {
  code: string
  product_name?: string
  generic_name?: string
  generic_name_en?: string
  generic_name_fr?: string

  brands?: string
  brands_tags?: string[]

  categories?: string
  categories_tags?: string[]

  image_url?: string
  image_front_url?: string
  image_small_url?: string

  countries?: string
  countries_tags?: string[]

  origins?: string
  origins_tags?: string[]

  manufacturing_places?: string
  manufacturing_places_tags?: string[]

  ingredients_text?: string
  ingredients_text_en?: string
  ingredients_text_fr?: string
  ingredients_tags?: string[]

  allergens?: string
  allergens_tags?: string[]
  traces?: string
  traces_tags?: string[]

  labels?: string
  labels_tags?: string[]

  quantity?: string
  product_quantity?: number | string
  product_quantity_unit?: string

  conservation_conditions?: string
  usage?: string
  warning?: string

  url?: string
  nutriscore_grade?: string
  ecoscore_grade?: string
  nova_group?: number
  nutriments?: OpenFoodFactsNutriments
}

interface OpenFoodFactsResponse {
  status: number
  product?: OpenFoodFactsProduct
}

interface OpenFoodFactsSearchResponse {
  products?: OpenFoodFactsProduct[]
}

const OFF_BASE_URL = 'https://fr.openfoodfacts.org'
const OFF_USER_AGENT = 'ProdX/1.0 (Product Intelligence Platform)'

const OFF_FIELDS = [
  'code',
  'product_name',
  'generic_name',
  'generic_name_en',
  'generic_name_fr',
  'brands',
  'brands_tags',
  'categories',
  'categories_tags',
  'image_url',
  'image_front_url',
  'image_small_url',
  'countries',
  'countries_tags',
  'origins',
  'origins_tags',
  'manufacturing_places',
  'manufacturing_places_tags',
  'ingredients_text',
  'ingredients_text_en',
  'ingredients_text_fr',
  'ingredients_tags',
  'allergens',
  'allergens_tags',
  'traces',
  'traces_tags',
  'labels',
  'labels_tags',
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  'conservation_conditions',
  'usage',
  'warning',
  'url',
  'nutriscore_grade',
  'ecoscore_grade',
  'nova_group',
  'nutriments',
].join(',')

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  france: 'FR',
  germany: 'DE',
  deutschland: 'DE',
  'united states': 'US',
  usa: 'US',
  'états-unis': 'US',
  'etats-unis': 'US',
  'united kingdom': 'GB',
  uk: 'GB',
  'royaume-uni': 'GB',
  spain: 'ES',
  espagne: 'ES',
  italy: 'IT',
  italie: 'IT',
  morocco: 'MA',
  maroc: 'MA',
  china: 'CN',
  chine: 'CN',
  japan: 'JP',
  japon: 'JP',
  india: 'IN',
  inde: 'IN',
  portugal: 'PT',
  netherlands: 'NL',
  paysbas: 'NL',
  belgium: 'BE',
  belgique: 'BE',
  turkey: 'TR',
  turquie: 'TR',
  canada: 'CA',
  mexico: 'MX',
  mexique: 'MX',
  brazil: 'BR',
  bresil: 'BR',
  'saudi arabia': 'SA',
  'united arab emirates': 'AE',
  uae: 'AE',
  egypt: 'EG',
  egypte: 'EG',
}

function safeFetch(input: string) {
  return fetch(input, {
    headers: {
      'User-Agent': OFF_USER_AGENT,
    },
    next: { revalidate: 3600 },
  })
}

function cleanText(value?: string | null): string | null {
  const cleaned = value?.trim()
  return cleaned ? cleaned : null
}

function uniqueStrings(values: Array<string | null | undefined>): string[] | null {
  const unique = Array.from(
    new Set(
      values
        .map(v => v?.trim())
        .filter((v): v is string => Boolean(v))
    )
  )
  return unique.length ? unique : null
}

function stripLanguagePrefix(value: string): string {
  return value.replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim()
}

function normalizeTagList(tags?: string[] | null): string[] | null {
  if (!tags?.length) return null
  return uniqueStrings(tags.map(stripLanguagePrefix))
}

function splitCommaList(value?: string | null): string[] | null {
  if (!value) return null
  return uniqueStrings(
    value
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)
  )
}

function extractCountryCode(
  text?: string | null,
  tags?: string[] | null
): string | null {
  if (tags?.length) {
    for (const tag of tags) {
      const normalizedTag = stripLanguagePrefix(tag).toLowerCase()
      if (/^[a-z]{2}$/.test(normalizedTag)) {
        return normalizedTag.toUpperCase()
      }
      if (COUNTRY_NAME_TO_CODE[normalizedTag]) {
        return COUNTRY_NAME_TO_CODE[normalizedTag]
      }
    }
  }

  if (!text) return null

  const first = text
    .split(',')
    .map(item => item.trim().toLowerCase())
    .find(Boolean)

  if (!first) return null
  return COUNTRY_NAME_TO_CODE[first] || null
}

function extractRegions(
  origins?: string | null,
  originTags?: string[] | null
): string[] | null {
  const fromOrigins = splitCommaList(origins)
  const fromTags = normalizeTagList(originTags)
  return uniqueStrings([...(fromOrigins || []), ...(fromTags || [])])
}

function parseQuantityData(product: OpenFoodFactsProduct): {
  weight: number | null
  weight_unit: string | null
  volume: number | null
  volume_unit: string | null
} {
  const explicitValue =
    typeof product.product_quantity === 'number'
      ? product.product_quantity
      : typeof product.product_quantity === 'string'
        ? parseFloat(product.product_quantity)
        : NaN

  const explicitUnit = cleanText(product.product_quantity_unit)?.toLowerCase() || null
  const quantityText = cleanText(product.quantity)?.toLowerCase() || ''

  let value = Number.isFinite(explicitValue) ? explicitValue : NaN
  let unit = explicitUnit

  if ((!Number.isFinite(value) || !unit) && quantityText) {
    const match = quantityText.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|mg|lb|oz|l|cl|ml)/i)
    if (match) {
      value = parseFloat(match[1].replace(',', '.'))
      unit = match[2].toLowerCase()
    }
  }

  if (!Number.isFinite(value) || !unit) {
    return {
      weight: null,
      weight_unit: null,
      volume: null,
      volume_unit: null,
    }
  }

  const weightUnits = new Set(['mg', 'g', 'kg', 'lb', 'oz'])
  const volumeUnits = new Set(['ml', 'cl', 'l'])

  if (weightUnits.has(unit)) {
    return {
      weight: value,
      weight_unit: unit,
      volume: null,
      volume_unit: null,
    }
  }

  if (volumeUnits.has(unit)) {
    return {
      weight: null,
      weight_unit: null,
      volume: value,
      volume_unit: unit,
    }
  }

  return {
    weight: null,
    weight_unit: null,
    volume: null,
    volume_unit: null,
  }
}

function hasAnyLabel(product: OpenFoodFactsProduct, matches: string[]): boolean {
  const values = [
    ...(product.labels_tags || []),
    ...(splitCommaList(product.labels) || []),
  ].map(value => stripLanguagePrefix(value).toLowerCase())

  return matches.some(match =>
    values.some(value => value.includes(match))
  )
}

function buildWarnings(product: OpenFoodFactsProduct): string | null {
  const warnings: string[] = []

  const directWarning = cleanText(product.warning)
  if (directWarning) warnings.push(directWarning)

  const traces = normalizeTagList(product.traces_tags)
  if (traces?.length) {
    warnings.push(`May contain traces of: ${traces.join(', ')}`)
  }

  const allergens = normalizeTagList(product.allergens_tags)
  if (allergens?.length) {
    warnings.push(`Allergens: ${allergens.join(', ')}`)
  }

  return warnings.length ? warnings.join(' • ') : null
}

function buildExternalUrl(product: OpenFoodFactsProduct): string {
  return (
    cleanText(product.url) ||
    `${OFF_BASE_URL}/produit/${encodeURIComponent(product.code)}`
  )
}

/**
 * Fetch product from Open Food Facts API
 */
export async function fetchFromOpenFoodFacts(
  barcode: string
): Promise<OpenFoodFactsProduct | null> {
  try {
    const response = await safeFetch(
      `${OFF_BASE_URL}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${encodeURIComponent(OFF_FIELDS)}`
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
      `${OFF_BASE_URL}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&page=${page}&page_size=${pageSize}&json=1&fields=${encodeURIComponent(OFF_FIELDS)}`,
      {
        headers: {
          'User-Agent': OFF_USER_AGENT,
        },
        next: { revalidate: 1800 },
      }
    )

    if (!response.ok) {
      return []
    }

    const data: OpenFoodFactsSearchResponse = await response.json()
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
  const { weight, weight_unit, volume, volume_unit } = parseQuantityData(offProduct)

  const ingredients =
    normalizeTagList(offProduct.ingredients_tags) ||
    splitCommaList(
      offProduct.ingredients_text_fr ||
      offProduct.ingredients_text_en ||
      offProduct.ingredients_text
    )

  const allergens =
    normalizeTagList(offProduct.allergens_tags) ||
    splitCommaList(offProduct.allergens)

  const certifications =
    normalizeTagList(offProduct.labels_tags) ||
    splitCommaList(offProduct.labels)

  const description =
    cleanText(offProduct.generic_name_fr) ||
    cleanText(offProduct.generic_name_en) ||
    cleanText(offProduct.generic_name) ||
    cleanText(offProduct.product_name)

  return {
    barcode: offProduct.code,
    name: cleanText(offProduct.product_name) || 'Unknown Product',
    brand: cleanText(offProduct.brands?.split(',')[0]) || null,
    category: cleanText(offProduct.categories?.split(',')[0]) || null,
    image_url:
      cleanText(offProduct.image_front_url) ||
      cleanText(offProduct.image_url) ||
      cleanText(offProduct.image_small_url) ||
      null,

    origin_country: extractCountryCode(offProduct.countries, offProduct.countries_tags),
    origin_regions: extractRegions(offProduct.origins, offProduct.origins_tags),
    manufacturing_country: extractCountryCode(
      offProduct.manufacturing_places,
      offProduct.manufacturing_places_tags
    ),

    external_id: offProduct.code,
    external_source: 'openfoodfacts' as const,
    external_data: offProduct as unknown as Record<string, unknown>,
    last_fetched_at: new Date().toISOString(),

    description,
    ingredients,
    allergens,
    certifications,

    weight,
    weight_unit,
    volume,
    volume_unit,

    price_range: null,
    shelf_life_days: null,
    storage_instructions: cleanText(offProduct.conservation_conditions),
    usage_instructions: cleanText(offProduct.usage),
    warnings: buildWarnings(offProduct),
    age_restriction: null,

    is_organic: hasAnyLabel(offProduct, ['organic', 'bio']),
    is_vegan: hasAnyLabel(offProduct, ['vegan']),
    is_halal: hasAnyLabel(offProduct, ['halal']),
    is_kosher: hasAnyLabel(offProduct, ['kosher']),

    external_url: buildExternalUrl(offProduct),
  }
}