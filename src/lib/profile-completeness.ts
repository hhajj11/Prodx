// FILE: src/lib/profile-completeness.ts
//
// FIX #4: Profile page — nothing saves if no option is selected.
//
// ROOT CAUSE: The old completeness logic treated "no option selected" as
// "incomplete." But the user may have intentionally left a section empty
// (no allergies, no diet, no conditions, no specific goals). The app has
// *_none flags (health_none, allergy_none, diet_none, goal_none) that
// should be recognized as a valid "completed" state for each section.
//
// SOLUTION: Accept *_none flags as positive completion signals, so clicking
// "None" or explicitly skipping a section still marks it as complete.

import type { UserHealthProfile } from '@/lib/supabase/queries/user-profile'

// We accept a superset — `full_name` and *_none fields may not exist
// on every version of UserHealthProfile.
export type ProfileForCompleteness = UserHealthProfile & {
  full_name?: string | null
  health_none?: boolean
  allergy_none?: boolean
  diet_none?: boolean
  goal_none?: boolean
}

export interface SectionStatus {
  key: 'personal' | 'conditions' | 'allergies' | 'diet' | 'goals'
  label: string
  complete: boolean
}

export interface ProfileCompleteness {
  sections: SectionStatus[]
  completedCount: number
  totalCount: number
  percentage: number        // 0–100, integer
  isComplete: boolean       // true when ALL sections done
  healthCompletedFlag: boolean // mirrors profile.health_completed
}

export function computeProfileCompleteness(
  profile: ProfileForCompleteness | null,
): ProfileCompleteness {
  // No profile loaded yet → all zero, nothing complete.
  if (!profile) {
    return {
      sections: [
        { key: 'personal',   label: 'Personal information', complete: false },
        { key: 'conditions', label: 'Health conditions',    complete: false },
        { key: 'allergies',  label: 'Allergies',            complete: false },
        { key: 'diet',       label: 'Dietary preferences',  complete: false },
        { key: 'goals',      label: 'Health goals',         complete: false },
      ],
      completedCount: 0,
      totalCount: 5,
      percentage: 0,
      isComplete: false,
      healthCompletedFlag: false,
    }
  }

  // ── Personal ──────────────────────────────────────────────
  const personal =
    !!profile.full_name && profile.full_name.trim().length > 0 &&
    !!profile.country && profile.country.trim().length > 0 &&
    profile.age != null && profile.age > 0

  // ── Conditions ────────────────────────────────────────────
  // Accept the explicit "none" flag, the health_completed flag,
  // OR any condition toggle being set.
  const conditions =
    profile.health_completed === true ||
    (profile as ProfileForCompleteness).health_none === true ||
    profile.has_diabetes === true ||
    profile.has_hypertension === true ||
    profile.has_heart_disease === true ||
    profile.is_pregnant === true

  // ── Allergies ─────────────────────────────────────────────
  // Accept explicit "none" flag OR any allergy toggle.
  const allergies =
    (profile as ProfileForCompleteness).allergy_none === true ||
    profile.allergy_gluten === true ||
    profile.allergy_lactose === true ||
    profile.allergy_nuts === true ||
    profile.allergy_eggs === true ||
    profile.allergy_soy === true ||
    profile.allergy_shellfish === true

  // ── Diet ──────────────────────────────────────────────────
  // Accept explicit "none" flag OR any diet toggle.
  const diet =
    (profile as ProfileForCompleteness).diet_none === true ||
    profile.diet_vegan === true ||
    profile.diet_vegetarian === true ||
    profile.diet_halal === true ||
    profile.diet_kosher === true ||
    profile.diet_keto === true

  // ── Goals ─────────────────────────────────────────────────
  // Accept explicit "none" flag, goal_general, OR any specific goal.
  const goals =
    (profile as ProfileForCompleteness).goal_none === true ||
    profile.goal_general === true ||
    profile.goal_weight_loss === true ||
    profile.goal_muscle === true ||
    profile.goal_heart_health === true ||
    profile.goal_diabetes_mgmt === true

  const sections: SectionStatus[] = [
    { key: 'personal',   label: 'Personal information', complete: personal },
    { key: 'conditions', label: 'Health conditions',    complete: conditions },
    { key: 'allergies',  label: 'Allergies',            complete: allergies },
    { key: 'diet',       label: 'Dietary preferences',  complete: diet },
    { key: 'goals',      label: 'Health goals',         complete: goals },
  ]

  const completedCount = sections.filter(s => s.complete).length
  const totalCount = sections.length
  const percentage = Math.round((completedCount / totalCount) * 100)

  return {
    sections,
    completedCount,
    totalCount,
    percentage,
    isComplete: completedCount === totalCount,
    healthCompletedFlag: profile.health_completed === true,
  }
}