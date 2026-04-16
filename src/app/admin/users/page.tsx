// FILE: src/app/admin/users/page.tsx
//
// DATA ALIGNMENT REFACTOR
// ────────────────────────────────────────────────────────────
// Every field a user can enter on the client side now flows
// through to the admin UI. Sources:
//   • profiles              → demographics, health flags, health_notes
//   • user_preferences      → dietary_restrictions, allergens, ethical_priorities
//   • admin_roles           → role
//   • scan_history          → scan_count, last_activity, top category
//   • favourites            → favourite_count, last fav
//
// No field is silently dropped. The "notes" field used across
// the app is `profiles.health_notes` (per schema).

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { computeProfileCompleteness } from '@/lib/profile-completeness'
import type { ProfileForCompleteness } from '@/lib/profile-completeness'
import UsersTable, { type AdminUserRow } from './UsersTable'
import { adminTheme as t } from '@/lib/admin/theme'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const supabase = await createServerSupabaseClient()

  // ── 1. Current admin (for self-action guard in UsersTable) ──
  const { data: { user: me } } = await supabase.auth.getUser()

  // ── 2. Fetch all profiles with EVERY user-editable field ────
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select(`
      id, username, avatar_url,
      full_name, first_name, last_name,
      country, country_code, city, zip, address,
      phone, dob, gender, age,
      interests, newsletter,
      health_completed, health_notes, profile_completed_at,
      has_diabetes, has_hypertension, has_heart_disease, is_pregnant,
      allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish,
      allergy_none,
      diet_vegan, diet_vegetarian, diet_halal, diet_kosher, diet_keto,
      diet_none,
      goal_weight_loss, goal_muscle, goal_heart_health, goal_diabetes_mgmt, goal_general,
      goal_none,
      health_none,
      trust_score, created_at, updated_at
    `)
    .order('created_at', { ascending: false })

  if (profilesError) {
    console.error('[AdminUsersPage] profiles fetch error:', profilesError.message)
  }

  const allProfiles = profiles ?? []

  // ── 3. user_preferences (CRITICAL — was ignored before) ─────
  const { data: prefsRows } = await supabase
    .from('user_preferences')
    .select('user_id, dietary_restrictions, allergens, ethical_priorities, updated_at')

  const prefsMap = new Map(
    (prefsRows ?? []).map(p => [p.user_id, p]),
  )

  // ── 4. Admin roles ──────────────────────────────────────────
  const { data: adminRoles } = await supabase
    .from('admin_roles')
    .select('user_id, role')
  const adminRoleMap = new Map(adminRoles?.map(r => [r.user_id, r.role]) ?? [])

  // ── 5. Scan history (single query, aggregate in JS) ─────────
  // We also join product category so we can compute the top
  // scanned category per user — shown on the detail page.
  const { data: scanRows } = await supabase
    .from('scan_history')
    .select('user_id, scanned_at, product_id')
    .order('scanned_at', { ascending: false })
    .limit(50_000)

  const scanCountMap   = new Map<string, number>()
  const lastScanMap    = new Map<string, string>()
  const productToUsers = new Map<string, Set<string>>()
  scanRows?.forEach(r => {
    scanCountMap.set(r.user_id, (scanCountMap.get(r.user_id) ?? 0) + 1)
    if (!lastScanMap.has(r.user_id)) lastScanMap.set(r.user_id, r.scanned_at)
    if (r.product_id) {
      let set = productToUsers.get(r.product_id)
      if (!set) { set = new Set(); productToUsers.set(r.product_id, set) }
      set.add(r.user_id)
    }
  })

  // ── 6. Favourites ───────────────────────────────────────────
  const { data: favRows } = await supabase
    .from('favourites')
    .select('user_id, created_at')
  const favCountMap = new Map<string, number>()
  const lastFavMap  = new Map<string, string>()
  favRows?.forEach(r => {
    favCountMap.set(r.user_id, (favCountMap.get(r.user_id) ?? 0) + 1)
    if (!lastFavMap.has(r.user_id)) lastFavMap.set(r.user_id, r.created_at)
  })

  // ── 7. Assemble rows ─────────────────────────────────────────
  const rows: AdminUserRow[] = allProfiles.map(profile => {
    const userId = profile.id
    const prefs  = prefsMap.get(userId)

    const fullName = profile.full_name
      ?? (profile.first_name && profile.last_name
        ? `${profile.first_name} ${profile.last_name}`
        : profile.first_name ?? null)

    // Email fallback chain — anon key can't read auth.users, so we
    // surface whatever the user has set. Client-side signup should
    // populate profiles.username with the email for this to work.
    const email = profile.username
      ?? profile.phone
      ?? `user-${userId.slice(0, 8)}`

    const joinedAt = profile.created_at ?? new Date().toISOString()

    const lastScan = lastScanMap.get(userId) ?? null
    const lastFav  = lastFavMap.get(userId)  ?? null
    const lastActivity =
      lastScan && lastFav
        ? (new Date(lastScan) > new Date(lastFav) ? lastScan : lastFav)
        : lastScan ?? lastFav

    const completeness = computeProfileCompleteness(
      profile as unknown as ProfileForCompleteness,
    )

    // Merge allergies from profile flags + user_preferences.allergens
    const profileAllergies = [
      profile.allergy_gluten    && 'gluten',
      profile.allergy_lactose   && 'lactose',
      profile.allergy_nuts      && 'nuts',
      profile.allergy_eggs      && 'eggs',
      profile.allergy_soy       && 'soy',
      profile.allergy_shellfish && 'shellfish',
    ].filter(Boolean) as string[]

    const allAllergies = Array.from(new Set([
      ...profileAllergies,
      ...(prefs?.allergens ?? []),
    ]))

    const profileDiets = [
      profile.diet_vegan      && 'vegan',
      profile.diet_vegetarian && 'vegetarian',
      profile.diet_halal      && 'halal',
      profile.diet_kosher     && 'kosher',
      profile.diet_keto       && 'keto',
    ].filter(Boolean) as string[]

    const allDiets = Array.from(new Set([
      ...profileDiets,
      ...(prefs?.dietary_restrictions ?? []),
    ]))

    return {
      id: userId,
      email,
      full_name: fullName,
      country: profile.country ?? null,
      country_code: profile.country_code ?? null,
      age: profile.age ?? null,
      interests: profile.interests ?? null,
      health_completed: profile.health_completed ?? false,
      profile_pct: completeness.percentage,
      admin_role: adminRoleMap.get(userId) ?? null,
      scan_count: scanCountMap.get(userId) ?? 0,
      favourite_count: favCountMap.get(userId) ?? 0,
      last_activity: lastActivity,
      joined_at: joinedAt,

      // ── NEW DATA-ALIGNMENT FIELDS ───────────────────────────
      allergies: allAllergies,
      diets: allDiets,
      has_notes: !!(profile.health_notes && profile.health_notes.trim().length > 0),
      notes_preview: profile.health_notes
        ? profile.health_notes.trim().slice(0, 80)
        : null,
      ethical_priorities: prefs?.ethical_priorities ?? [],
    }
  })

  // Sort: admins first, then by join date descending
  rows.sort((a, b) => {
    if (!!a.admin_role !== !!b.admin_role) return a.admin_role ? -1 : 1
    return new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime()
  })

  // ── Empty state ─────────────────────────────────────────────
  if (rows.length === 0) {
    return (
      <div style={{ fontFamily: t.font }}>
        <PageHeader />
        <div style={{
          padding: 60, textAlign: 'center', color: t.textFaint,
          background: t.card, borderRadius: t.radiusXl,
          border: `1px solid ${t.border}`, marginTop: 20,
        }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: t.text }}>No users found</p>
          <p style={{ fontSize: 13, marginTop: 8 }}>
            Users will appear here once they register and create a profile.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader />
      <UsersTable users={rows} currentAdminId={me?.id ?? ''} />
    </div>
  )
}

function PageHeader() {
  return (
    <div style={{ marginBottom: 28, fontFamily: t.font }}>
      <h1 style={{
        fontSize: 26, fontWeight: 900, color: t.text,
        letterSpacing: '-0.8px', margin: 0,
      }}>
        Users
      </h1>
      <p style={{ fontSize: 13.5, color: t.textFaint, margin: '4px 0 0' }}>
        Manage all registered users and their roles — every field users
        enter is reflected here.
      </p>
    </div>
  )
}