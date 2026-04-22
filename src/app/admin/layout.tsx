// FILE: src/app/admin/layout.tsx
//
// FIX #2: Remove duplicate lower navbar + fix sidebar overlap with global Navbar.
//
// ROOT CAUSE: 
//   1. AdminHeader created a duplicate second nav bar → removed.
//   2. The admin layout started at top:0, but the global Navbar is fixed at 72px.
//      This caused the admin sidebar header ("ProdX ADMIN" + collapse arrow)
//      to hide behind the global navbar.
//
// SOLUTION: Add padding-top: 72px to the admin layout so both the sidebar
// and content start below the global navbar. The flex container uses
// height: calc(100vh - 72px) to fill the remaining viewport.

import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/admin/layout/admin-sidebar'

export const metadata = { title: 'Admin Dashboard | ProdX', description: 'ProdX Administration Panel' }

// CRITICAL: Force dynamic rendering on every request to prevent serving stale
// auth state from cache. On Vercel, cached pages can show wrong user state.
export const dynamic = 'force-dynamic'

// Keep in sync with Navbar.tsx height
const NAVBAR_HEIGHT = 72

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (!user || userError) {
    redirect('/auth/login?next=/admin')
  }

  const { data: adminRole, error: roleError } = await supabase
    .from('admin_roles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // .single() throws 406 if no rows, or 409 if multiple rows
  if (!adminRole || roleError) {
    redirect('/dashboard?reason=not-admin')
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900" style={{ paddingTop: NAVBAR_HEIGHT }}>
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      <div className="relative flex overflow-hidden" style={{ height: `calc(100vh - ${NAVBAR_HEIGHT}px)` }}>
        {/* Sidebar with collapse arrow — preserved */}
        <AdminSidebar role={adminRole.role} userEmail={user.email || ''} />

        {/* Main content area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  )
}