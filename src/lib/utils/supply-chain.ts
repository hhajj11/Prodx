// FILE: src/lib/utils/supply-chain.ts
// Derives an animated supply chain route from product + country data.
// If the product has custom waypoints in DB, those are used.
// Otherwise we build a smart fallback from origin_country → manufacturing_country → user_country.

export interface Waypoint {
  step: number
  label: string
  city: string
  country: string
  country_code: string
  lat: number
  lng: number
  color: string   // hex accent for this node
}

// Country code → { lat, lng, name, major city }
const COUNTRY_COORDS: Record<string, { lat: number; lng: number; name: string; city: string }> = {
  FR: { lat: 48.8566, lng: 2.3522,    name: 'France',         city: 'Paris' },
  DE: { lat: 52.5200, lng: 13.4050,   name: 'Germany',        city: 'Berlin' },
  GB: { lat: 51.5074, lng: -0.1278,   name: 'United Kingdom', city: 'London' },
  US: { lat: 40.7128, lng: -74.0060,  name: 'United States',  city: 'New York' },
  NL: { lat: 52.3676, lng: 4.9041,    name: 'Netherlands',    city: 'Amsterdam' },
  IT: { lat: 41.9028, lng: 12.4964,   name: 'Italy',          city: 'Rome' },
  ES: { lat: 40.4168, lng: -3.7038,   name: 'Spain',          city: 'Madrid' },
  CN: { lat: 31.2304, lng: 121.4737,  name: 'China',          city: 'Shanghai' },
  JP: { lat: 35.6762, lng: 139.6503,  name: 'Japan',          city: 'Tokyo' },
  IN: { lat: 28.6139, lng: 77.2090,   name: 'India',          city: 'New Delhi' },
  MA: { lat: 33.9716, lng: -6.8498,   name: 'Morocco',        city: 'Rabat' },
  SA: { lat: 24.7136, lng: 46.6753,   name: 'Saudi Arabia',   city: 'Riyadh' },
  AE: { lat: 25.2048, lng: 55.2708,   name: 'UAE',            city: 'Dubai' },
  BR: { lat: -23.5505, lng: -46.6333, name: 'Brazil',         city: 'São Paulo' },
  CA: { lat: 43.7001, lng: -79.4163,  name: 'Canada',         city: 'Toronto' },
  AU: { lat: -33.8688, lng: 151.2093, name: 'Australia',      city: 'Sydney' },
  KR: { lat: 37.5665, lng: 126.9780,  name: 'South Korea',    city: 'Seoul' },
  BE: { lat: 50.8503, lng: 4.3517,    name: 'Belgium',        city: 'Brussels' },
  CH: { lat: 47.3769, lng: 8.5417,    name: 'Switzerland',    city: 'Zurich' },
  SG: { lat: 1.3521,  lng: 103.8198,  name: 'Singapore',      city: 'Singapore' },
  EG: { lat: 30.0444, lng: 31.2357,   name: 'Egypt',          city: 'Cairo' },
  TR: { lat: 41.0082, lng: 28.9784,   name: 'Turkey',         city: 'Istanbul' },
  PL: { lat: 52.2297, lng: 21.0122,   name: 'Poland',         city: 'Warsaw' },
  PT: { lat: 38.7223, lng: -9.1393,   name: 'Portugal',       city: 'Lisbon' },
  MX: { lat: 19.4326, lng: -99.1332,  name: 'Mexico',         city: 'Mexico City' },
  ZA: { lat: -26.2041, lng: 28.0473,  name: 'South Africa',   city: 'Johannesburg' },
  MY: { lat: 3.1390, lng: 101.6869,   name: 'Malaysia',       city: 'Kuala Lumpur' },
  TH: { lat: 13.7563, lng: 100.5018,  name: 'Thailand',       city: 'Bangkok' },
}

// Major logistics/port hubs used as intermediate waypoints
const HUBS: Record<string, { lat: number; lng: number; city: string; country: string }> = {
  rotterdam: { lat: 51.9244, lng: 4.4777,   city: 'Rotterdam Port',   country: 'Netherlands' },
  singapore: { lat: 1.2655,  lng: 103.8195, city: 'Singapore Port',   country: 'Singapore' },
  dubai:     { lat: 25.1819, lng: 55.2827,  city: 'Jebel Ali Port',   country: 'UAE' },
  shanghai:  { lat: 31.3844, lng: 121.5784, city: 'Shanghai Port',    country: 'China' },
  hamburg:   { lat: 53.5456, lng: 9.9685,   city: 'Port of Hamburg',  country: 'Germany' },
  new_york:  { lat: 40.6700, lng: -74.1441, city: 'Port of New York', country: 'United States' },
  casablanca:{ lat: 33.5731, lng: -7.5898,  city: 'Port Casablanca',  country: 'Morocco' },
}

// Map a country code to which hub it typically routes through
function inferHub(originCode: string, destCode: string): typeof HUBS[string] | null {
  // East Asia → European destination
  if (['CN','JP','KR','TH','MY','SG','IN'].includes(originCode) &&
      ['FR','DE','GB','NL','IT','ES','BE','CH','MA','EG','TR'].includes(destCode)) {
    return HUBS.singapore
  }
  // Middle East → Europe/Africa
  if (['SA','AE'].includes(originCode) &&
      ['FR','DE','GB','NL','MA','EG'].includes(destCode)) {
    return HUBS.dubai
  }
  // US/Canada → Europe
  if (['US','CA'].includes(originCode) &&
      ['FR','DE','GB','NL','IT','ES'].includes(destCode)) {
    return HUBS.rotterdam
  }
  // China → Americas
  if (['CN','JP','KR'].includes(originCode) &&
      ['US','CA','BR','MX'].includes(destCode)) {
    return HUBS.shanghai
  }
  // Europe → North Africa / Middle East
  if (['FR','DE','GB','NL','IT','ES'].includes(originCode) &&
      ['MA','EG','SA','AE'].includes(destCode)) {
    return HUBS.hamburg
  }
  return null
}

const STEP_COLORS = ['#2B5BE0', '#C17B2F', '#1A6B3C', '#7C3AED']

export function buildSupplyChainRoute(params: {
  origin_country: string | null
  manufacturing_country: string | null
  user_country: string | null          // from profile
  dbWaypoints?: Array<{
    step: number; label: string; city: string | null;
    country: string | null; country_code: string | null;
    lat: number; lng: number
  }>
}): Waypoint[] {
  const { origin_country, manufacturing_country, user_country, dbWaypoints } = params

  // Use DB waypoints if they exist and are complete
  if (dbWaypoints && dbWaypoints.length >= 2) {
    return dbWaypoints.map((w, i) => ({
      step: w.step,
      label: w.label,
      city: w.city || '',
      country: w.country || '',
      country_code: w.country_code || '',
      lat: w.lat,
      lng: w.lng,
      color: STEP_COLORS[i % STEP_COLORS.length],
    }))
  }

  const waypoints: Waypoint[] = []

  // Step 1 — Origin/Manufacturing
  const factoryCode = manufacturing_country || origin_country
  if (factoryCode && COUNTRY_COORDS[factoryCode]) {
    const c = COUNTRY_COORDS[factoryCode]
    waypoints.push({
      step: 1,
      label: manufacturing_country ? 'Factory' : 'Origin',
      city: c.city,
      country: c.name,
      country_code: factoryCode,
      lat: c.lat,
      lng: c.lng,
      color: STEP_COLORS[0],
    })
  }

  // Step 2 — Origin country (if different from manufacturing)
  if (origin_country && manufacturing_country &&
      origin_country !== manufacturing_country &&
      COUNTRY_COORDS[origin_country]) {
    const c = COUNTRY_COORDS[origin_country]
    waypoints.push({
      step: 2,
      label: 'Brand Origin',
      city: c.city,
      country: c.name,
      country_code: origin_country,
      lat: c.lat,
      lng: c.lng,
      color: STEP_COLORS[1],
    })
  }

  // Step 3 — Logistics hub (inferred)
  const destCode = resolveCountryCode(user_country)
  const fromCode = factoryCode || ''
  const hub = destCode ? inferHub(fromCode, destCode) : null

  if (hub) {
    const hubIdx = waypoints.length
    waypoints.push({
      step: hubIdx + 1,
      label: 'Distribution Hub',
      city: hub.city,
      country: hub.country,
      country_code: '',
      lat: hub.lat,
      lng: hub.lng,
      color: STEP_COLORS[hubIdx % STEP_COLORS.length],
    })
  }

  // Step 4 — User's country (destination)
  if (destCode && COUNTRY_COORDS[destCode]) {
    const c = COUNTRY_COORDS[destCode]
    const idx = waypoints.length
    waypoints.push({
      step: idx + 1,
      label: 'Your Location',
      city: c.city,
      country: c.name,
      country_code: destCode,
      lat: c.lat,
      lng: c.lng,
      color: STEP_COLORS[3],
    })
  }

  // Fallback: if only 1 or 0 waypoints, show world-level placeholder
  if (waypoints.length < 2) {
    if (waypoints.length === 0) {
      waypoints.push({ step: 1, label: 'Origin', city: 'Unknown', country: 'Unknown',
        country_code: '', lat: 20, lng: 0, color: STEP_COLORS[0] })
    }
    waypoints.push({ step: 2, label: 'Destination', city: 'Your Region', country: 'Your Country',
      country_code: '', lat: 48.8566, lng: 2.3522, color: STEP_COLORS[3] })
  }

  return waypoints
}

// Map country name (from registration) → country code
const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  'United States': 'US', 'United Kingdom': 'GB', 'Canada': 'CA',
  'Australia': 'AU', 'Germany': 'DE', 'France': 'FR', 'Netherlands': 'NL',
  'Morocco': 'MA', 'Saudi Arabia': 'SA', 'UAE': 'AE', 'Egypt': 'EG',
  'South Africa': 'ZA', 'India': 'IN', 'Japan': 'JP', 'Brazil': 'BR',
  'Spain': 'ES', 'Italy': 'IT', 'Mexico': 'MX', 'Argentina': 'AR',
  'Belgium': 'BE', 'Switzerland': 'CH', 'Singapore': 'SG', 'South Korea': 'KR',
  'Turkey': 'TR', 'Portugal': 'PT', 'Poland': 'PL', 'Thailand': 'TH',
  'Malaysia': 'MY', 'China': 'CN',
}

export function resolveCountryCode(country: string | null): string | null {
  if (!country) return null
  if (country.length === 2) return country.toUpperCase()
  return COUNTRY_NAME_TO_CODE[country] || null
}