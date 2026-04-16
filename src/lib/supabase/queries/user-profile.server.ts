// FILE: src/lib/supabase/queries/user-profile.ts
// Canonical query layer for health profile.
// - getHealthProfile: fetch with auto-upsert if row is missing
// - updateHealthProfile: always upsert (never plain update) so missing rows are created
// - ensureProfileExists: lightweight upsert called right after registration
// - saveStepPartial: per-step autosave so "Continue" never loses data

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
 */
export async function updateHealthProfile(
  userId: string,
  profile: Partial<UserHealthProfile>,
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        ...profile,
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
 */
export async function saveStepPartial(
  userId: string,
  partial: Partial<UserHealthProfile>,
): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, ...partial, updated_at: new Date().toISOString() },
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