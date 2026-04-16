// FILE: src/lib/external/openfoodfacts.ts
// v2 — English-first normalisation, richer field extraction,
//      switched to world.openfoodfacts.org for English-language responses.

interface OpenFoodFactsNutriments {
  [key: string]: string | number | null | undefined
}

export interface OpenFoodFactsProduct {
  code: string

  // ── Name fields (multiple languages) ──────────────────────────────────
  product_name?: string
  product_name_en?: string
  product_name_fr?: string
  product_name_de?: string
  product_name_es?: string
  product_name_ar?: string
  product_name_pt?: string

  generic_name?: string
  generic_name_en?: string
  generic_name_fr?: string
  generic_name_de?: string
  generic_name_es?: string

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

  // ── Transformation / processing location ──────────────────────────────
  emb_codes?: string
  emb_codes_tags?: string[]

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
  nutriscore_score?: number
  ecoscore_grade?: string
  ecoscore_score?: number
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

// ── Use the world (English) endpoint ──────────────────────────────────────
const OFF_BASE_URL = 'https://world.openfoodfacts.org'
const OFF_USER_AGENT = 'ProdX/1.0 (Product Intelligence Platform; contact@prodx.app)'

const OFF_FIELDS = [
  'code',
  // Name variants
  'product_name',
  'product_name_en',
  'product_name_fr',
  'product_name_de',
  'product_name_es',
  'product_name_ar',
  'product_name_pt',
  'generic_name',
  'generic_name_en',
  'generic_name_fr',
  'generic_name_de',
  'generic_name_es',
  // Branding + category
  'brands',
  'brands_tags',
  'categories',
  'categories_tags',
  // Images
  'image_url',
  'image_front_url',
  'image_small_url',
  // Geography
  'countries',
  'countries_tags',
  'origins',
  'origins_tags',
  'manufacturing_places',
  'manufacturing_places_tags',
  'emb_codes',
  'emb_codes_tags',
  // Ingredients / allergens
  'ingredients_text',
  'ingredients_text_en',
  'ingredients_text_fr',
  'ingredients_tags',
  'allergens',
  'allergens_tags',
  'traces',
  'traces_tags',
  // Labels / certifications
  'labels',
  'labels_tags',
  // Quantity
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  // Storage / usage
  'conservation_conditions',
  'usage',
  'warning',
  // Scoring
  'url',
  'nutriscore_grade',
  'nutriscore_score',
  'ecoscore_grade',
  'ecoscore_score',
  'nova_group',
  'nutriments',
].join(',')

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  france: 'FR', germany: 'DE', deutschland: 'DE',
  'united states': 'US', usa: 'US', 'états-unis': 'US', 'etats-unis': 'US',
  'united kingdom': 'GB', uk: 'GB', 'royaume-uni': 'GB', 'great britain': 'GB',
  spain: 'ES', espagne: 'ES', espana: 'ES',
  italy: 'IT', italie: 'IT', italia: 'IT',
  morocco: 'MA', maroc: 'MA', المغرب: 'MA',
  china: 'CN', chine: 'CN',
  japan: 'JP', japon: 'JP',
  india: 'IN', inde: 'IN',
  portugal: 'PT',
  netherlands: 'NL', 'pays-bas': 'NL',
  belgium: 'BE', belgique: 'BE', belgie: 'BE',
  turkey: 'TR', turquie: 'TR', turkiye: 'TR',
  canada: 'CA',
  mexico: 'MX', mexique: 'MX',
  brazil: 'BR', bresil: 'BR',
  'saudi arabia': 'SA', 'arabie saoudite': 'SA',
  'united arab emirates': 'AE', uae: 'AE',
  egypt: 'EG', egypte: 'EG',
  poland: 'PL', pologne: 'PL',
  switzerland: 'CH', suisse: 'CH',
  austria: 'AT', autriche: 'AT',
  sweden: 'SE', suede: 'SE',
  denmark: 'DK', danemark: 'DK',
  norway: 'NO', norvege: 'NO',
  finland: 'FI', finlande: 'FI',
  russia: 'RU', russie: 'RU',
  australia: 'AU', australie: 'AU',
  'new zealand': 'NZ',
  'south africa': 'ZA', 'afrique du sud': 'ZA',
  argentina: 'AR', argentine: 'AR',
  colombia: 'CO',
  chile: 'CL',
  peru: 'PE',
  israel: 'IL',
  pakistan: 'PK',
  indonesia: 'ID',
  thailand: 'TH', thailande: 'TH',
  malaysia: 'MY', malaisie: 'MY',
  singapore: 'SG', singapour: 'SG',
  nigeria: 'NG',
  kenya: 'KE',
  ethiopia: 'ET',
  ghana: 'GH',
  senegal: 'SN', sénégal: 'SN',
  algeria: 'DZ', algerie: 'DZ', algérie: 'DZ',
  tunisia: 'TN', tunisie: 'TN',
}

// ── ISO 3166-1 alpha-2 → English country name for display ─────────────────
const CODE_TO_ENGLISH_NAME: Record<string, string> = {
  AF: 'Afghanistan', AL: 'Albania', DZ: 'Algeria', AR: 'Argentina', AU: 'Australia',
  AT: 'Austria', AZ: 'Azerbaijan', BH: 'Bahrain', BE: 'Belgium', BR: 'Brazil',
  CA: 'Canada', CL: 'Chile', CN: 'China', CO: 'Colombia', HR: 'Croatia',
  CZ: 'Czech Republic', DK: 'Denmark', EG: 'Egypt', ET: 'Ethiopia', FI: 'Finland',
  FR: 'France', DE: 'Germany', GH: 'Ghana', GR: 'Greece', HU: 'Hungary',
  IN: 'India', ID: 'Indonesia', IE: 'Ireland', IL: 'Israel', IT: 'Italy',
  JP: 'Japan', JO: 'Jordan', KE: 'Kenya', KW: 'Kuwait', LB: 'Lebanon',
  MY: 'Malaysia', MA: 'Morocco', MX: 'Mexico', NL: 'Netherlands', NZ: 'New Zealand',
  NG: 'Nigeria', NO: 'Norway', OM: 'Oman', PK: 'Pakistan', PE: 'Peru',
  PH: 'Philippines', PL: 'Poland', PT: 'Portugal', QA: 'Qatar', RO: 'Romania',
  RU: 'Russia', SA: 'Saudi Arabia', SN: 'Senegal', ZA: 'South Africa', ES: 'Spain',
  LK: 'Sri Lanka', SE: 'Sweden', CH: 'Switzerland', TW: 'Taiwan', TH: 'Thailand',
  TN: 'Tunisia', TR: 'Turkey', AE: 'United Arab Emirates', GB: 'United Kingdom',
  US: 'United States', VN: 'Vietnam',
}

function safeFetch(input: string) {
  return fetch(input, {
    headers: { 'User-Agent': OFF_USER_AGENT },
    next: { revalidate: 3600 },
  })
}

function cleanText(value?: string | null): string | null {
  const cleaned = value?.trim()
  return cleaned ? cleaned : null
}

function uniqueStrings(values: Array<string | null | undefined>): string[] | null {
  const unique = Array.from(
    new Set(values.map(v => v?.trim()).filter((v): v is string => Boolean(v)))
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
  return uniqueStrings(value.split(',').map(item => item.trim()).filter(Boolean))
}

/**
 * Convert an OFF tag like "en:france" → "France"
 * or "france" → "France" (capitalised)
 */
function tagToReadableName(tag: string): string {
  const stripped = stripLanguagePrefix(tag)
  return stripped
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Pick the best English product name available.
 * Priority: product_name_en → product_name (if it looks Latin-script) → other language
 */
function resolveEnglishName(p: OpenFoodFactsProduct): string | null {
  // Explicit English field
  if (cleanText(p.product_name_en)) return cleanText(p.product_name_en)!

  // Fallback: product_name only if it doesn't look like Arabic/Chinese/Cyrillic
  const name = cleanText(p.product_name)
  if (name && /^[\x00-\x7F\u00C0-\u024F\u1E00-\u1EFF\u0100-\u017F\s,.()\-\/0-9%+*'"&!@#$^_~`=[\]{};:<>?]+$/.test(name)) {
    return name
  }

  // Try other Latin-script languages
  for (const candidate of [p.product_name_de, p.product_name_es, p.product_name_pt, p.product_name_fr]) {
    const c = cleanText(candidate)
    if (c && /^[\x00-\x7F\u00C0-\u024F]+/.test(c)) return c
  }

  // Final fallback: whatever product_name is
  return name
}

/**
 * Pick the best English generic/description name.
 */
function resolveEnglishDescription(p: OpenFoodFactsProduct): string | null {
  return (
    cleanText(p.generic_name_en) ||
    cleanText(p.generic_name_de) ||
    cleanText(p.generic_name_es) ||
    cleanText(p.generic_name) ||
    // Only use French fallback if no Latin-script name found elsewhere
    cleanText(p.generic_name_fr) ||
    null
  )
}

/**
 * Extract English-readable category name from categories_tags.
 * Picks the most specific (last) "en:xxx" tag.
 */
function resolveEnglishCategory(p: OpenFoodFactsProduct): string | null {
  if (p.categories_tags?.length) {
    const enTags = p.categories_tags
      .filter(t => t.startsWith('en:'))
      .map(t => t.replace('en:', '').replace(/-/g, ' ').trim())
      .map(t => t.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '))

    if (enTags.length) return enTags[enTags.length - 1] // most specific
  }
  // Fallback to first comma-separated category
  const first = splitCommaList(p.categories)?.[0]
  return first ?? null
}

function extractCountryCode(
  text?: string | null,
  tags?: string[] | null
): string | null {
  if (tags?.length) {
    for (const tag of tags) {
      const stripped = stripLanguagePrefix(tag).toLowerCase()
      if (/^[a-z]{2}$/.test(stripped)) return stripped.toUpperCase()
      if (COUNTRY_NAME_TO_CODE[stripped]) return COUNTRY_NAME_TO_CODE[stripped]
    }
  }
  if (!text) return null
  const first = text.split(',').map(item => item.trim().toLowerCase()).find(Boolean)
  if (!first) return null
  return COUNTRY_NAME_TO_CODE[first] || null
}

function codeToEnglishName(code: string): string | null {
  return CODE_TO_ENGLISH_NAME[code.toUpperCase()] ?? null
}

function extractRegions(
  origins?: string | null,
  originTags?: string[] | null
): string[] | null {
  const fromOrigins = splitCommaList(origins)
  const fromTags = normalizeTagList(originTags)
  return uniqueStrings([...(fromOrigins || []), ...(fromTags || [])])
}

/**
 * Extract countries_sold as English display names.
 * Converts `en:france`, `en:spain` → ["France", "Spain"]
 */
function extractCountriesSold(tags?: string[] | null): string[] | null {
  if (!tags?.length) return null

  const names: string[] = []
  for (const tag of tags) {
    const stripped = stripLanguagePrefix(tag).toLowerCase()
    // Try code lookup first (for "fr", "es" style tags)
    if (/^[a-z]{2}$/.test(stripped)) {
      const name = codeToEnglishName(stripped.toUpperCase())
      if (name) { names.push(name); continue }
    }
    // Try country name → code → English
    const code = COUNTRY_NAME_TO_CODE[stripped]
    if (code) {
      const name = codeToEnglishName(code)
      if (name) { names.push(name); continue }
    }
    // Just capitalise and use as-is
    names.push(tagToReadableName(tag))
  }

  return uniqueStrings(names)
}

/**
 * Extract transformation / processing location.
 * OFF stores these in `emb_codes` / `emb_codes_tags` (packaging codes)
 * or `manufacturing_places`. Returns a display string or null.
 */
function extractTransformationCountry(p: OpenFoodFactsProduct): string | null {
  // emb_codes are country-specific plant codes (EMB XXXXX for France, etc.)
  // We can at least surface the manufacturing_places as the processing location
  const manuf = cleanText(p.manufacturing_places)
  if (manuf) return manuf

  if (p.emb_codes_tags?.length) {
    // EMB codes start with country codes — extract the country
    const tag = p.emb_codes_tags[0]
    const parts = tag.split('-')
    if (parts.length >= 2) {
      const code = parts[0].toUpperCase()
      const name = codeToEnglishName(code)
      if (name) return name
    }
  }

  return null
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
    return { weight: null, weight_unit: null, volume: null, volume_unit: null }
  }

  const weightUnits = new Set(['mg', 'g', 'kg', 'lb', 'oz'])
  const volumeUnits = new Set(['ml', 'cl', 'l'])

  if (weightUnits.has(unit)) {
    return { weight: value, weight_unit: unit, volume: null, volume_unit: null }
  }
  if (volumeUnits.has(unit)) {
    return { weight: null, weight_unit: null, volume: value, volume_unit: unit }
  }
  return { weight: null, weight_unit: null, volume: null, volume_unit: null }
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
  if (traces?.length) warnings.push(`May contain traces of: ${traces.join(', ')}`)

  const allergens = normalizeTagList(product.allergens_tags)
  if (allergens?.length) warnings.push(`Allergens: ${allergens.join(', ')}`)

  return warnings.length ? warnings.join(' • ') : null
}

function buildExternalUrl(product: OpenFoodFactsProduct): string {
  return (
    cleanText(product.url) ||
    `${OFF_BASE_URL}/product/${encodeURIComponent(product.code)}`
  )
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Fetch product from Open Food Facts API (world endpoint = English responses)
 */
export async function fetchFromOpenFoodFacts(
  barcode: string
): Promise<OpenFoodFactsProduct | null> {
  try {
    const response = await safeFetch(
      `${OFF_BASE_URL}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${encodeURIComponent(OFF_FIELDS)}`
    )
    if (!response.ok) return null

    const data: OpenFoodFactsResponse = await response.json()
    if (data.status === 1 && data.product) return data.product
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
  page = 1,
  pageSize = 10
): Promise<OpenFoodFactsProduct[]> {
  try {
    const response = await fetch(
      `${OFF_BASE_URL}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&page=${page}&page_size=${pageSize}&json=1&fields=${encodeURIComponent(OFF_FIELDS)}`,
      { headers: { 'User-Agent': OFF_USER_AGENT }, next: { revalidate: 1800 } }
    )
    if (!response.ok) return []
    const data: OpenFoodFactsSearchResponse = await response.json()
    return data.products || []
  } catch (error) {
    console.error('Error searching Open Food Facts:', error)
    return []
  }
}

/**
 * Convert Open Food Facts product to our DB format.
 * All display values are English-first.
 */
export function convertToProduct(offProduct: OpenFoodFactsProduct) {
  const { weight, weight_unit, volume, volume_unit } = parseQuantityData(offProduct)

  const ingredients =
    normalizeTagList(offProduct.ingredients_tags) ||
    splitCommaList(
      offProduct.ingredients_text_en ||
      offProduct.ingredients_text ||
      offProduct.ingredients_text_fr
    )

  const allergens =
    normalizeTagList(offProduct.allergens_tags) ||
    splitCommaList(offProduct.allergens)

  const certifications =
    normalizeTagList(offProduct.labels_tags) ||
    splitCommaList(offProduct.labels)

  // English-first name resolution
  const name = resolveEnglishName(offProduct) || 'Unknown Product'
  const description = resolveEnglishDescription(offProduct)
  const category = resolveEnglishCategory(offProduct)

  // Brand: first brand, stripped of language prefix
  const brand = cleanText(offProduct.brands?.split(',')[0]) || null

  // Countries sold as English display names
  const countries_sold = extractCountriesSold(offProduct.countries_tags)

  // Transformation / processing location
  const transformation_country = extractTransformationCountry(offProduct)

  return {
    barcode: offProduct.code,
    name,
    brand,
    category,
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

    // ── Extra OFF fields (not in DB schema, passed through as extras) ──
    countries_sold,
    transformation_country,
    nutriscore_grade: offProduct.nutriscore_grade ?? null,
    nutriscore_score: offProduct.nutriscore_score ?? null,
    ecoscore_grade: offProduct.ecoscore_grade ?? null,
    ecoscore_score: offProduct.ecoscore_score ?? null,
    nova_group: offProduct.nova_group ?? null,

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