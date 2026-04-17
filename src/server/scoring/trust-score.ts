// FILE: src/server/scoring/trust-score.ts

export interface ProductData {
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

export interface TrustScoreBreakdown {
  total: number
  components: {
    origin: { score: number; weight: number; description: string }
    safety: { score: number; weight: number; description: string }
    authenticity: { score: number; weight: number; description: string }
    environmental: { score: number; weight: number; description: string }
    ethical: { score: number; weight: number; description: string }
  }
  reasons: string[]
}

/**
 * Calculate comprehensive trust score (0-100)
 */
export function calculateTrustScore(
  product: ProductData,
  countryData: CountryIndicators | null
): TrustScoreBreakdown {
  const components = {
    origin: calculateOriginScore(product, countryData),
    safety: calculateSafetyScore(product, countryData),
    authenticity: calculateAuthenticityScore(product, countryData),
    environmental: calculateEnvironmentalScore(product, countryData),
    ethical: calculateEthicalScore(product, countryData),
  }

  // Weighted average
  const total = Math.round(
    components.origin.score * components.origin.weight +
    components.safety.score * components.safety.weight +
    components.authenticity.score * components.authenticity.weight +
    components.environmental.score * components.environmental.weight +
    components.ethical.score * components.ethical.weight
  )

  const reasons = generateReasons(components, total)

  return {
    total,
    components,
    reasons,
  }
}

function calculateOriginScore(
  product: ProductData,
  countryData: CountryIndicators | null
): { score: number; weight: number; description: string } {
  let score = 50 // Base score

  if (product.origin_country && countryData) {
    // Higher safety standards = higher score
    score = countryData.product_safety_standards
  } else if (product.origin_country) {
    score = 60 // Some origin info
  } else {
    score = 30 // No origin info
  }

  return {
    score,
    weight: 0.25,
    description: product.origin_country
      ? `Product originates from ${product.origin_country}`
      : 'Origin information unavailable',
  }
}

function calculateSafetyScore(
  product: ProductData,
  countryData: CountryIndicators | null
): { score: number; weight: number; description: string } {
  let score = 50

  if (countryData) {
    score = countryData.product_safety_standards
  }

  // Boost for known brands
  if (product.brand) {
    score = Math.min(100, score + 10)
  }

  return {
    score,
    weight: 0.30,
    description: 'Based on manufacturing standards and regulations',
  }
}

function calculateAuthenticityScore(
  product: ProductData,
  countryData: CountryIndicators | null
): { score: number; weight: number; description: string } {
  let score = 70 // Assume authentic unless red flags

  if (countryData) {
    // Lower counterfeit risk = higher authenticity score
    score = 100 - countryData.counterfeit_risk
  }

  // Trusted source bonus
  if (product.external_source === 'openfoodfacts') {
    score = Math.min(100, score + 10)
  }

  return {
    score,
    weight: 0.20,
    description: 'Counterfeit risk assessment based on origin',
  }
}

function calculateEnvironmentalScore(
  product: ProductData,
  countryData: CountryIndicators | null
): { score: number; weight: number; description: string } {
  let score = 50

  if (countryData) {
    score = countryData.environmental_score
  }

  return {
    score,
    weight: 0.15,
    description: 'Environmental practices and sustainability',
  }
}

function calculateEthicalScore(
  product: ProductData,
  countryData: CountryIndicators | null
): { score: number; weight: number; description: string } {
  let score = 50

  if (countryData) {
    // Combine labor rights and inverse of child labor risk
    score = Math.round(
      (countryData.labor_rights_score + (100 - countryData.child_labor_risk)) / 2
    )
  }

  return {
    score,
    weight: 0.10,
    description: 'Labor practices and ethical sourcing',
  }
}

function generateReasons(
  components: TrustScoreBreakdown['components'],
  total: number
): string[] {
  const reasons: string[] = []

  // Overall assessment
  if (total >= 85) {
    reasons.push('Excellent overall trust score')
  } else if (total >= 70) {
    reasons.push('Good trust indicators')
  } else if (total >= 50) {
    reasons.push('Moderate trust level')
  } else {
    reasons.push('Lower trust score - review carefully')
  }

  // Component-specific reasons
  if (components.safety.score >= 90) {
    reasons.push('High safety standards')
  } else if (components.safety.score < 60) {
    reasons.push('Safety standards may be lower')
  }

  if (components.authenticity.score >= 85) {
    reasons.push('Low counterfeit risk')
  } else if (components.authenticity.score < 60) {
    reasons.push('Elevated counterfeit risk')
  }

  if (components.environmental.score >= 80) {
    reasons.push('Strong environmental practices')
  } else if (components.environmental.score < 50) {
    reasons.push('Environmental concerns present')
  }

  if (components.ethical.score >= 80) {
    reasons.push('Good labor and ethical practices')
  } else if (components.ethical.score < 60) {
    reasons.push('Ethical sourcing concerns')
  }

  return reasons
}