// FILE: src/server/scoring/counterfeit.ts

interface CounterfeitAssessment {
  risk: 'low' | 'medium' | 'high'
  confidence: number
  indicators: string[]
  recommendation: string
}

export function assessCounterfeitRisk(
  product: {
    origin_country: string | null
    manufacturing_country: string | null
    brand: string | null
    external_source: string | null
  },
  countryRisk: number | null
): CounterfeitAssessment {
  const indicators: string[] = []
  let riskScore = 0

  // Country risk factor (0-100, higher = more risk)
  if (countryRisk !== null) {
    if (countryRisk >= 60) {
      riskScore += 40
      indicators.push('Higher counterfeit activity in origin country')
    } else if (countryRisk >= 40) {
      riskScore += 20
      indicators.push('Moderate counterfeit risk in region')
    } else {
      indicators.push('Low counterfeit activity in origin country')
    }
  } else {
    riskScore += 30
    indicators.push('Origin country information unavailable')
  }

  // Brand recognition
  const knownBrands = [
    'coca-cola', 'pepsi', 'nestle', 'unilever', 'danone', 'ferrero',
    'kinder', 'nutella', 'nivea', 'dove', 'apple', 'samsung',
    'centrale', 'lesieur', 'bimo', 'aicha'
  ]

  if (product.brand) {
    const brandLower = product.brand.toLowerCase()
    const isKnownBrand = knownBrands.some(b => brandLower.includes(b))
    
    if (isKnownBrand) {
      indicators.push('Recognized brand - verify packaging authenticity')
    } else {
      riskScore += 10
      indicators.push('Less known brand - harder to verify')
    }
  }

  // Data source verification
  if (product.external_source === 'openfoodfacts') {
    indicators.push('Verified product data from Open Food Facts')
  } else if (!product.external_source) {
    riskScore += 15
    indicators.push('Limited verification sources available')
  }

  // Manufacturing mismatch
  if (
    product.origin_country &&
    product.manufacturing_country &&
    product.origin_country !== product.manufacturing_country
  ) {
    indicators.push('Manufacturing location differs from brand origin')
  }

  // Determine risk level
  let risk: 'low' | 'medium' | 'high'
  let recommendation: string

  if (riskScore <= 25) {
    risk = 'low'
    recommendation = 'Product appears authentic. Standard verification recommended.'
  } else if (riskScore <= 50) {
    risk = 'medium'
    recommendation = 'Exercise caution. Verify packaging, labels, and purchase from authorized retailers.'
  } else {
    risk = 'high'
    recommendation = 'High risk detected. Only purchase from official retailers. Verify all authenticity markers.'
  }

  // Confidence based on available data
  const dataPoints = [
    product.origin_country,
    product.manufacturing_country,
    product.brand,
    product.external_source,
  ].filter(Boolean).length

  const confidence = Math.min(95, 40 + dataPoints * 15)

  return {
    risk,
    confidence,
    indicators,
    recommendation,
  }
}