// FILE: src/lib/profile-completeness.ts

import type { UserHealthProfile } from '@/lib/supabase/queries/user-profile'

// We accept a superset — `full_name` may not exist on UserHealthProfile yet.
// If your type is strict and missing full_name, add it there or widen here.
export type ProfileForCompleteness = UserHealthProfile & {
  full_name?: string | null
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
  // Accept the explicit flag as a positive signal, OR any condition toggle.
  const conditions =
    profile.health_completed === true ||
    profile.has_diabetes === true ||
    profile.has_hypertension === true ||
    profile.has_heart_disease === true ||
    profile.is_pregnant === true

  // ── Allergies ─────────────────────────────────────────────
  const allergies =
    profile.allergy_gluten === true ||
    profile.allergy_lactose === true ||
    profile.allergy_nuts === true ||
    profile.allergy_eggs === true ||
    profile.allergy_soy === true ||
    profile.allergy_shellfish === true

  // ── Diet ──────────────────────────────────────────────────
  const diet =
    profile.diet_vegan === true ||
    profile.diet_vegetarian === true ||
    profile.diet_halal === true ||
    profile.diet_kosher === true ||
    profile.diet_keto === true

  // ── Goals (excluding goal_general — it defaults true) ─────
  const goals =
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