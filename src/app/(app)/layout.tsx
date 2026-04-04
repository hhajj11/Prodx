// FILE: src/app/(app)/layout.tsx
/**
 * Layout for all authenticated app pages.
 * Adds the sidebar and the content area with correct left-offset.
 * 
 * Pages under this layout:
 *   /scan, /search, /dashboard/*, /product/*
 *
 * Usage: move those route folders under src/app/(app)/ OR
 * import AppShell in each page's layout.tsx.
 *
 * If you can't restructure the folder, use the exported AppShell
 * component directly in each sub-layout instead (see bottom of file).
 */
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import AppSidebar from '@/components/layout/AppSidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  const isAdmin = !!adminRole

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <AppSidebar isAdmin={isAdmin} userEmail={user.email ?? ''} />

      {/* Push content right of sidebar on desktop */}
      <div style={{
        flex: 1,
        marginLeft: 0,
        minWidth: 0,
        transition: 'margin-left .25s',
      }} className="app-content">
        {children}
      </div>

      <style>{`
        @media (min-width: 1024px) {
          .app-content { margin-left: 240px; }
        }
      `}</style>
    </div>
  )
}

/**
 * AppShell — use this if you can't move pages under (app)/ group.
 * 
 * Example usage in src/app/dashboard/layout.tsx:
 *   import { AppShell } from '@/app/(app)/layout'
 *   export default function Layout({ children }) { return <AppShell>{children}</AppShell> }
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <AppSidebar isAdmin={!!adminRole} userEmail={user.email ?? ''} />
      <div style={{ flex: 1, minWidth: 0 }} className="app-content">
        {children}
      </div>
      <style>{`
        @media (min-width: 1024px) { .app-content { margin-left: 240px; } }
      `}</style>
    </div>
  )
}