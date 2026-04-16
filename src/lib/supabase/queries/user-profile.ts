// FILE: src/lib/supabase/queries/user-profile.ts
//
// FIX #4 & #5: Profile save + data persistence fixes.
//
// CHANGES:
//   - updateHealthProfile now properly saves even when no options are selected
//     by setting the corresponding *_none flag to true.
//   - saveStepPartial properly handles "none selected" state by setting
//     the *_none flag for the relevant section.
//   - All boolean fields default to false (never null).
//   - getHealthProfile always returns a valid object (auto-creates row if missing).

import { createClient } from '@/lib/supabase/client'

// ── Type ────────────────────────────────────────────────────────────────────

export interface UserHealthProfile {
  // Basics
  age: number | null
  country: string | null
  country_code: string | null
  full_name: string | null
  interests: string[] | null

  // Conditions
  has_diabetes: boolean
  has_hypertension: boolean
  has_heart_disease: boolean
  is_pregnant: boolean
  health_none: boolean        // user explicitly chose "None" for conditions

  // Allergies
  allergy_gluten: boolean
  allergy_lactose: boolean
  allergy_nuts: boolean
  allergy_eggs: boolean
  allergy_soy: boolean
  allergy_shellfish: boolean
  allergy_none: boolean       // user explicitly chose "None" for allergies

  // Diet
  diet_vegan: boolean
  diet_vegetarian: boolean
  diet_halal: boolean
  diet_kosher: boolean
  diet_keto: boolean
  diet_none: boolean          // user explicitly chose "None" for diet

  // Goals
  goal_weight_loss: boolean
  goal_muscle: boolean
  goal_heart_health: boolean
  goal_diabetes_mgmt: boolean
  goal_general: boolean
  goal_none: boolean          // user explicitly chose "None" for goals

  // Meta
  health_notes: string | null
  health_completed: boolean
}

// ── Defaults ────────────────────────────────────────────────────────────────

export const HEALTH_DEFAULTS: UserHealthProfile = {
  age: null, country: null, country_code: null, full_name: null, interests: null,
  has_diabetes: false, has_hypertension: false, has_heart_disease: false,
  is_pregnant: false, health_none: false,
  allergy_gluten: false, allergy_lactose: false, allergy_nuts: false,
  allergy_eggs: false, allergy_soy: false, allergy_shellfish: false, allergy_none: false,
  diet_vegan: false, diet_vegetarian: false, diet_halal: false,
  diet_kosher: false, diet_keto: false, diet_none: false,
  goal_weight_loss: false, goal_muscle: false, goal_heart_health: false,
  goal_diabetes_mgmt: false, goal_general: false, goal_none: false,
  health_notes: null,
  health_completed: false,
}

// Fields to SELECT from the profiles table
const HEALTH_SELECT = `
  age, country, country_code, full_name, interests,
  has_diabetes, has_hypertension, has_heart_disease, is_pregnant, health_none,
  allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish, allergy_none,
  diet_vegan, diet_vegetarian, diet_halal, diet_kosher, diet_keto, diet_none,
  goal_weight_loss, goal_muscle, goal_heart_health, goal_diabetes_mgmt, goal_general, goal_none,
  health_notes, health_completed
`

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Coerce any null/undefined booleans to false so the UI never shows null toggles */
function normalizeProfile(data: Record<string, unknown>): UserHealthProfile {
  const boolKeys: (keyof UserHealthProfile)[] = [
    'has_diabetes', 'has_hypertension', 'has_heart_disease', 'is_pregnant', 'health_none',
    'allergy_gluten', 'allergy_lactose', 'allergy_nuts', 'allergy_eggs', 'allergy_soy', 'allergy_shellfish', 'allergy_none',
    'diet_vegan', 'diet_vegetarian', 'diet_halal', 'diet_kosher', 'diet_keto', 'diet_none',
    'goal_weight_loss', 'goal_muscle', 'goal_heart_health', 'goal_diabetes_mgmt', 'goal_general', 'goal_none',
    'health_completed',
  ]
  const result: UserHealthProfile = { ...HEALTH_DEFAULTS, ...data } as UserHealthProfile
  for (const key of boolKeys) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((result as any)[key] == null) (result as any)[key] = false
  }
  return result
}

/**
 * FIX #4: Detect when no options were selected in a section and set
 * the corresponding *_none flag so the save still registers as "completed."
 */
function applyNoneFlags(profile: Partial<UserHealthProfile>): Partial<UserHealthProfile> {
  const p = { ...profile }

  // Conditions: if no condition is true, set health_none
  const hasCondition = p.has_diabetes || p.has_hypertension || p.has_heart_disease || p.is_pregnant
  if (hasCondition === false && p.health_none !== true) {
    // Only set health_none if the field was explicitly included in the partial
    // (i.e., the user was on the conditions step)
    if ('has_diabetes' in p || 'has_hypertension' in p || 'has_heart_disease' in p || 'is_pregnant' in p) {
      p.health_none = true
    }
  }

  // Allergies: if no allergy is true, set allergy_none
  const hasAllergy = p.allergy_gluten || p.allergy_lactose || p.allergy_nuts || p.allergy_eggs || p.allergy_soy || p.allergy_shellfish
  if (hasAllergy === false && p.allergy_none !== true) {
    if ('allergy_gluten' in p || 'allergy_lactose' in p || 'allergy_nuts' in p || 'allergy_eggs' in p || 'allergy_soy' in p || 'allergy_shellfish' in p) {
      p.allergy_none = true
    }
  }

  // Diet: if no diet is true, set diet_none
  const hasDiet = p.diet_vegan || p.diet_vegetarian || p.diet_halal || p.diet_kosher || p.diet_keto
  if (hasDiet === false && p.diet_none !== true) {
    if ('diet_vegan' in p || 'diet_vegetarian' in p || 'diet_halal' in p || 'diet_kosher' in p || 'diet_keto' in p) {
      p.diet_none = true
    }
  }

  // Goals: if no goal is true, set goal_none
  const hasGoal = p.goal_weight_loss || p.goal_muscle || p.goal_heart_health || p.goal_diabetes_mgmt
  if (hasGoal === false && p.goal_general !== true && p.goal_none !== true) {
    if ('goal_weight_loss' in p || 'goal_muscle' in p || 'goal_heart_health' in p || 'goal_diabetes_mgmt' in p) {
      p.goal_none = true
    }
  }

  return p
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Fetch the health portion of the user's profile.
 * If no row exists (brand-new user), we insert one and return defaults.
 * Never throws — always returns a valid UserHealthProfile.
 */
export async function getHealthProfile(userId: string): Promise<UserHealthProfile> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('profiles')
    .select(HEALTH_SELECT)
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('[getHealthProfile] select error:', error.message)
  }

  if (!data) {
    // Row doesn't exist — create a minimal row so future upserts work correctly.
    const { error: insertErr } = await supabase
      .from('profiles')
      .upsert({ id: userId, updated_at: new Date().toISOString() }, { onConflict: 'id' })

    if (insertErr) {
      console.error('[getHealthProfile] upsert error:', insertErr.message)
    }

    return { ...HEALTH_DEFAULTS }
  }

  return normalizeProfile(data as Record<string, unknown>)
}

/**
 * Save the full health profile. Always uses upsert so it works
 * whether or not a profile row already exists.
 *
 * FIX: Applies *_none flags automatically when no options are selected,
 * so the save always persists even if the user left sections empty.
 */
export async function updateHealthProfile(
  userId: string,
  profile: Partial<UserHealthProfile>,
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()

  // Apply "none" flags for sections where no option was selected
  const normalized = applyNoneFlags(profile)

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        ...normalized,
        health_completed: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )

  if (error) {
    console.error('[updateHealthProfile] error:', error.message)
    return { success: false, error: error.message }
  }

  return { success: true }
}

/**
 * Autosave a single step's worth of fields without marking health_completed.
 * Called by each "Next →" click so data is never lost mid-flow.
 *
 * FIX: Also applies *_none flags so partial saves register correctly.
 */
export async function saveStepPartial(
  userId: string,
  partial: Partial<UserHealthProfile>,
): Promise<void> {
  const supabase = createClient()

  // Apply "none" flags for sections where no option was selected
  const normalized = applyNoneFlags(partial)

  const { error } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, ...normalized, updated_at: new Date().toISOString() },
      { onConflict: 'id' },
    )

  if (error) {
    console.error('[saveStepPartial] error:', error.message)
  }
}

/**
 * Called right after a new user registers (before they've done anything else).
 * Ensures the profiles row exists so all subsequent queries succeed.
 * Safe to call multiple times — uses ignoreDuplicates.
 */
export async function ensureProfileExists(
  userId: string,
  meta?: { fullName?: string; email?: string },
): Promise<void> {
  const supabase = createClient()

  const fullName =
    meta?.fullName ||
    (meta?.email ? meta.email.split('@')[0] : null)

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        full_name: fullName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    )

  if (error) {
    console.error('[ensureProfileExists] error:', error.message)
  }
}

// ── Convenience helpers ─────────────────────────────────────────────────────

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