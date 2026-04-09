// FILE: src/lib/scoring/trust-score.ts
// Trust score calculator — weighted multi-factor scoring
// NO CHANGES to logic — just cleaner exports and minor formatting

interface ProductData {
  origin_country: string | null
  manufacturing_country: string | null
  brand: string | null
  category: string | null
  external_source: string | null
}

interface CountryIndicators {
  labor_rights_score: number
  child_labor_risk: number
  environmental_score: number
  product_safety_standards: number
  counterfeit_risk: number
}

export interface TrustScoreComponent {
  score: number
  weight: number
  description: string
}

export interface TrustScoreBreakdown {
  total: number
  components: {
    origin: TrustScoreComponent
    safety: TrustScoreComponent
    authenticity: TrustScoreComponent
    environmental: TrustScoreComponent
    ethical: TrustScoreComponent
  }
  reasons: string[]
}

export function calculateTrustScore(
  product: ProductData,
  countryData: CountryIndicators | null,
): TrustScoreBreakdown {
  const components = {
    origin:        calcOrigin(product, countryData),
    safety:        calcSafety(product, countryData),
    authenticity:  calcAuthenticity(product, countryData),
    environmental: calcEnvironmental(countryData),
    ethical:       calcEthical(countryData),
  }

  const total = Math.round(
    components.origin.score * components.origin.weight +
    components.safety.score * components.safety.weight +
    components.authenticity.score * components.authenticity.weight +
    components.environmental.score * components.environmental.weight +
    components.ethical.score * components.ethical.weight
  )

  return { total, components, reasons: buildReasons(components, total) }
}

function calcOrigin(product: ProductData, cd: CountryIndicators | null): TrustScoreComponent {
  let score = product.origin_country && cd ? cd.product_safety_standards
    : product.origin_country ? 60 : 30

  return {
    score, weight: 0.25,
    description: product.origin_country
      ? `Product originates from ${product.origin_country}`
      : 'Origin information unavailable',
  }
}

function calcSafety(product: ProductData, cd: CountryIndicators | null): TrustScoreComponent {
  let score = cd ? cd.product_safety_standards : 50
  if (product.brand) score = Math.min(100, score + 10)
  return { score, weight: 0.30, description: 'Based on manufacturing standards and regulations' }
}

function calcAuthenticity(product: ProductData, cd: CountryIndicators | null): TrustScoreComponent {
  let score = cd ? 100 - cd.counterfeit_risk : 70
  if (product.external_source === 'openfoodfacts') score = Math.min(100, score + 10)
  return { score, weight: 0.20, description: 'Counterfeit risk assessment based on origin' }
}

function calcEnvironmental(cd: CountryIndicators | null): TrustScoreComponent {
  return { score: cd?.environmental_score ?? 50, weight: 0.15, description: 'Environmental practices and sustainability' }
}

function calcEthical(cd: CountryIndicators | null): TrustScoreComponent {
  const score = cd ? Math.round((cd.labor_rights_score + (100 - cd.child_labor_risk)) / 2) : 50
  return { score, weight: 0.10, description: 'Labor practices and ethical sourcing' }
}

function buildReasons(components: TrustScoreBreakdown['components'], total: number): string[] {
  const r: string[] = []

  if (total >= 85) r.push('Excellent overall trust score')
  else if (total >= 70) r.push('Good trust indicators')
  else if (total >= 50) r.push('Moderate trust level')
  else r.push('Lower trust score - review carefully')

  if (components.safety.score >= 90) r.push('High safety standards')
  else if (components.safety.score < 60) r.push('Safety standards may be lower')

  if (components.authenticity.score >= 85) r.push('Low counterfeit risk')
  else if (components.authenticity.score < 60) r.push('Elevated counterfeit risk')

  if (components.environmental.score >= 80) r.push('Strong environmental practices')
  else if (components.environmental.score < 50) r.push('Environmental concerns present')

  if (components.ethical.score >= 80) r.push('Good labor and ethical practices')
  else if (components.ethical.score < 60) r.push('Ethical sourcing concerns')

  return r
}