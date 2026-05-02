// FILE: src/app/admin/layout.tsx
//


import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/admin/layout/admin-sidebar'

export const metadata = {
  title: 'Admin Dashboard | ProdX',
  description: 'ProdX Administration Panel',
}

// CRITICAL: Force dynamic rendering on every request to prevent serving stale
// auth state from Vercel's cache.
export const dynamic = 'force-dynamic'

// Keep in sync with Navbar.tsx height
const NAVBAR_HEIGHT = 72

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  if (!session || sessionError) {
    redirect('/auth/login?next=/admin')
  }

  const user = session.user

  // ── Check admin role ──────────────────────────────────────────────────────
  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  // .maybeSingle() returns null data (no error) if no rows exist
  if (!adminRole) {
    redirect('/dashboard?reason=not-admin')
  }

  return (
    <div
      className="min-h-screen bg-gray-50 text-gray-900"
      style={{ paddingTop: NAVBAR_HEIGHT }}
    >
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      <div
        className="relative flex overflow-hidden"
        style={{ height: `calc(100vh - ${NAVBAR_HEIGHT}px)` }}
      >
        {/* Sidebar with collapse arrow — preserved */}
        <AdminSidebar role={adminRole.role} userEmail={user.email || ''} />

        {/* Main content area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}