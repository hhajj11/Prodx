// FILE: src/app/admin/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Package, Users, Scan, AlertTriangle, TrendingUp, TrendingDown, ArrowRight, Clock, Shield, BarChart3 } from 'lucide-react'
import Link from 'next/link'
import { formatRelativeTime, formatNumber, getActionColor, getEntityIcon } from '@/lib/admin/utils'

async function getDashboardStats(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const [
    { count: totalProducts }, 
    { count: totalScans },
    { count: scansToday }, 
    { count: scansWeek }, 
    { count: pendingReports }, 
    { count: criticalReports }, 
    { count: newProductsWeek },
    { data: uniqueUsers }
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }).gte('scanned_at', new Date(Date.now() - 24*60*60*1000).toISOString()),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }).gte('scanned_at', new Date(Date.now() - 7*24*60*60*1000).toISOString()),
    supabase.from('counterfeit_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('counterfeit_reports').select('*', { count: 'exact', head: true }).in('severity', ['high', 'critical']).in('status', ['pending', 'investigating']),
    supabase.from('products').select('*', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 7*24*60*60*1000).toISOString()),
    supabase.from('scan_history').select('user_id').limit(10000)
  ])
  
  // Count unique users from scan history
  const uniqueUserIds = new Set(uniqueUsers?.map(u => u.user_id) || [])
  
  return { 
    totalProducts: totalProducts || 0, 
    totalUsers: uniqueUserIds.size, 
    totalScans: totalScans || 0,
    scansToday: scansToday || 0, 
    scansWeek: scansWeek || 0, 
    pendingReports: pendingReports || 0, 
    criticalReports: criticalReports || 0, 
    newProductsWeek: newProductsWeek || 0 
  }
}

async function getRecentActivity(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(10)
  return data || []
}

async function getTopProducts(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: products } = await supabase.from('products').select('id, name, brand, barcode, image_url').limit(10)
  const productsWithStats = await Promise.all((products || []).map(async (product) => {
    const { count } = await supabase.from('scan_history').select('*', { count: 'exact', head: true }).eq('product_id', product.id)
    return { ...product, scan_count: count || 0 }
  }))
  return productsWithStats.sort((a, b) => b.scan_count - a.scan_count).slice(0, 5)
}

async function getPendingReports(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data } = await supabase.from('counterfeit_reports').select('id, title, severity, status, created_at').in('status', ['pending', 'investigating']).order('created_at', { ascending: false }).limit(5)
  return data || []
}

export default async function AdminDashboardPage() {
  const supabase = await createServerSupabaseClient()
  const [stats, recentActivity, topProducts, pendingReports] = await Promise.all([getDashboardStats(supabase), getRecentActivity(supabase), getTopProducts(supabase), getPendingReports(supabase)])

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Products" value={stats.totalProducts} change={stats.newProductsWeek} changeLabel="new this week" icon={Package} color="blue" />
        <StatCard title="Active Users" value={stats.totalUsers} change={0} changeLabel="" icon={Users} color="green" />
        <StatCard title="Scans Today" value={stats.scansToday} change={Math.round(((stats.scansToday / (stats.scansWeek / 7 || 1)) - 1) * 100)} changeLabel="vs avg" icon={Scan} color="purple" isPercentage />
        <StatCard title="Pending Reports" value={stats.pendingReports} change={stats.criticalReports} changeLabel="critical" icon={AlertTriangle} color="amber" isWarning={stats.criticalReports > 0} />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><Clock className="w-5 h-5 text-blue-600" />Recent Activity</h2>
            <Link href="/admin/audit-logs" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">View all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          {recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((log: any) => (
                <div key={log.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-gray-200 flex items-center justify-center text-lg">{getEntityIcon(log.entity_type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900"><span className={`font-medium ${getActionColor(log.action)}`}>{log.action.charAt(0).toUpperCase() + log.action.slice(1)}</span> <span className="text-gray-500">{log.entity_type}</span>{log.entity_name && <span className="text-gray-700"> "{log.entity_name}"</span>}</p>
                    <p className="text-xs text-gray-500">{formatRelativeTime(log.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500"><Clock className="w-12 h-12 mx-auto mb-3 opacity-50" /><p>No recent activity</p></div>
          )}
        </div>

        {/* Pending Reports */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amber-500" />Open Reports</h2>
            <Link href="/admin/reports" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">View all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          {pendingReports.length > 0 ? (
            <div className="space-y-3">
              {pendingReports.map((report: any) => (
                <Link key={report.id} href={`/admin/reports/${report.id}`} className="block p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${report.severity === 'critical' ? 'bg-red-100 text-red-700 border-red-200' : report.severity === 'high' ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-yellow-100 text-yellow-700 border-yellow-200'}`}>{report.severity}</span>
                    <span className="text-xs text-gray-500">{formatRelativeTime(report.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-900 truncate">{report.title}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500"><Shield className="w-12 h-12 mx-auto mb-3 opacity-50" /><p>No pending reports</p><p className="text-xs mt-1">All clear! 🎉</p></div>
          )}
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-green-600" />Top Scanned Products</h2>
          <Link href="/admin/products" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">View all <ArrowRight className="w-4 h-4" /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-left text-xs text-gray-500 border-b border-gray-200"><th className="pb-3 font-medium">Product</th><th className="pb-3 font-medium">Barcode</th><th className="pb-3 font-medium text-right">Scans</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {topProducts.map((product: any, index: number) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="py-3"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600">{index + 1}</div><div><p className="text-sm font-medium text-gray-900">{product.name}</p>{product.brand && <p className="text-xs text-gray-500">{product.brand}</p>}</div></div></td>
                  <td className="py-3"><code className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">{product.barcode}</code></td>
                  <td className="py-3 text-right"><span className="text-sm font-medium text-gray-900">{formatNumber(product.scan_count)}</span></td>
                </tr>
              ))}
              {topProducts.length === 0 && (
                <tr><td colSpan={3} className="py-8 text-center text-gray-500">No products scanned yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, change, changeLabel, icon: Icon, color, isPercentage = false, isWarning = false }: { title: string; value: number; change: number; changeLabel: string; icon: React.ElementType; color: string; isPercentage?: boolean; isWarning?: boolean }) {
  const isPositive = change >= 0
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    amber: 'bg-amber-100 text-amber-600',
  }
  
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2.5 rounded-xl ${colorClasses[color]}`}><Icon className="w-5 h-5" /></div>
        {change !== 0 && (
          <div className={`flex items-center gap-1 text-xs ${isWarning ? 'text-amber-600' : isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {!isWarning && (isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />)}
            <span>{isPercentage ? `${change > 0 ? '+' : ''}${change}%` : `+${change}`}</span>
          </div>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1">{formatNumber(value)}</p>
      <p className="text-sm text-gray-500">{title}</p>
      {change !== 0 && changeLabel && <p className="text-xs text-gray-400 mt-1">{changeLabel}</p>}
    </div>
  )
}
