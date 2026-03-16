// FILE: src/app/admin/layout.tsx
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/admin/layout/admin-sidebar'
import { AdminHeader } from '@/components/admin/layout/admin-header'

export const metadata = { title: 'Admin Dashboard | ProdX', description: 'ProdX Administration Panel' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: adminRole } = await supabase.from('admin_roles').select('*').eq('user_id', user.id).single()

  if (!adminRole) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      
      <div className="relative flex h-screen overflow-hidden">
        <AdminSidebar role={adminRole.role} userEmail={user.email || ''} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <AdminHeader user={user} role={adminRole.role} />
          <main className="flex-1 overflow-y-auto p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  )
}
