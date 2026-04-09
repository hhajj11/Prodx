// FILE: src/lib/supabase/queries/user-profile.ts
// Database operations for user health profiles

import { createClient } from '@/lib/supabase/client'

export interface UserHealthProfile {
  // Demographics
  age: number | null
  country: string | null
  country_code: string | null
  // Health conditions
  has_diabetes: boolean
  has_hypertension: boolean
  has_heart_disease: boolean
  is_pregnant: boolean
  // Allergies
  allergy_gluten: boolean
  allergy_lactose: boolean
  allergy_nuts: boolean
  allergy_eggs: boolean
  allergy_soy: boolean
  allergy_shellfish: boolean
  // Diet
  diet_vegan: boolean
  diet_vegetarian: boolean
  diet_halal: boolean
  diet_kosher: boolean
  diet_keto: boolean
  // Goals
  goal_weight_loss: boolean
  goal_muscle: boolean
  goal_heart_health: boolean
  goal_diabetes_mgmt: boolean
  goal_general: boolean
  // Meta
  health_notes: string | null
  health_completed: boolean
}

export const HEALTH_FIELDS = `
  age, country, country_code,
  has_diabetes, has_hypertension, has_heart_disease, is_pregnant,
  allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish,
  diet_vegan, diet_vegetarian, diet_halal, diet_kosher, diet_keto,
  goal_weight_loss, goal_muscle, goal_heart_health, goal_diabetes_mgmt, goal_general,
  health_notes, health_completed
`

// ── Client-side (browser) ─────────────────────────────────────────────────

export async function getHealthProfile(userId: string): Promise<UserHealthProfile | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select(HEALTH_FIELDS)
    .eq('id', userId)
    .single()

  if (error || !data) return null
  return data as UserHealthProfile
}

export async function updateHealthProfile(
  userId: string,
  profile: Partial<UserHealthProfile>,
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  const { error } = await supabase
    .from('profiles')
    .update({
      ...profile,
      health_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)

  if (error) return { success: false, error: error.message }
  return { success: true }
}

// ── Helpers ───────────────────────────────────────────────────────────────

export function hasActiveConditions(profile: UserHealthProfile): boolean {
  return (
    profile.has_diabetes ||
    profile.has_hypertension ||
    profile.has_heart_disease ||
    profile.is_pregnant
  )
}

export function getActiveAllergies(profile: UserHealthProfile): string[] {
  const allergies: string[] = []
  if (profile.allergy_gluten) allergies.push('Gluten')
  if (profile.allergy_lactose) allergies.push('Lactose')
  if (profile.allergy_nuts) allergies.push('Nuts')
  if (profile.allergy_eggs) allergies.push('Eggs')
  if (profile.allergy_soy) allergies.push('Soy')
  if (profile.allergy_shellfish) allergies.push('Shellfish')
  return allergies
}

export function getActiveDiets(profile: UserHealthProfile): string[] {
  const diets: string[] = []
  if (profile.diet_vegan) diets.push('Vegan')
  if (profile.diet_vegetarian) diets.push('Vegetarian')
  if (profile.diet_halal) diets.push('Halal')
  if (profile.diet_kosher) diets.push('Kosher')
  if (profile.diet_keto) diets.push('Keto')
  return diets
}

export function getActiveGoals(profile: UserHealthProfile): string[] {
  const goals: string[] = []
  if (profile.goal_weight_loss) goals.push('Weight Loss')
  if (profile.goal_muscle) goals.push('Muscle Building')
  if (profile.goal_heart_health) goals.push('Heart Health')
  if (profile.goal_diabetes_mgmt) goals.push('Diabetes Management')
  if (profile.goal_general) goals.push('General Wellness')
  return goals
}