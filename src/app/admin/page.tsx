// FILE: src/app/admin/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Package, Users, Scan, AlertTriangle, TrendingUp, TrendingDown, ArrowRight, Clock, Shield, BarChart3 } from 'lucide-react'
import Link from 'next/link'
import { formatRelativeTime, formatNumber, getActionColor, getEntityIcon } from '@/lib/admin/utils'

async function getDashboardStats(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const now = Date.now()
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString()
  const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [
    { count: totalProducts },
    { count: totalScans },
    { count: scansToday },
    { count: scansWeek },
    { count: pendingReports },
    { count: criticalReports },
    { count: newProductsWeek },
    // Unique users: count distinct user_ids via a lightweight aggregate
    // We select only user_id and use JS Set — but cap at 10k for performance
    { data: uniqueUsers },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }).gte('scanned_at', oneDayAgo),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }).gte('scanned_at', oneWeekAgo),
    supabase.from('counterfeit_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('counterfeit_reports').select('*', { count: 'exact', head: true }).in('severity', ['high', 'critical']).in('status', ['pending', 'investigating']),
    supabase.from('products').select('*', { count: 'exact', head: true }).gte('created_at', oneWeekAgo),
    supabase.from('scan_history').select('user_id').limit(10000),
  ])

  const uniqueUserIds = new Set((uniqueUsers ?? []).map(u => u.user_id))

  return {
    totalProducts: totalProducts ?? 0,
    totalUsers: uniqueUserIds.size,
    totalScans: totalScans ?? 0,
    scansToday: scansToday ?? 0,
    scansWeek: scansWeek ?? 0,
    pendingReports: pendingReports ?? 0,
    criticalReports: criticalReports ?? 0,
    newProductsWeek: newProductsWeek ?? 0,
  }
}

async function getRecentActivity(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, entity_name, created_at')
    .order('created_at', { ascending: false })
    .limit(10)
  return data ?? []
}

/**
 * Top scanned products — single aggregated query instead of N+1.
 * Uses a raw SQL RPC if available, falls back to a join-based query.
 */
async function getTopProducts(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  // Try a single grouped query via RPC
  const { data: rpcData, error: rpcError } = await supabase
    .rpc('get_top_scanned_products', { result_limit: 5 })

  if (!rpcError && rpcData) {
    return rpcData as { id: string; name: string; brand: string | null; barcode: string; scan_count: number }[]
  }

  // Fallback: fetch products and their scan counts using a Supabase aggregate join
  // This is still 1 query per product but limited to 10 products for the fallback path
  const { data: products } = await supabase
    .from('products')
    .select('id, name, brand, barcode')
    .limit(10)

  if (!products?.length) return []

  const productIds = products.map(p => p.id)
  const { data: scans } = await supabase
    .from('scan_history')
    .select('product_id')
    .in('product_id', productIds)

  const countMap: Record<string, number> = {}
  for (const s of scans ?? []) {
    countMap[s.product_id] = (countMap[s.product_id] ?? 0) + 1
  }

  return products
    .map(p => ({ ...p, scan_count: countMap[p.id] ?? 0 }))
    .sort((a, b) => b.scan_count - a.scan_count)
    .slice(0, 5)
}

async function getPendingReports(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data } = await supabase
    .from('counterfeit_reports')
    .select('id, title, severity, status, created_at')
    .in('status', ['pending', 'investigating'])
    .order('created_at', { ascending: false })
    .limit(5)
  return data ?? []
}

export default async function AdminDashboardPage() {
  const supabase = await createServerSupabaseClient()
  const [stats, recentActivity, topProducts, pendingReports] = await Promise.all([
    getDashboardStats(supabase),
    getRecentActivity(supabase),
    getTopProducts(supabase),
    getPendingReports(supabase),
  ])

  // Daily average scans (safe division)
  const dailyAvg = stats.scansWeek > 0 ? stats.scansWeek / 7 : 0
  const vsAvgPct = dailyAvg > 0
    ? Math.round(((stats.scansToday / dailyAvg) - 1) * 100)
    : 0

  return (
    <div className="space-y-8">
      {/* ── Stats grid ────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          change={stats.newProductsWeek}
          changeLabel="new this week"
          icon={Package}
          color="blue"
        />
        <StatCard
          title="Active Users"
          value={stats.totalUsers}
          change={0}
          changeLabel=""
          icon={Users}
          color="green"
        />
        <StatCard
          title="Scans Today"
          value={stats.scansToday}
          change={vsAvgPct}
          changeLabel="vs 7-day avg"
          icon={Scan}
          color="purple"
          isPercentage
        />
        <StatCard
          title="Pending Reports"
          value={stats.pendingReports}
          change={stats.criticalReports}
          changeLabel="critical / high"
          icon={AlertTriangle}
          color="amber"
          isWarning={stats.criticalReports > 0}
        />
      </div>

      {/* ── Main content grid ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" /> Recent Activity
            </h2>
            <Link href="/admin/audit-logs" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((log: any) => (
                <div key={log.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-gray-200 flex items-center justify-center text-lg flex-shrink-0">
                    {getEntityIcon(log.entity_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900">
                      <span className={`font-medium ${getActionColor(log.action)}`}>
                        {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                      </span>{' '}
                      <span className="text-gray-500">{log.entity_type}</span>
                      {log.entity_name && <span className="text-gray-700"> &quot;{log.entity_name}&quot;</span>}
                    </p>
                    <p className="text-xs text-gray-400">{formatRelativeTime(log.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No recent activity</p>
            </div>
          )}
        </div>

        {/* Pending Reports */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" /> Open Reports
            </h2>
            <Link href="/admin/reports" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {pendingReports.length > 0 ? (
            <div className="space-y-3">
              {pendingReports.map((report: any) => (
                <Link
                  key={report.id}
                  href={`/admin/reports/${report.id}`}
                  className="block p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <SeverityBadge severity={report.severity} />
                    <span className="text-xs text-gray-400">{formatRelativeTime(report.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-900 truncate font-medium">{report.title}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No pending reports</p>
              <p className="text-xs mt-1">All clear 🎉</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Top scanned products ──────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-green-600" /> Top Scanned Products
          </h2>
          <Link href="/admin/products" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="pb-3 font-semibold">#</th>
                <th className="pb-3 font-semibold">Product</th>
                <th className="pb-3 font-semibold">Barcode</th>
                <th className="pb-3 font-semibold text-right">Scans</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {topProducts.map((product, index) => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 pr-4">
                    <span className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-500 inline-flex">
                      {index + 1}
                    </span>
                  </td>
                  <td className="py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{product.name}</p>
                      {product.brand && <p className="text-xs text-gray-400">{product.brand}</p>}
                    </div>
                  </td>
                  <td className="py-3">
                    <code className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md font-mono">
                      {product.barcode}
                    </code>
                  </td>
                  <td className="py-3 text-right">
                    <span className="text-sm font-bold text-gray-900">{formatNumber(product.scan_count)}</span>
                  </td>
                </tr>
              ))}
              {topProducts.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-gray-400 text-sm">
                    No scan data yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ── Sub-components ─────────────────────────────────── */

function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, string> = {
    critical: 'bg-red-100 text-red-700 border-red-200',
    high: 'bg-orange-100 text-orange-700 border-orange-200',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    low: 'bg-gray-100 text-gray-600 border-gray-200',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${map[severity] ?? map.low}`}>
      {severity}
    </span>
  )
}

function StatCard({
  title, value, change, changeLabel, icon: Icon, color, isPercentage = false, isWarning = false,
}: {
  title: string
  value: number
  change: number
  changeLabel: string
  icon: React.ElementType
  color: string
  isPercentage?: boolean
  isWarning?: boolean
}) {
  const isPositive = change >= 0
  const colorClasses: Record<string, string> = {
    blue:   'bg-blue-50 text-blue-600',
    green:  'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    amber:  'bg-amber-50 text-amber-600',
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={`p-2.5 rounded-xl ${colorClasses[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        {change !== 0 && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${isWarning ? 'text-amber-600' : isPositive ? 'text-green-600' : 'text-red-500'}`}>
            {!isWarning && (isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />)}
            <span>{isPercentage ? `${change > 0 ? '+' : ''}${change}%` : `+${change}`}</span>
          </div>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1 tabular-nums">{formatNumber(value)}</p>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      {change !== 0 && changeLabel && (
        <p className="text-xs text-gray-400 mt-1">{changeLabel}</p>
      )}
    </div>
  )
}