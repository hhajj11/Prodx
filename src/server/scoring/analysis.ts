// FILE: src/server/scoring/analysis.ts

export interface ProductAnalysis {
  positives: string[]
  negatives: string[]
  neutral: string[]
}

export function analyzeProduct(
  trustScore: number,
  counterfeitRisk: 'low' | 'medium' | 'high',
  countryData: {
    labor_rights_score: number
    environmental_score: number
    product_safety_standards: number
  } | null,
  product: {
    origin_country: string | null
    brand: string | null
    external_source: string | null
  }
): ProductAnalysis {
  const positives: string[] = []
  const negatives: string[] = []
  const neutral: string[] = []

  // Trust score analysis
  if (trustScore >= 80) {
    positives.push('High trust score indicates reliable product')
  } else if (trustScore >= 60) {
    neutral.push('Moderate trust score - generally reliable')
  } else {
    negatives.push('Lower trust score - additional verification recommended')
  }

  // Counterfeit risk
  if (counterfeitRisk === 'low') {
    positives.push('Low counterfeit risk')
  } else if (counterfeitRisk === 'medium') {
    neutral.push('Moderate counterfeit risk - verify authenticity')
  } else {
    negatives.push('High counterfeit risk - purchase from authorized retailers only')
  }

  // Country indicators
  if (countryData) {
    // Safety standards
    if (countryData.product_safety_standards >= 90) {
      positives.push('Excellent safety and quality standards')
    } else if (countryData.product_safety_standards >= 70) {
      positives.push('Good safety standards')
    } else if (countryData.product_safety_standards < 60) {
      negatives.push('Lower safety standards in manufacturing country')
    }

    // Environmental
    if (countryData.environmental_score >= 80) {
      positives.push('Strong environmental practices')
    } else if (countryData.environmental_score >= 60) {
      neutral.push('Moderate environmental impact')
    } else {
      negatives.push('Environmental concerns in production')
    }

    // Labor rights
    if (countryData.labor_rights_score >= 80) {
      positives.push('Good labor and ethical practices')
    } else if (countryData.labor_rights_score >= 60) {
      neutral.push('Acceptable labor practices')
    } else {
      negatives.push('Potential ethical sourcing concerns')
    }
  }

  // Brand recognition
  if (product.brand) {
    positives.push('Branded product with traceable manufacturer')
  } else {
    neutral.push('Unbranded product')
  }

  // Data verification
  if (product.external_source === 'openfoodfacts') {
    positives.push('Product verified through Open Food Facts database')
  }

  // Origin transparency
  if (product.origin_country) {
    positives.push('Clear origin information available')
  } else {
    negatives.push('Limited origin information')
  }

  return {
    positives,
    negatives,
    neutral,
  }
}