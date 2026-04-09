// FILE: src/lib/analysis/ingredients.ts
// Ingredient classifier with additive database and risk assessment
// REFACTORED: cleaner structure, same proven logic, no changes to DB entries

export type RiskLevel = 'low' | 'moderate' | 'high' | 'unknown'
export type IngredientRole =
  | 'sugar' | 'fat' | 'protein' | 'preservative' | 'colorant'
  | 'emulsifier' | 'sweetener' | 'flavor' | 'thickener'
  | 'antioxidant' | 'acidity_regulator' | 'vitamin' | 'mineral'
  | 'natural' | 'other'

export interface IngredientAnalysis {
  name: string
  risk: RiskLevel
  role: IngredientRole
  healthImpact: string
  isAdditive: boolean
  eNumber?: string
}

export interface IngredientStats {
  total: number
  high: number
  moderate: number
  low: number
  additives: number
  sugars: number
  highRisk: string[]         // E-numbers or names of high-risk ingredients
  highRiskAdditives: string[] // Only E-numbers of high-risk additives
}

// ── Additive Database ─────────────────────────────────────────────────────

type AdditiveEntry = { risk: RiskLevel; role: IngredientRole; healthImpact: string; name: string }

const ADDITIVE_DB: Record<string, AdditiveEntry> = {
  // Colorants
  e100:  { risk: 'low',      role: 'colorant',          healthImpact: 'Natural turmeric colorant, generally safe',                                name: 'curcumin' },
  e101:  { risk: 'low',      role: 'vitamin',           healthImpact: 'Vitamin B2 (Riboflavin), safe and nutritious',                             name: 'riboflavin' },
  e102:  { risk: 'high',     role: 'colorant',          healthImpact: 'May cause hyperactivity in children; banned in several countries',          name: 'tartrazine' },
  e104:  { risk: 'moderate', role: 'colorant',          healthImpact: 'May cause hyperactivity in sensitive individuals',                          name: 'quinoline yellow' },
  e110:  { risk: 'high',     role: 'colorant',          healthImpact: 'Linked to hyperactivity; not recommended for children',                    name: 'sunset yellow fcf' },
  e120:  { risk: 'moderate', role: 'colorant',          healthImpact: 'Derived from insects; not suitable for vegans/vegetarians',                name: 'cochineal' },
  e122:  { risk: 'moderate', role: 'colorant',          healthImpact: 'May cause hyperactivity in children',                                      name: 'azorubine' },
  e123:  { risk: 'high',     role: 'colorant',          healthImpact: 'Banned in US; associated with potential health risks',                     name: 'amaranth' },
  e124:  { risk: 'high',     role: 'colorant',          healthImpact: 'Causes hyperactivity; banned in US and Norway',                            name: 'ponceau 4r' },
  e127:  { risk: 'high',     role: 'colorant',          healthImpact: 'May disrupt thyroid function',                                             name: 'erythrosine' },
  e129:  { risk: 'high',     role: 'colorant',          healthImpact: 'Linked to hyperactivity and ADHD in children',                             name: 'allura red ac' },
  e133:  { risk: 'moderate', role: 'colorant',          healthImpact: 'May cause allergic reactions in aspirin-sensitive individuals',            name: 'brilliant blue fcf' },
  e150a: { risk: 'low',      role: 'colorant',          healthImpact: 'Plain caramel color, generally safe',                                      name: 'plain caramel' },
  e150d: { risk: 'moderate', role: 'colorant',          healthImpact: 'Contains 4-MEI, a potential carcinogen at high doses',                     name: 'sulfite ammonia caramel' },
  e160a: { risk: 'low',      role: 'colorant',          healthImpact: 'Beta-carotene; safe antioxidant and vitamin A precursor',                  name: 'beta-carotene' },
  e171:  { risk: 'moderate', role: 'colorant',          healthImpact: 'Titanium dioxide nanoparticles; under safety review in EU',                name: 'titanium dioxide' },
  // Preservatives
  e200:  { risk: 'low',      role: 'preservative',      healthImpact: 'Naturally occurring sorbic acid; generally safe',                          name: 'sorbic acid' },
  e202:  { risk: 'low',      role: 'preservative',      healthImpact: 'Generally safe; may cause mild reactions in rare cases',                   name: 'potassium sorbate' },
  e210:  { risk: 'moderate', role: 'preservative',      healthImpact: 'May trigger asthma; forms benzene when combined with vitamin C',           name: 'benzoic acid' },
  e211:  { risk: 'high',     role: 'preservative',      healthImpact: 'Forms carcinogenic benzene with Vitamin C; hyperactivity in children',     name: 'sodium benzoate' },
  e220:  { risk: 'moderate', role: 'preservative',      healthImpact: 'Sulfur dioxide; can trigger asthma and allergic reactions',                name: 'sulphur dioxide' },
  e221:  { risk: 'moderate', role: 'preservative',      healthImpact: 'Sulfite; potential asthma trigger in sensitive individuals',               name: 'sodium sulphite' },
  e249:  { risk: 'high',     role: 'preservative',      healthImpact: 'Nitrite; may form carcinogenic nitrosamines when heated',                  name: 'potassium nitrite' },
  e250:  { risk: 'high',     role: 'preservative',      healthImpact: 'Sodium nitrite; carcinogenic nitrosamine formation risk',                  name: 'sodium nitrite' },
  e251:  { risk: 'moderate', role: 'preservative',      healthImpact: 'Nitrate; converts to nitrite in the body; limit intake',                   name: 'sodium nitrate' },
  e252:  { risk: 'moderate', role: 'preservative',      healthImpact: 'Potassium nitrate; limit intake, especially for children',                 name: 'potassium nitrate' },
  e282:  { risk: 'low',      role: 'preservative',      healthImpact: 'Generally safe antimold agent; common in bread',                           name: 'calcium propionate' },
  // Antioxidants
  e300:  { risk: 'low',      role: 'antioxidant',       healthImpact: 'Ascorbic acid (Vitamin C); nutritionally beneficial',                      name: 'ascorbic acid' },
  e301:  { risk: 'low',      role: 'antioxidant',       healthImpact: 'Sodium ascorbate (Vitamin C); beneficial antioxidant',                     name: 'sodium ascorbate' },
  e306:  { risk: 'low',      role: 'antioxidant',       healthImpact: 'Mixed tocopherols (Vitamin E); natural and beneficial',                    name: 'tocopherols' },
  e310:  { risk: 'moderate', role: 'antioxidant',       healthImpact: 'Propyl gallate; synthetic; may cause allergic reactions',                  name: 'propyl gallate' },
  e319:  { risk: 'moderate', role: 'antioxidant',       healthImpact: 'TBHQ; synthetic antioxidant; suspected endocrine disruptor',               name: 'tbhq' },
  e320:  { risk: 'high',     role: 'antioxidant',       healthImpact: 'BHA; possible carcinogen; endocrine disruption at high doses',             name: 'bha' },
  e321:  { risk: 'high',     role: 'antioxidant',       healthImpact: 'BHT; possible carcinogen; linked to liver effects in high doses',          name: 'bht' },
  // Acidity regulators
  e330:  { risk: 'low',      role: 'acidity_regulator',  healthImpact: 'Citric acid; naturally occurring in citrus fruits, generally safe',       name: 'citric acid' },
  e331:  { risk: 'low',      role: 'acidity_regulator',  healthImpact: 'Sodium citrates; generally safe',                                        name: 'sodium citrates' },
  e334:  { risk: 'low',      role: 'acidity_regulator',  healthImpact: 'Tartaric acid; naturally found in grapes, safe',                         name: 'tartaric acid' },
  e338:  { risk: 'moderate', role: 'acidity_regulator',  healthImpact: 'Phosphoric acid; excess may affect bone density over time',               name: 'phosphoric acid' },
  // Emulsifiers & Thickeners
  e322:  { risk: 'low',      role: 'emulsifier',        healthImpact: 'Lecithin; natural emulsifier from soy or sunflower, safe',                 name: 'lecithin' },
  e407:  { risk: 'moderate', role: 'thickener',         healthImpact: 'Carrageenan; may cause gut inflammation in sensitive individuals',          name: 'carrageenan' },
  e412:  { risk: 'low',      role: 'thickener',         healthImpact: 'Guar gum; natural fiber; may aid digestion',                               name: 'guar gum' },
  e415:  { risk: 'low',      role: 'thickener',         healthImpact: 'Xanthan gum; fermented; generally safe',                                   name: 'xanthan gum' },
  e440:  { risk: 'low',      role: 'thickener',         healthImpact: 'Pectin; natural fiber from fruit, beneficial for digestion',               name: 'pectin' },
  e471:  { risk: 'moderate', role: 'emulsifier',        healthImpact: 'Mono/diglycerides; animal or plant origin often unclear',                  name: 'mono- and diglycerides' },
  e476:  { risk: 'low',      role: 'emulsifier',        healthImpact: 'PGPR (Polyglycerol polyricinoleate); generally safe in small amounts',      name: 'pgpr' },
  // Sweeteners
  e950:  { risk: 'low',      role: 'sweetener',         healthImpact: 'Acesulfame-K; 200x sweeter than sugar; generally recognized as safe',      name: 'acesulfame potassium' },
  e951:  { risk: 'moderate', role: 'sweetener',         healthImpact: 'Aspartame; controversial; must avoid if PKU diagnosed',                    name: 'aspartame' },
  e952:  { risk: 'moderate', role: 'sweetener',         healthImpact: 'Cyclamate; banned in US and Canada; under review elsewhere',               name: 'cyclamate' },
  e954:  { risk: 'moderate', role: 'sweetener',         healthImpact: 'Saccharin; oldest artificial sweetener; debated safety profile',           name: 'saccharin' },
  e955:  { risk: 'low',      role: 'sweetener',         healthImpact: 'Sucralose; derived from sugar; generally recognized as safe',              name: 'sucralose' },
  e960:  { risk: 'low',      role: 'sweetener',         healthImpact: 'Steviol glycosides (Stevia); plant-derived, safe natural sweetener',       name: 'steviol glycosides' },
  e968:  { risk: 'low',      role: 'sweetener',         healthImpact: 'Erythritol; natural sugar alcohol; minimal glycemic impact',               name: 'erythritol' },
  // Flavor enhancers
  e621:  { risk: 'moderate', role: 'flavor',            healthImpact: 'MSG; may cause sensitivity in some people; generally safe',                name: 'monosodium glutamate' },
  e627:  { risk: 'moderate', role: 'flavor',            healthImpact: 'Disodium guanylate; often paired with MSG; asthma concerns',               name: 'disodium guanylate' },
  e631:  { risk: 'moderate', role: 'flavor',            healthImpact: 'Disodium inosinate; often paired with MSG; asthma concerns',               name: 'disodium inosinate' },
}

// ── Keyword databases ─────────────────────────────────────────────────────

const SUGAR_KW      = ['sugar', 'sucrose', 'fructose', 'glucose', 'corn syrup', 'high fructose', 'dextrose', 'maltose', 'honey', 'agave', 'molasses', 'maple syrup', 'invert sugar', 'cane sugar', 'brown sugar', 'icing sugar']
const ARTIFICIAL_KW = ['artificial flavor', 'artificial colour', 'artificial color', 'artificial sweetener', 'artificial aroma', 'synthetic']
const PRESERV_KW    = ['sodium benzoate', 'potassium sorbate', 'calcium propionate', 'citric acid', 'acetic acid', 'lactic acid', 'tartaric acid', 'propionic acid']
const VITAMIN_KW    = ['vitamin', 'niacin', 'riboflavin', 'thiamin', 'folate', 'folic acid', 'biotin', 'pantothenic', 'ascorbic', 'tocopherol', 'retinol', 'calciferol']
const MINERAL_KW    = ['iron', 'zinc', 'calcium carbonate', 'magnesium', 'phosphorus', 'selenium', 'manganese', 'copper sulfate', 'chromium', 'iodide']
const PROTEIN_KW    = ['whey', 'casein', 'soy protein', 'pea protein', 'collagen', 'gelatin', 'hydrolyzed protein', 'milk protein']
const GRAIN_KW      = ['flour', 'wheat', 'oat', 'corn starch', 'rice', 'barley', 'rye', 'starch', 'semolina', 'bulgur']

function matchKeywords(lower: string, keywords: string[]): boolean {
  return keywords.some(k => lower.includes(k))
}

// ── Classifier ────────────────────────────────────────────────────────────

export function classifyIngredient(ingredient: string): IngredientAnalysis {
  const lower = ingredient.toLowerCase().trim()

  // 1. Check E-number pattern
  const eMatch = lower.match(/\be(\d{3,4}[a-z]?)\b/i)
  if (eMatch) {
    const key = `e${eMatch[1].toLowerCase()}`
    const db = ADDITIVE_DB[key]
    if (db) {
      return { name: ingredient, risk: db.risk, role: db.role, healthImpact: db.healthImpact, isAdditive: true, eNumber: eMatch[0].toUpperCase() }
    }
    return { name: ingredient, risk: 'moderate', role: 'other', healthImpact: 'Food additive; specific safety data unavailable', isAdditive: true, eNumber: eMatch[0].toUpperCase() }
  }

  // 2. Check additive names in DB
  for (const [key, val] of Object.entries(ADDITIVE_DB)) {
    if (lower.includes(val.name)) {
      return { name: ingredient, risk: val.risk, role: val.role, healthImpact: val.healthImpact, isAdditive: true, eNumber: key.replace('e', 'E') }
    }
  }

  // 3. Rule-based classification
  if (lower.includes('high fructose corn syrup') || lower.includes('hfcs'))
    return { name: ingredient, risk: 'high', role: 'sugar', healthImpact: 'Highly processed sugar; strongly linked to metabolic disorders and obesity', isAdditive: false }

  if (matchKeywords(lower, SUGAR_KW))
    return { name: ingredient, risk: 'moderate', role: 'sugar', healthImpact: 'Added sugar; excess consumption linked to obesity, diabetes and dental caries', isAdditive: false }

  if (lower.includes('trans fat') || lower.includes('partially hydrogenated') || lower.includes('hydrogenated'))
    return { name: ingredient, risk: 'high', role: 'fat', healthImpact: 'Trans fat; strongly linked to cardiovascular disease and increased LDL cholesterol', isAdditive: false }

  if (lower.includes('palm oil') || lower.includes('palm kernel'))
    return { name: ingredient, risk: 'moderate', role: 'fat', healthImpact: 'Palm oil; high in saturated fat; environmental and deforestation concerns', isAdditive: false }

  if (matchKeywords(lower, ARTIFICIAL_KW))
    return { name: ingredient, risk: 'moderate', role: 'flavor', healthImpact: 'Artificial flavoring or coloring; source and long-term safety not always disclosed', isAdditive: true }

  if (matchKeywords(lower, VITAMIN_KW))
    return { name: ingredient, risk: 'low', role: 'vitamin', healthImpact: 'Added vitamins; nutritionally beneficial', isAdditive: false }

  if (matchKeywords(lower, MINERAL_KW))
    return { name: ingredient, risk: 'low', role: 'mineral', healthImpact: 'Mineral supplement; nutritionally beneficial in regulated amounts', isAdditive: false }

  if (matchKeywords(lower, PROTEIN_KW))
    return { name: ingredient, risk: 'low', role: 'protein', healthImpact: 'Protein source; generally beneficial for muscle and tissue maintenance', isAdditive: false }

  if (matchKeywords(lower, PRESERV_KW))
    return { name: ingredient, risk: 'low', role: 'preservative', healthImpact: 'Common preservative; generally safe in regulated amounts', isAdditive: false }

  if (matchKeywords(lower, GRAIN_KW))
    return { name: ingredient, risk: 'low', role: 'natural', healthImpact: 'Grain-derived ingredient; primary carbohydrate source', isAdditive: false }

  if (lower.includes('salt') || lower.includes('sodium chloride'))
    return { name: ingredient, risk: 'moderate', role: 'other', healthImpact: 'Sodium; excess linked to hypertension and cardiovascular disease', isAdditive: false }

  if (lower === 'water' || lower === 'aqua' || lower.startsWith('water '))
    return { name: ingredient, risk: 'low', role: 'natural', healthImpact: 'Water — safe', isAdditive: false }

  return { name: ingredient, risk: 'unknown', role: 'natural', healthImpact: 'Natural ingredient; safety depends on quantity and individual context', isAdditive: false }
}

export function classifyIngredients(ingredients: string[]): IngredientAnalysis[] {
  return ingredients.map(classifyIngredient)
}

export function getIngredientStats(analyses: IngredientAnalysis[]): IngredientStats {
  const high     = analyses.filter(a => a.risk === 'high').length
  const moderate = analyses.filter(a => a.risk === 'moderate').length
  const low      = analyses.filter(a => a.risk === 'low').length
  const additives = analyses.filter(a => a.isAdditive).length
  const sugars   = analyses.filter(a => a.role === 'sugar').length
  const highRisk = analyses.filter(a => a.risk === 'high').map(a => a.eNumber || a.name).filter(Boolean)
  const highRiskAdditives = analyses
    .filter(a => a.risk === 'high' && a.isAdditive && a.eNumber)
    .map(a => a.eNumber!)

  return { total: analyses.length, high, moderate, low, additives, sugars, highRisk, highRiskAdditives }
}