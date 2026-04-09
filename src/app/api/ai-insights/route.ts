// FILE: src/app/api/ai-insights/route.ts
// Personalized AI product analysis — uses BOTH product data AND user health profile
// REFACTORED: same logic, cleaner organization, better type safety

import { NextResponse } from 'next/server'

// ── Types ─────────────────────────────────────────────────────────────────

export interface UserHealthProfile {
  age?: number | null
  has_diabetes?: boolean
  has_hypertension?: boolean
  has_heart_disease?: boolean
  is_pregnant?: boolean
  allergy_gluten?: boolean
  allergy_lactose?: boolean
  allergy_nuts?: boolean
  allergy_eggs?: boolean
  allergy_soy?: boolean
  allergy_shellfish?: boolean
  diet_vegan?: boolean
  diet_vegetarian?: boolean
  diet_halal?: boolean
  diet_kosher?: boolean
  diet_keto?: boolean
  goal_weight_loss?: boolean
  goal_muscle?: boolean
  goal_heart_health?: boolean
  goal_diabetes_mgmt?: boolean
  goal_general?: boolean
}

export interface AIInsightsPayload {
  name: string
  brand?: string | null
  category?: string | null
  origin_country?: string | null
  trust_score: number
  health_score: number
  health_grade: string
  additives_count: number
  high_risk_additives: string[]
  processed_level: string
  ingredients: string[]
  allergens: string[]
  nutrition: Record<string, number>
  user_profile?: UserHealthProfile | null
  is_organic?: boolean
}

export interface AIInsights {
  verdict: 'excellent' | 'good' | 'moderate' | 'poor'
  personalVerdict: 'safe' | 'caution' | 'avoid'
  personalReasons: string[]
  summary: string
  verdictReason: string
  keyBenefits: string[]
  keyRisks: string[]
  tipsForConsumption: string[]
}

// ── Helpers ────────────────────────────────────────────────────────────────

const COUNTRY: Record<string, string> = {
  MA: 'Morocco', US: 'United States', FR: 'France', DE: 'Germany', GB: 'United Kingdom',
  NL: 'Netherlands', ES: 'Spain', IT: 'Italy', CN: 'China', IN: 'India', TR: 'Turkey',
  JP: 'Japan', BR: 'Brazil', CA: 'Canada', AU: 'Australia', BE: 'Belgium',
}
const cn = (c?: string | null) => c ? (COUNTRY[c] || c) : 'Unknown origin'
const fmt = (n: number, dp = 1) => n.toFixed(dp)

const sugarVerdict = (g: number) =>
  g > 22.5 ? `very high (${fmt(g)}g/100g — WHO daily limit is 25g total)` :
  g > 12   ? `elevated (${fmt(g)}g/100g)` :
  g > 5    ? `moderate (${fmt(g)}g/100g)` :
  `low (${fmt(g)}g/100g) ✓`

const saltVerdict = (g: number) =>
  g > 1.5 ? `high (${fmt(g)}g/100g — NHS threshold 1.5g)` :
  g > 0.6 ? `moderate (${fmt(g)}g/100g)` :
  `low (${fmt(g)}g/100g) ✓`

const fatVerdict = (g: number) =>
  g > 17.5 ? `high (${fmt(g)}g/100g)` :
  g > 5    ? `moderate (${fmt(g)}g/100g)` :
  `low (${fmt(g)}g/100g) ✓`

// ── Personal verdict builder ──────────────────────────────────────────────

function buildPersonalVerdict(
  p: UserHealthProfile,
  su: number, sa: number, sf: number, fat: number, kc: number, pr: number,
  ing: string, allergens: string[], high_risk_additives: string[],
  additives_count: number, nutrition: Record<string, number>,
): { verdict: AIInsights['personalVerdict']; reasons: string[] } {
  const reasons: string[] = []
  let verdict: AIInsights['personalVerdict'] = 'safe'

  const escalate = (level: 'caution' | 'avoid') => {
    if (level === 'avoid') verdict = 'avoid'
    else if (verdict !== 'avoid') verdict = 'caution'
  }

  // ── Diabetes ────────────────────────────────────────────────────────
  if (p.has_diabetes || p.goal_diabetes_mgmt) {
    if (su > 20) {
      reasons.push(`⚠ AVOID: Very high sugar (${fmt(su)}g/100g) — dangerous for your diabetes management`)
      escalate('avoid')
    } else if (su > 10) {
      reasons.push(`⚠ CAUTION: Elevated sugar (${fmt(su)}g/100g) — limit portion size given your diabetes`)
      escalate('caution')
    } else {
      reasons.push(`✓ Sugar content (${fmt(su)}g/100g) is within safe range for diabetes management`)
    }
    if (/\b(corn syrup|high fructose|glucose syrup|maltose|dextrose)\b/.test(ing)) {
      reasons.push(`⚠ Contains hidden sugars in ingredients (corn syrup or glucose syrup) — spikes blood sugar rapidly`)
      escalate('caution')
    }
  }

  // ── Hypertension ────────────────────────────────────────────────────
  if (p.has_hypertension || p.goal_heart_health) {
    if (sa > 1.5) {
      reasons.push(`⚠ HIGH SALT: ${fmt(sa)}g/100g — exceeds NHS high-salt threshold; risky for your blood pressure`)
      escalate('caution')
    } else if (sa > 0.6) {
      reasons.push(`⚠ Moderate salt (${fmt(sa)}g/100g) — monitor daily total given hypertension`)
    } else {
      reasons.push(`✓ Low salt (${fmt(sa)}g/100g) — suitable for blood pressure management`)
    }
    if (sf > 5) {
      reasons.push(`⚠ High saturated fat (${fmt(sf)}g/100g) — increases cardiovascular risk`)
      escalate('caution')
    }
  }

  // ── Heart disease ───────────────────────────────────────────────────
  if (p.has_heart_disease) {
    if (sf > 5 || fat > 17.5) {
      reasons.push(`⚠ High fat content (total: ${fmt(fat)}g, saturated: ${fmt(sf)}g per 100g) — not recommended with your heart condition`)
      escalate('avoid')
    }
    if (high_risk_additives.some(e => ['E320', 'E321'].includes(e))) {
      reasons.push(`⚠ Contains BHA/BHT antioxidants — linked to cardiovascular effects`)
    }
  }

  // ── Pregnancy ───────────────────────────────────────────────────────
  if (p.is_pregnant) {
    if (high_risk_additives.some(e => ['E249', 'E250'].includes(e))) {
      reasons.push(`⚠ AVOID: Contains nitrites (${high_risk_additives.filter(e => ['E249', 'E250'].includes(e)).join(',')}) — not safe during pregnancy`)
      escalate('avoid')
    }
    if (/alcohol|wine|beer|spirits/.test(ing)) {
      reasons.push(`⚠ AVOID: Contains alcohol — absolutely not safe during pregnancy`)
      escalate('avoid')
    }
    if (/caffeine|guarana|coffee extract/.test(ing)) {
      reasons.push(`⚠ Contains caffeine — limit to under 200mg/day during pregnancy`)
      escalate('caution')
    }
    if (additives_count > 4) {
      reasons.push(`⚠ High additive count (${additives_count}) — prefer minimal-additive options during pregnancy`)
      escalate('caution')
    }
  }

  // ── Allergies ───────────────────────────────────────────────────────
  if (p.allergy_gluten && (/wheat|gluten|barley|rye|spelt/.test(ing) || allergens.some(a => /wheat|gluten/i.test(a)))) {
    reasons.push(`🚫 CONTAINS GLUTEN — you have a gluten allergy; do not consume`)
    escalate('avoid')
  }
  if (p.allergy_lactose && (/milk|lactose|cream|butter|whey|casein|cheese|dairy/.test(ing) || allergens.some(a => /milk|dairy|lactose/i.test(a)))) {
    reasons.push(`🚫 CONTAINS DAIRY/LACTOSE — you have a lactose allergy; do not consume`)
    escalate('avoid')
  }
  if (p.allergy_nuts && (/nut|almond|peanut|hazelnut|walnut|cashew/.test(ing) || allergens.some(a => /nut/i.test(a)))) {
    reasons.push(`🚫 CONTAINS NUTS — you have a nut allergy; do not consume`)
    escalate('avoid')
  }
  if (p.allergy_eggs && (/egg|albumin|mayonnaise/.test(ing) || allergens.some(a => /egg/i.test(a)))) {
    reasons.push(`🚫 CONTAINS EGGS — flagged based on your allergy profile`)
    escalate('avoid')
  }
  if (p.allergy_soy && (/soy|soya|tofu|tempeh/.test(ing) || allergens.some(a => /soy/i.test(a)))) {
    reasons.push(`🚫 CONTAINS SOY — flagged based on your allergy profile`)
    escalate('avoid')
  }
  if (p.allergy_shellfish && (/shellfish|shrimp|crab|lobster|oyster/.test(ing) || allergens.some(a => /shellfish|crustacean/i.test(a)))) {
    reasons.push(`🚫 CONTAINS SHELLFISH — flagged based on your allergy profile`)
    escalate('avoid')
  }

  // ── Dietary preferences ─────────────────────────────────────────────
  if (p.diet_vegan && /gelatin|lard|meat|beef|pork|chicken|fish|seafood|milk|egg|honey|casein|whey|carmine/.test(ing)) {
    reasons.push(`⚠ Not vegan — contains animal-derived ingredients`)
    escalate('caution')
  }
  if (p.diet_vegetarian && /meat|beef|pork|chicken|fish|seafood|gelatin|lard|tallow|anchovy/.test(ing)) {
    reasons.push(`⚠ Not vegetarian — contains meat or fish-derived ingredients`)
    escalate('caution')
  }
  if (p.diet_halal && /alcohol|pork|lard|gelatin|ham|bacon/.test(ing)) {
    reasons.push(`⚠ May not be halal — contains pork, alcohol or gelatin`)
    escalate('caution')
  }
  if (p.diet_kosher && /pork|shrimp|lobster|crab|shellfish|gelatin/.test(ing)) {
    reasons.push(`⚠ May not be kosher — contains non-kosher ingredients`)
    escalate('caution')
  }

  // ── Health goals ────────────────────────────────────────────────────
  if (p.goal_weight_loss) {
    if (kc > 350) {
      reasons.push(`⚠ High calorie density (${kc} kcal/100g) — conflicts with your weight loss goal`)
      escalate('caution')
    }
    if (su > 15) reasons.push(`⚠ High sugar promotes fat storage — not aligned with weight loss`)
  }
  if (p.goal_muscle) {
    if (pr >= 10) reasons.push(`✓ Good protein content (${fmt(pr)}g/100g) — supports your muscle building goal`)
    else if (pr < 5) reasons.push(`✗ Low protein (${fmt(pr)}g/100g) — not ideal for your muscle building goal`)
  }
  if (p.diet_keto) {
    const carbs = nutrition.carbohydrates ?? 0
    if (carbs > 10) {
      reasons.push(`⚠ High carbs (${fmt(carbs)}g/100g) — not compatible with ketogenic diet`)
      escalate('caution')
    }
  }

  // ── Age-based ───────────────────────────────────────────────────────
  if (p.age && p.age < 12) {
    if (/caffeine|guarana/.test(ing) || additives_count > 3) {
      reasons.push(`⚠ Not recommended for children under 12 — contains stimulants or excessive additives`)
      escalate('caution')
    }
  }
  if (p.age && p.age > 60) {
    if (sa > 1.2) reasons.push(`⚠ Salt level warrants extra caution for your age group (${fmt(sa)}g/100g)`)
    if (sf > 3) reasons.push(`⚠ Saturated fat warrants caution for cardiovascular health at your age`)
  }

  // ── Fallback ────────────────────────────────────────────────────────
  if (reasons.length === 0) {
    reasons.push(`✓ No conflicts detected with your health profile — this product appears suitable for you`)
  }

  return { verdict, reasons }
}

// ── Route handler ─────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const data: AIInsightsPayload = await req.json()

    const {
      name, brand, origin_country, trust_score, health_score,
      additives_count, high_risk_additives, processed_level, ingredients,
      allergens, nutrition, user_profile, is_organic,
    } = data

    const hasProfile = !!user_profile

    const su  = nutrition.sugars        ?? 0
    const sa  = nutrition.salt          ?? 0
    const fat = nutrition.fat           ?? 0
    const sf  = nutrition.saturated_fat ?? 0
    const pr  = nutrition.proteins      ?? 0
    const fi  = nutrition.fiber         ?? 0
    const kc  = nutrition.energy_kcal   ?? 0

    const ing = ingredients.map(i => i.toLowerCase()).join(' ')

    // ── 1. Generic verdict ────────────────────────────────────────────
    const verdict: AIInsights['verdict'] =
      health_score >= 80 && trust_score >= 80 ? 'excellent' :
      health_score >= 65 && trust_score >= 60 ? 'good' :
      health_score < 40 || additives_count > 5 ? 'poor' : 'moderate'

    // ── 2. Personalized verdict ───────────────────────────────────────
    let personalVerdict: AIInsights['personalVerdict'] = 'safe'
    let personalReasons: string[] = []

    if (hasProfile && user_profile) {
      const personal = buildPersonalVerdict(
        user_profile, su, sa, sf, fat, kc, pr,
        ing, allergens, high_risk_additives, additives_count, nutrition,
      )
      personalVerdict = personal.verdict
      personalReasons = personal.reasons
    }

    // ── 3. Data-driven summary ────────────────────────────────────────
    const summary = [
      `${name}${brand ? ` by ${brand}` : ''} (${cn(origin_country)}) `,
      `scores ${health_score}/100 for health and ${trust_score}/100 for trust. `,
      su > 0   ? `Sugar: ${sugarVerdict(su)}. ` : '',
      sa > 0   ? `Salt: ${saltVerdict(sa)}. ` : '',
      fat > 0  ? `Fat: ${fatVerdict(fat)}. ` : '',
      additives_count > 0
        ? `${additives_count} food additive${additives_count > 1 ? 's' : ''} detected${high_risk_additives.length > 0 ? ` (${high_risk_additives.length} high-risk: ${high_risk_additives.slice(0, 3).join(', ')})` : ''}. `
        : 'Minimal additives. ',
      processed_level === 'ultra' ? 'Classified as ultra-processed (NOVA 4). ' :
      processed_level === 'moderate' ? 'Moderately processed. ' : 'Minimally processed. ',
      is_organic ? 'Certified organic. ' : '',
    ].join('').trim()

    // ── 4. Verdict reason ─────────────────────────────────────────────
    let verdictReason = ''
    if (health_score >= 75) {
      verdictReason = `Good nutritional profile with ${su <= 5 ? 'low sugar' : 'moderate sugar'}, ${sa <= 0.6 ? 'low salt' : 'acceptable salt'}, and ${additives_count <= 2 ? 'minimal additives' : `${additives_count} additives`}.`
    } else {
      const issues: string[] = []
      if (su > 15) issues.push(`high sugar (${fmt(su)}g/100g)`)
      if (sa > 1.5) issues.push(`high salt (${fmt(sa)}g/100g)`)
      if (sf > 5) issues.push(`high saturated fat (${fmt(sf)}g/100g)`)
      if (additives_count > 3) issues.push(`${additives_count} additives`)
      if (processed_level === 'ultra') issues.push('ultra-processed classification')
      verdictReason = issues.length > 0
        ? `Health score lowered by: ${issues.join(', ')}.`
        : `Moderate profile with no single standout issue.`
    }

    // ── 5. Benefits ───────────────────────────────────────────────────
    const keyBenefits: string[] = []
    if (pr >= 10) keyBenefits.push(`High protein content (${fmt(pr)}g/100g) — supports muscle and satiety`)
    else if (pr >= 5) keyBenefits.push(`Decent protein (${fmt(pr)}g/100g)`)
    if (fi >= 6) keyBenefits.push(`Excellent fiber (${fmt(fi)}g/100g) — great for digestion`)
    else if (fi >= 3) keyBenefits.push(`Good fiber content (${fmt(fi)}g/100g)`)
    if (su <= 5) keyBenefits.push(`Low sugar (${fmt(su)}g/100g) — blood sugar friendly`)
    if (sa <= 0.3) keyBenefits.push(`Very low salt (${fmt(sa, 2)}g/100g)`)
    if (is_organic) keyBenefits.push('Certified organic — no synthetic pesticides')
    if (trust_score >= 80) keyBenefits.push(`High trust score (${trust_score}/100) — verified origin and brand`)
    if (additives_count === 0) keyBenefits.push('No food additives detected')
    if (keyBenefits.length === 0) keyBenefits.push('No major nutritional benefits identified')

    // ── 6. Risks ──────────────────────────────────────────────────────
    const keyRisks: string[] = []
    if (su > 22.5) keyRisks.push(`Very high sugar (${fmt(su)}g/100g) — WHO daily limit is 25g total`)
    else if (su > 12) keyRisks.push(`Elevated sugar (${fmt(su)}g/100g) — monitor consumption frequency`)
    if (sa > 1.5) keyRisks.push(`High salt (${fmt(sa)}g/100g) — hypertension risk with regular use`)
    if (sf > 5) keyRisks.push(`High saturated fat (${fmt(sf)}g/100g) — cardiovascular risk`)
    if (high_risk_additives.length > 0) keyRisks.push(`High-risk additives: ${high_risk_additives.join(', ')} — see ingredient breakdown`)
    if (processed_level === 'ultra') keyRisks.push('Ultra-processed product (NOVA 4) — associated with long-term health risks')
    if (trust_score < 50) keyRisks.push(`Low trust score (${trust_score}/100) — limited traceability data`)
    if (keyRisks.length === 0) keyRisks.push('No significant risks identified')

    // ── 7. Tips ───────────────────────────────────────────────────────
    const tipsForConsumption: string[] = []
    if (su > 12) tipsForConsumption.push(`Limit to occasional consumption — this product uses ${fmt(su)}g sugar per 100g`)
    if (sa > 0.6) tipsForConsumption.push('Track your daily sodium intake carefully if consuming regularly')
    if (additives_count > 3) tipsForConsumption.push('Consider alternatives with fewer additives for daily use')
    if (kc > 300 && user_profile?.goal_weight_loss) tipsForConsumption.push('High calorie density — keep portions small given your weight loss goal')
    if (user_profile?.goal_muscle && pr < 10) tipsForConsumption.push('Pair with a protein-rich food to meet your muscle-building targets')
    if (processed_level === 'ultra') tipsForConsumption.push('Reserve for occasional treats — not a daily staple')
    if (tipsForConsumption.length === 0) tipsForConsumption.push('Can be consumed as part of a balanced diet')

    return NextResponse.json({
      verdict, personalVerdict, personalReasons,
      summary, verdictReason, keyBenefits, keyRisks, tipsForConsumption,
    } satisfies AIInsights)

  } catch (error) {
    console.error('[ai-insights]', error)
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}