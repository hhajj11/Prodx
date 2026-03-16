// FILE: src/app/dashboard/page.tsx
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { History, Heart, UserCircle, Settings, Scan, Shield } from 'lucide-react' 

export default async function DashboardPage() {

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Check if user is admin
  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  const isAdmin = !!adminRole

  // Get user stats
  const { count: scanCount } = await supabase
    .from('scan_history')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: favouriteCount } = await supabase
    .from('favourites')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            ProdX
          </Link>
          
          <nav className="flex items-center gap-4">
            <Link href="/scan" className="text-sm font-medium hover:text-primary transition-colors">
              Scan
            </Link>
            <Link href="/search" className="text-sm font-medium hover:text-primary transition-colors">
              Search
            </Link>
            {isAdmin && (
              <Link href="/admin" className="text-sm font-medium text-primary hover:text-primary/80 transition-colors">
                Admin
              </Link>
            )}
            <Link href="/auth/signout" className="text-sm font-medium hover:text-primary transition-colors">
              Sign Out
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Welcome Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2">Welcome back!</h1>
          <p className="text-muted-foreground">{user.email}</p>
          {isAdmin && (
            <div className="mt-2 inline-block px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
              {adminRole.role === 'super_admin' ? 'Super Admin' : 'Admin'}
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <StatCard
            icon={<Scan className="w-6 h-6 text-primary" />}
            title="Total Scans"
            value={scanCount || 0}
            href="/dashboard/history"
          />
          <StatCard
            icon={<Heart className="w-6 h-6 text-primary" />}
            title="Favourites"
            value={favouriteCount || 0}
            href="/dashboard/favourites"
          />
          <StatCard
            icon={<UserCircle className="w-6 h-6 text-primary" />}
            title="Account Status"
            value="Active"
            href="/dashboard/settings"
          />
        </div>

        {/* Quick Actions */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6">Quick Actions</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickActionCard
              icon={<Scan className="w-8 h-8" />}
              title="Scan Product"
              description="Use camera to scan barcode"
              href="/scan"
            />
            <QuickActionCard
              icon={<History className="w-8 h-8" />}
              title="Scan History"
              description="View your past scans"
              href="/dashboard/history"
            />
            <QuickActionCard
              icon={<Heart className="w-8 h-8" />}
              title="Favourites"
              description="Saved products"
              href="/dashboard/favourites"
            />
            <QuickActionCard
              icon={<Settings className="w-8 h-8" />}
              title="Settings"
              description="Manage your account"
              href="/dashboard/settings"
            />
          </div>
        </div>

        {/* Admin Section */}
        {isAdmin && (
          <div className="border border-primary/20 bg-primary/5 rounded-lg p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Admin Controls
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Link
                href="/admin/products/new"
                className="p-4 border border-border rounded-lg hover:bg-secondary transition-colors"
              >
                <h3 className="font-semibold mb-1">Add Product</h3>
                <p className="text-sm text-muted-foreground">Create new product entry</p>
              </Link>
              <Link
                href="/admin/products"
                className="p-4 border border-border rounded-lg hover:bg-secondary transition-colors"
              >
                <h3 className="font-semibold mb-1">Manage Products</h3>
                <p className="text-sm text-muted-foreground">Edit existing products</p>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({ icon, title, value, href }: {
  icon: React.ReactNode
  title: string
  value: number | string
  href: string
}) {
  return (
    <Link
      href={href}
      className="p-6 border border-border rounded-lg bg-card hover:shadow-lg transition-all hover:-translate-y-1"
    >
      <div className="flex items-center justify-between mb-4">
        <div>{icon}</div>
      </div>
      <h3 className="text-sm font-medium text-muted-foreground mb-1">{title}</h3>
      <p className="text-3xl font-bold">{value}</p>
    </Link>
  )
}

function QuickActionCard({ icon, title, description, href }: {
  icon: React.ReactNode
  title: string
  description: string
  href: string
}) {
  return (
    <Link
      href={href}
      className="p-6 border border-border rounded-lg bg-card hover:shadow-lg transition-all hover:-translate-y-1 group"
    >
      <div className="mb-4 text-muted-foreground group-hover:text-primary transition-colors">
        {icon}
      </div>
      <h3 className="font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </Link>
  )
}