// FILE: src/lib/scoring/safety.ts
// Product safety assessment — category-based safety checks
// UNCHANGED logic — just cleaner formatting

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

  const isFood = ['food', 'beverage', 'snack', 'chocolate', 'dairy', 'cereal', 'confection', 'bakery', 'meat', 'seafood']
    .some(kw => categoryLower.includes(kw))

  // ── Food products ───────────────────────────────────────────────────
  if (isFood) {
    suitable.push('General population')
    considerations.push('Check expiration date before consumption')
    considerations.push('Store according to package instructions')

    if (nameLower.includes('chocolate') || nameLower.includes('cocoa')) {
      allergens.push('May contain milk')
      allergens.push('May contain soy')
      allergens.push('May contain tree nuts')
      notRecommended.push('Dogs and cats (toxic to pets)')
    }

    if (categoryLower.includes('dairy') || nameLower.includes('milk') || nameLower.includes('yogurt')) {
      allergens.push('Contains dairy/lactose')
      notRecommended.push('People with lactose intolerance (unless lactose-free)')
      notRecommended.push('Those with dairy allergies')
    }

    if (nameLower.includes('nut') || nameLower.includes('hazelnut') || nameLower.includes('peanut')) {
      allergens.push('Contains nuts')
      notRecommended.push('People with nut allergies')
      considerations.push('Severe allergy risk - check packaging for cross-contamination warnings')
    }

    if (nameLower.includes('coffee') || nameLower.includes('cola') || nameLower.includes('energy')) {
      notRecommended.push('Young children under 12')
      notRecommended.push('Pregnant women (consult doctor)')
      notRecommended.push('People sensitive to caffeine')
      considerations.push('Contains caffeine - may affect sleep')
    }

    if (['candy', 'soda', 'juice', 'snack'].some(kw => nameLower.includes(kw) || categoryLower.includes(kw))) {
      notRecommended.push('Diabetics (monitor sugar intake)')
      considerations.push('High sugar content - consume in moderation')
    }
  }

  // ── Water ───────────────────────────────────────────────────────────
  if (categoryLower.includes('beverage') && (nameLower.includes('water') || nameLower.includes('eau'))) {
    suitable.push('Everyone - essential hydration')
    suitable.push('All ages')
    considerations.push('Check seal integrity before opening')
  }

  // ── Personal care ───────────────────────────────────────────────────
  if (['personal care', 'skincare', 'cosmetic'].some(kw => categoryLower.includes(kw)) ||
      ['soap', 'shampoo', 'cream', 'lotion'].some(kw => nameLower.includes(kw))) {
    suitable.push('Adults')
    considerations.push('Perform patch test if you have sensitive skin')
    considerations.push('Avoid contact with eyes')
    notRecommended.push('People with known allergies to ingredients')
  }

  // ── Household ───────────────────────────────────────────────────────
  if (categoryLower.includes('household') || ['bleach', 'detergent', 'cleaner'].some(kw => nameLower.includes(kw))) {
    suitable.push('Adult household use only')
    notRecommended.push('Children')
    notRecommended.push('Direct skin contact')
    notRecommended.push('Ingestion (toxic)')
    considerations.push('Keep out of reach of children')
    considerations.push('Use in well-ventilated areas')
    considerations.push('Wear gloves when handling')
  }

  // ── Electronics ─────────────────────────────────────────────────────
  if (categoryLower.includes('electronics')) {
    suitable.push('General consumers')
    considerations.push('Follow manufacturer safety guidelines')
    considerations.push('Keep away from water')
    notRecommended.push('Young children without supervision')
  }

  // ── Default ─────────────────────────────────────────────────────────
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