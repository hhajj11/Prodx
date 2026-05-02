// FILE: src/app/api/account/delete/route.ts
//
// Deletes ALL personal data for the authenticated user, then removes their
// auth.users record via the Supabase Admin API (service role key).
//
// WHY A ROUTE HANDLER INSTEAD OF A SERVER ACTION:
//   auth.admin.deleteUser() requires the SERVICE ROLE key, which must never
//   be exposed to the client. Route handlers run server-side only and can
//   safely read SUPABASE_SERVICE_ROLE_KEY from env. Server Actions run in
//   the same server context but are called from the client bundle — keeping
//   the deletion in a route handler makes the security boundary explicit.
//
// DELETION ORDER (respects foreign key constraints):
//   1. search_history        (FK → auth.users)
//   2. scan_history          (FK → auth.users)
//   3. favourites            (FK → auth.users)
//   4. user_preferences      (FK → auth.users)
//   5. counterfeit_reports   (reporter_id FK → auth.users) — nullified not deleted
//      so admin audit trail is preserved; personal identity is removed.
//   6. profiles              (FK → auth.users, ON DELETE CASCADE likely set,
//                             but we delete explicitly to be certain)
//   7. auth.users            (via admin API — cascades anything remaining)
//
// GDPR Article 17 — Right to Erasure:
//   All personally identifiable data linked to the user is removed.
//   counterfeit_reports rows are kept (public safety record) but reporter_id
//   is set to NULL so no PII remains attached.

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function DELETE(request: NextRequest) {
  // ── 1. Verify the caller is authenticated ──────────────────────────────
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value },
        set(name: string, value: string, options: CookieOptions) {
          try { cookieStore.set({ name, value, ...options }) } catch {}
        },
        remove(name: string, options: CookieOptions) {
          try { cookieStore.set({ name, value: '', ...options, maxAge: 0 }) } catch {}
        },
      },
    },
  )

  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  // ── 2. Create admin client (service role — server only) ────────────────
  const adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  // ── 3. Delete user-linked data in FK-safe order ────────────────────────
  try {
    // 3a. search_history
    const { error: searchErr } = await adminClient
      .from('search_history')
      .delete()
      .eq('user_id', userId)
    if (searchErr) throw new Error(`search_history: ${searchErr.message}`)

    // 3b. scan_history
    const { error: scanErr } = await adminClient
      .from('scan_history')
      .delete()
      .eq('user_id', userId)
    if (scanErr) throw new Error(`scan_history: ${scanErr.message}`)

    // 3c. favourites
    const { error: favErr } = await adminClient
      .from('favourites')
      .delete()
      .eq('user_id', userId)
    if (favErr) throw new Error(`favourites: ${favErr.message}`)

    // 3d. user_preferences
    const { error: prefErr } = await adminClient
      .from('user_preferences')
      .delete()
      .eq('user_id', userId)
    if (prefErr) throw new Error(`user_preferences: ${prefErr.message}`)

    // 3e. counterfeit_reports — anonymise rather than delete.
    //     Keeps the public safety record intact but removes the reporter's identity.
    const { error: reportErr } = await adminClient
      .from('counterfeit_reports')
      .update({ reporter_id: null })
      .eq('reporter_id', userId)
    if (reportErr) throw new Error(`counterfeit_reports: ${reportErr.message}`)

    // 3f. profiles (health profile + personal info)
    const { error: profileErr } = await adminClient
      .from('profiles')
      .delete()
      .eq('id', userId)
    if (profileErr) throw new Error(`profiles: ${profileErr.message}`)

    // ── 4. Delete the auth.users record via Admin API ────────────────────
    //       This is the final step — cascades any remaining DB references.
    const { error: authErr } = await adminClient.auth.admin.deleteUser(userId)
    if (authErr) throw new Error(`auth.deleteUser: ${authErr.message}`)

    return NextResponse.json({ success: true }, { status: 200 })

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error during deletion'
    console.error('[DELETE ACCOUNT]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}