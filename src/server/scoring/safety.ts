// FILE: src/server/scoring/safety.ts

export interface SafetyAssessment {
  suitable_for: string[]
  not_recommended_for: string[]
  allergen_warnings: string[]
  special_considerations: string[]
}

export function assessProductSafety(product: {
  name: string
  category: string | null
  brand: string | null
}): SafetyAssessment {
  const suitable: string[] = []
  const notRecommended: string[] = []
  const allergens: string[] = []
  const considerations: string[] = []

  const nameLower = product.name.toLowerCase()
  const categoryLower = product.category?.toLowerCase() || ''

  // Food products
  if (
    categoryLower.includes('food') ||
    categoryLower.includes('beverage') ||
    categoryLower.includes('snack') ||
    categoryLower.includes('chocolate') ||
    categoryLower.includes('dairy')
  ) {
    suitable.push('General population')
    considerations.push('Check expiration date before consumption')
    considerations.push('Store according to package instructions')

    // Chocolate/Cocoa products
    if (nameLower.includes('chocolate') || nameLower.includes('cocoa')) {
      allergens.push('May contain milk')
      allergens.push('May contain soy')
      allergens.push('May contain tree nuts')
      notRecommended.push('Dogs and cats (toxic to pets)')
    }

    // Dairy products
    if (categoryLower.includes('dairy') || nameLower.includes('milk') || nameLower.includes('yogurt')) {
      allergens.push('Contains dairy/lactose')
      notRecommended.push('People with lactose intolerance (unless lactose-free)')
      notRecommended.push('Those with dairy allergies')
    }

    // Nuts
    if (nameLower.includes('nut') || nameLower.includes('hazelnut') || nameLower.includes('peanut')) {
      allergens.push('Contains nuts')
      notRecommended.push('People with nut allergies')
      considerations.push('Severe allergy risk - check packaging for cross-contamination warnings')
    }

    // Caffeinated beverages
    if (nameLower.includes('coffee') || nameLower.includes('cola') || nameLower.includes('tea')) {
      notRecommended.push('Young children under 12')
      notRecommended.push('Pregnant women (consult doctor)')
      notRecommended.push('People sensitive to caffeine')
      considerations.push('Contains caffeine - may affect sleep')
    }

    // Sugary products
    if (
      nameLower.includes('candy') ||
      nameLower.includes('soda') ||
      nameLower.includes('juice') ||
      categoryLower.includes('snack')
    ) {
      notRecommended.push('Diabetics (monitor sugar intake)')
      considerations.push('High sugar content - consume in moderation')
    }
  }

  // Water
  if (categoryLower.includes('beverage') && (nameLower.includes('water') || nameLower.includes('eau'))) {
    suitable.push('Everyone - essential hydration')
    suitable.push('All ages')
    considerations.push('Check seal integrity before opening')
  }

  // Personal care products
  if (
    categoryLower.includes('personal care') ||
    categoryLower.includes('skincare') ||
    nameLower.includes('soap') ||
    nameLower.includes('shampoo')
  ) {
    suitable.push('Adults')
    considerations.push('Perform patch test if you have sensitive skin')
    considerations.push('Avoid contact with eyes')
    notRecommended.push('People with known allergies to ingredients')
  }

  // Household products
  if (categoryLower.includes('household') || nameLower.includes('bleach') || nameLower.includes('detergent')) {
    suitable.push('Adult household use only')
    notRecommended.push('Children')
    notRecommended.push('Direct skin contact')
    notRecommended.push('Ingestion (toxic)')
    considerations.push('Keep out of reach of children')
    considerations.push('Use in well-ventilated areas')
    considerations.push('Wear gloves when handling')
  }

  // Electronics
  if (categoryLower.includes('electronics')) {
    suitable.push('General consumers')
    considerations.push('Follow manufacturer safety guidelines')
    considerations.push('Keep away from water')
    notRecommended.push('Young children without supervision')
  }

  // Default for unknown categories
  if (suitable.length === 0) {
    suitable.push('General use (review specific product information)')
  }

  return {
    suitable_for: suitable,
    not_recommended_for: notRecommended,
    allergen_warnings: allergens,
    special_considerations: considerations,
  }
}