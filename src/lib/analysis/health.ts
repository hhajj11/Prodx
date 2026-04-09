// FILE: src/lib/analysis/health.ts
// Health scoring engine — computes nutrition metrics, health grade, and NOVA processing level
// REFACTORED: added profile-aware score adjustments, cleaner structure

import type { UserHealthProfile } from '@/lib/supabase/queries/user-profile'

export interface NutritionFacts {
  energy_kcal?:   number  // per 100g
  fat?:           number  // g per 100g
  saturated_fat?: number
  sugars?:        number
  salt?:          number
  sodium?:        number  // mg per 100g
  fiber?:         number
  proteins?:      number
  carbohydrates?: number
}

export type MetricLevel = 'low' | 'moderate' | 'high'
export type HealthGrade = 'A' | 'B' | 'C' | 'D' | 'E'

export interface HealthMetric {
  label: string
  value: number
  unit: string
  level: MetricLevel
  levelLabel: string
  percentage: number   // 0-100 for progress bar
  color: string
  bgColor: string
  description: string
  inversed: boolean    // true = high is good (protein, fiber)
}

export interface HealthMetrics {
  score: number
  grade: HealthGrade
  gradeColor: string
  gradeBg: string
  gradeLabel: string
  metrics: HealthMetric[]
  processedLevel: 'minimal' | 'low' | 'moderate' | 'ultra'
  processLabel: string
  processColor: string
  hasData: boolean
  // Profile-aware additions
  profileAdjusted: boolean
  profileWarnings: string[]
}

// ── Color helpers ─────────────────────────────────────────────────────────

const danger   = (lv: MetricLevel) => lv === 'low' ? '#1A6B3C' : lv === 'moderate' ? '#C17B2F' : '#C43B3B'
const dangerBg = (lv: MetricLevel) => lv === 'low' ? 'rgba(26,107,60,.08)' : lv === 'moderate' ? 'rgba(193,123,47,.08)' : 'rgba(196,59,59,.08)'
const good     = (lv: MetricLevel) => lv === 'high' ? '#1A6B3C' : lv === 'moderate' ? '#C17B2F' : '#C43B3B'
const goodBg   = (lv: MetricLevel) => lv === 'high' ? 'rgba(26,107,60,.08)' : lv === 'moderate' ? 'rgba(193,123,47,.08)' : 'rgba(196,59,59,.08)'

// ── Level thresholds ──────────────────────────────────────────────────────

const sugarLevel  = (g: number): MetricLevel => g <= 5   ? 'low' : g <= 15  ? 'moderate' : 'high'
const fatLevel    = (g: number): MetricLevel => g <= 3   ? 'low' : g <= 20  ? 'moderate' : 'high'
const satFatLevel = (g: number): MetricLevel => g <= 1.5 ? 'low' : g <= 5   ? 'moderate' : 'high'
const saltLevel   = (g: number): MetricLevel => g <= 0.3 ? 'low' : g <= 1.5 ? 'moderate' : 'high'
const kcalLevel   = (k: number): MetricLevel => k <= 100 ? 'low' : k <= 300 ? 'moderate' : 'high'
const proteinLv   = (g: number): MetricLevel => g >= 10  ? 'high': g >= 5   ? 'moderate' : 'low'
const fiberLv     = (g: number): MetricLevel => g >= 6   ? 'high': g >= 3   ? 'moderate' : 'low'

// ── Build a single metric ─────────────────────────────────────────────────

function buildMetric(
  label: string, value: number, unit: string, maxRef: number,
  levelFn: (v: number) => MetricLevel,
  colorFn: (lv: MetricLevel) => string,
  bgFn: (lv: MetricLevel) => string,
  descFn: (lv: MetricLevel) => string,
  inversed: boolean,
): HealthMetric {
  const lv = levelFn(value)
  const levelLabel = inversed
    ? (lv === 'high' ? 'High' : lv === 'moderate' ? 'Moderate' : 'Low')
    : (lv === 'low' ? 'Low' : lv === 'moderate' ? 'Moderate' : 'High')

  return {
    label, value, unit, level: lv, levelLabel,
    percentage: Math.min(100, (value / maxRef) * 100),
    color: colorFn(lv), bgColor: bgFn(lv),
    description: descFn(lv),
    inversed,
  }
}

// ── Main function ─────────────────────────────────────────────────────────

export function computeHealthMetrics(
  nutrition: NutritionFacts,
  additives_count = 0,
  userProfile?: UserHealthProfile | null,
): HealthMetrics {
  const hasData = Object.values(nutrition).some(v => v !== undefined)
  const metrics: HealthMetric[] = []
  const profileWarnings: string[] = []

  const saltVal = nutrition.salt ?? (nutrition.sodium ? nutrition.sodium / 400 : undefined)

  // Build metrics array
  if (nutrition.sugars !== undefined) {
    metrics.push(buildMetric('Sugar', nutrition.sugars, 'g/100g', 30, sugarLevel, danger, dangerBg,
      lv => lv === 'low' ? 'Low sugar — a healthy choice' : lv === 'moderate' ? 'Moderate sugar — watch daily intake' : 'High sugar — consume sparingly', false))
  }
  if (nutrition.fat !== undefined) {
    metrics.push(buildMetric('Fat', nutrition.fat, 'g/100g', 40, fatLevel, danger, dangerBg,
      lv => lv === 'low' ? 'Low fat content' : lv === 'moderate' ? 'Moderate fat content' : 'High fat — monitor total daily intake', false))
  }
  if (nutrition.saturated_fat !== undefined) {
    metrics.push(buildMetric('Sat. Fat', nutrition.saturated_fat, 'g/100g', 15, satFatLevel, danger, dangerBg,
      lv => lv === 'low' ? 'Low saturated fat' : lv === 'moderate' ? 'Moderate saturated fat' : 'High saturated fat — cardiovascular risk', false))
  }
  if (saltVal !== undefined) {
    metrics.push(buildMetric('Salt', Math.round(saltVal * 100) / 100, 'g/100g', 3, saltLevel, danger, dangerBg,
      lv => lv === 'low' ? 'Low sodium content' : lv === 'moderate' ? 'Moderate salt — watch daily total' : 'High salt — hypertension risk', false))
  }
  if (nutrition.energy_kcal !== undefined) {
    metrics.push(buildMetric('Calories', nutrition.energy_kcal, 'kcal/100g', 500, kcalLevel, danger, dangerBg,
      _ => `${nutrition.energy_kcal} kcal per 100 g`, false))
  }
  if (nutrition.proteins !== undefined) {
    metrics.push(buildMetric('Protein', nutrition.proteins, 'g/100g', 20, proteinLv, good, goodBg,
      lv => lv === 'high' ? 'High protein — great for muscle & satiety' : lv === 'moderate' ? 'Moderate protein content' : 'Low protein content', true))
  }
  if (nutrition.fiber !== undefined) {
    metrics.push(buildMetric('Fiber', nutrition.fiber, 'g/100g', 10, fiberLv, good, goodBg,
      lv => lv === 'high' ? 'High fiber — excellent for digestion' : lv === 'moderate' ? 'Good fiber content' : 'Low fiber content', true))
  }

  // ── Health score computation ─────────────────────────────────────
  let score = 100
  const su = nutrition.sugars        ?? 0
  const sf = nutrition.saturated_fat ?? 0
  const sl = saltVal                 ?? 0
  const kc = nutrition.energy_kcal   ?? 0
  const pr = nutrition.proteins      ?? 0
  const fi = nutrition.fiber         ?? 0

  // Penalties
  if (su > 30) score -= 25; else if (su > 15) score -= 15; else if (su > 5) score -= 5
  if (sf > 5)  score -= 15; else if (sf > 1.5) score -= 8
  if (sl > 1.5) score -= 15; else if (sl > 0.6) score -= 8
  if (kc > 400) score -= 8
  if (additives_count > 5) score -= 22
  else if (additives_count > 2) score -= 12
  else if (additives_count > 0) score -= 5

  // Bonuses
  if (pr > 10) score += 10; else if (pr > 5) score += 5
  if (fi > 6)  score += 10; else if (fi > 3) score += 5

  // ── Profile-aware adjustments ─────────────────────────────────────
  let profileAdjusted = false

  if (userProfile) {
    profileAdjusted = true

    // Diabetics: sugar matters more
    if (userProfile.has_diabetes || userProfile.goal_diabetes_mgmt) {
      if (su > 10) { score -= 10; profileWarnings.push('Extra penalty: high sugar for diabetes') }
    }
    // Hypertension: salt matters more
    if (userProfile.has_hypertension || userProfile.goal_heart_health) {
      if (sl > 0.6) { score -= 8; profileWarnings.push('Extra penalty: elevated salt for hypertension') }
    }
    // Heart disease: saturated fat matters more
    if (userProfile.has_heart_disease) {
      if (sf > 3) { score -= 10; profileWarnings.push('Extra penalty: saturated fat for heart condition') }
    }
    // Weight loss: calories matter more
    if (userProfile.goal_weight_loss) {
      if (kc > 300) { score -= 5; profileWarnings.push('Extra penalty: high calorie density for weight loss') }
    }
    // Muscle: protein bonus
    if (userProfile.goal_muscle) {
      if (pr >= 15) { score += 5; profileWarnings.push('Bonus: high protein for muscle building') }
    }
  }

  score = Math.max(0, Math.min(100, score))

  // ── Grade ───────────────────────────────────────────────────────────
  const grade: HealthGrade = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 45 ? 'C' : score >= 25 ? 'D' : 'E'
  const gradeBg = grade === 'A' ? '#1A6B3C' : grade === 'B' ? '#4A9B6F' : grade === 'C' ? '#C17B2F' : grade === 'D' ? '#D9612A' : '#C43B3B'
  const gradeLabel = grade === 'A' ? 'Excellent' : grade === 'B' ? 'Good' : grade === 'C' ? 'Moderate' : grade === 'D' ? 'Poor' : 'Very Poor'

  // ── Processing level ────────────────────────────────────────────────
  const processedLevel: HealthMetrics['processedLevel'] =
    additives_count > 5 ? 'ultra' : additives_count > 2 ? 'moderate' : additives_count > 0 ? 'low' : 'minimal'

  const processLabel =
    processedLevel === 'ultra'    ? 'Ultra-processed (NOVA 4)' :
    processedLevel === 'moderate' ? 'Processed (NOVA 3)' :
    processedLevel === 'low'      ? 'Lightly processed (NOVA 2)' :
    'Minimally processed (NOVA 1)'

  const processColor =
    processedLevel === 'ultra'    ? '#C43B3B' :
    processedLevel === 'moderate' ? '#C17B2F' :
    processedLevel === 'low'      ? '#8BAB30' : '#1A6B3C'

  return {
    score, grade, gradeColor: '#fff', gradeBg, gradeLabel,
    metrics, processedLevel, processLabel, processColor, hasData,
    profileAdjusted, profileWarnings,
  }
}