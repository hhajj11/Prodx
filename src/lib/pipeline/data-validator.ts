// FILE: src/lib/pipeline/data-validator.ts
// Step 2 of the data pipeline: validate normalized data, flag missing/invalid fields

import type { NormalizedProduct, NormalizedNutrition } from './data-normalizer'

export type ValidationSeverity = 'error' | 'warning' | 'info'

export interface ValidationIssue {
  field: string
  message: string
  severity: ValidationSeverity
}

export interface ValidationResult {
  valid: boolean
  issues: ValidationIssue[]
  completeness: number  // 0-100 percentage of data completeness
  dataQuality: 'high' | 'medium' | 'low'
}

// ── Field-level validators ────────────────────────────────────────────────

function validateBarcode(barcode: string): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!barcode || barcode.trim().length === 0) {
    issues.push({ field: 'barcode', message: 'Barcode is missing', severity: 'error' })
  } else if (!/^\d{8,14}$/.test(barcode.trim())) {
    issues.push({ field: 'barcode', message: 'Barcode format invalid (expected 8-14 digits)', severity: 'warning' })
  }
  return issues
}

function validateName(name: string): ValidationIssue[] {
  if (!name || name.trim().length === 0 || name === 'Unknown Product') {
    return [{ field: 'name', message: 'Product name is missing or generic', severity: 'warning' }]
  }
  return []
}

function validateNutrition(nutrition: NormalizedNutrition): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  // Check for any nutrition data at all
  const hasAny = Object.values(nutrition).some(v => v !== null)
  if (!hasAny) {
    issues.push({ field: 'nutrition', message: 'No nutritional data available', severity: 'warning' })
    return issues
  }

  // Range checks (per 100g)
  const checks: { key: keyof NormalizedNutrition; max: number; label: string }[] = [
    { key: 'energy_kcal',   max: 900,  label: 'Calories' },
    { key: 'fat',           max: 100,  label: 'Fat' },
    { key: 'saturated_fat', max: 100,  label: 'Saturated fat' },
    { key: 'sugars',        max: 100,  label: 'Sugars' },
    { key: 'salt',          max: 50,   label: 'Salt' },
    { key: 'proteins',      max: 100,  label: 'Proteins' },
    { key: 'fiber',         max: 100,  label: 'Fiber' },
    { key: 'carbohydrates', max: 100,  label: 'Carbohydrates' },
  ]

  for (const { key, max, label } of checks) {
    const val = nutrition[key]
    if (val !== null) {
      if (val < 0) {
        issues.push({ field: `nutrition.${key}`, message: `${label} has negative value (${val})`, severity: 'error' })
      } else if (val > max) {
        issues.push({ field: `nutrition.${key}`, message: `${label} value (${val}) exceeds maximum (${max}/100g)`, severity: 'warning' })
      }
    }
  }

  // Cross-validation: saturated fat <= total fat
  if (nutrition.fat !== null && nutrition.saturated_fat !== null) {
    if (nutrition.saturated_fat > nutrition.fat) {
      issues.push({ field: 'nutrition.saturated_fat', message: 'Saturated fat exceeds total fat', severity: 'warning' })
    }
  }

  // Cross-validation: sugars <= carbohydrates
  if (nutrition.carbohydrates !== null && nutrition.sugars !== null) {
    if (nutrition.sugars > nutrition.carbohydrates) {
      issues.push({ field: 'nutrition.sugars', message: 'Sugars exceed total carbohydrates', severity: 'warning' })
    }
  }

  return issues
}

function validateIngredients(ingredients: string[]): ValidationIssue[] {
  if (ingredients.length === 0) {
    return [{ field: 'ingredients', message: 'No ingredients list available', severity: 'warning' }]
  }
  if (ingredients.length === 1 && ingredients[0].length > 200) {
    return [{ field: 'ingredients', message: 'Ingredients may not have been properly parsed', severity: 'info' }]
  }
  return []
}

// ── Completeness scoring ──────────────────────────────────────────────────

function calculateCompleteness(product: NormalizedProduct): number {
  const fields: { key: string; weight: number; check: () => boolean }[] = [
    { key: 'name',                weight: 10, check: () => !!product.name && product.name !== 'Unknown Product' },
    { key: 'brand',               weight: 8,  check: () => !!product.brand },
    { key: 'category',            weight: 5,  check: () => !!product.category },
    { key: 'image_url',           weight: 5,  check: () => !!product.image_url },
    { key: 'origin_country',      weight: 8,  check: () => !!product.origin_country },
    { key: 'manufacturing_country',weight: 5, check: () => !!product.manufacturing_country },
    { key: 'ingredients',         weight: 15, check: () => product.ingredients.length > 0 },
    { key: 'allergens',           weight: 8,  check: () => product.allergens.length > 0 },
    { key: 'nutrition.energy',    weight: 8,  check: () => product.nutrition.energy_kcal !== null },
    { key: 'nutrition.fat',       weight: 5,  check: () => product.nutrition.fat !== null },
    { key: 'nutrition.sugars',    weight: 8,  check: () => product.nutrition.sugars !== null },
    { key: 'nutrition.salt',      weight: 5,  check: () => product.nutrition.salt !== null },
    { key: 'nutrition.proteins',  weight: 5,  check: () => product.nutrition.proteins !== null },
    { key: 'nutrition.fiber',     weight: 5,  check: () => product.nutrition.fiber !== null },
  ]

  const totalWeight = fields.reduce((sum, f) => sum + f.weight, 0)
  const earnedWeight = fields.reduce((sum, f) => sum + (f.check() ? f.weight : 0), 0)

  return Math.round((earnedWeight / totalWeight) * 100)
}

// ── Main validator ────────────────────────────────────────────────────────

export function validateProduct(product: NormalizedProduct): ValidationResult {
  const issues: ValidationIssue[] = [
    ...validateBarcode(product.barcode),
    ...validateName(product.name),
    ...validateNutrition(product.nutrition),
    ...validateIngredients(product.ingredients),
  ]

  // Additional field checks
  if (!product.origin_country) {
    issues.push({ field: 'origin_country', message: 'Origin country unknown — limits trust analysis', severity: 'info' })
  }
  if (!product.brand) {
    issues.push({ field: 'brand', message: 'Brand not identified', severity: 'info' })
  }

  const hasErrors = issues.some(i => i.severity === 'error')
  const completeness = calculateCompleteness(product)
  const dataQuality: ValidationResult['dataQuality'] =
    completeness >= 70 ? 'high' : completeness >= 40 ? 'medium' : 'low'

  return {
    valid: !hasErrors,
    issues,
    completeness,
    dataQuality,
  }
}