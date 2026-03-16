// FILE: src/app/admin/analytics/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { BarChart3, TrendingUp, Users, Scan, Package, Calendar } from 'lucide-react'
import { formatNumber, formatDate } from '@/lib/admin/utils'

export default async function AnalyticsPage() {
  const supabase = await createServerSupabaseClient()
  
  // Get overall stats
  const [{ count: totalProducts }, { count: totalScans }, { count: totalFavourites }] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }),
    supabase.from('favourites').select('*', { count: 'exact', head: true }),
  ])

  // Get scans per day for the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - i)
    return date.toISOString().split('T')[0]
  }).reverse()

  const scansByDay = await Promise.all(last7Days.map(async (date) => {
    const startOfDay = `${date}T00:00:00.000Z`
    const endOfDay = `${date}T23:59:59.999Z`
    const { count } = await supabase.from('scan_history').select('*', { count: 'exact', head: true }).gte('scanned_at', startOfDay).lte('scanned_at', endOfDay)
    return { date, count: count || 0 }
  }))

  // Get top categories
  const { data: categoryData } = await supabase.from('products').select('category')
  const categoryCounts = (categoryData || []).reduce((acc: Record<string, number>, p) => {
    if (p.category) acc[p.category] = (acc[p.category] || 0) + 1
    return acc
  }, {})
  const topCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  // Get top countries
  const { data: countryData } = await supabase.from('products').select('origin_country')
  const countryCounts = (countryData || []).reduce((acc: Record<string, number>, p) => {
    if (p.origin_country) acc[p.origin_country] = (acc[p.origin_country] || 0) + 1
    return acc
  }, {})
  const topCountries = Object.entries(countryCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const maxScans = Math.max(...scansByDay.map(d => d.count), 1)

  return (
    <div className="space-y-8">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/20"><Package className="w-6 h-6 text-purple-400" /></div>
            <div>
              <p className="text-3xl font-bold text-white">{formatNumber(totalProducts || 0)}</p>
              <p className="text-sm text-slate-500">Total Products</p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20"><Scan className="w-6 h-6 text-blue-400" /></div>
            <div>
              <p className="text-3xl font-bold text-white">{formatNumber(totalScans || 0)}</p>
              <p className="text-sm text-slate-500">Total Scans</p>
            </div>
          </div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-pink-500/20"><TrendingUp className="w-6 h-6 text-pink-400" /></div>
            <div>
              <p className="text-3xl font-bold text-white">{formatNumber(totalFavourites || 0)}</p>
              <p className="text-sm text-slate-500">Total Favourites</p>
            </div>
          </div>
        </div>
      </div>

      {/* Scans Chart */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-purple-400" />Scans Over Last 7 Days</h2>
        <div className="h-64 flex items-end gap-2">
          {scansByDay.map((day, i) => (
            <div key={day.date} className="flex-1 flex flex-col items-center">
              <div className="w-full bg-white/5 rounded-t-lg relative" style={{ height: `${Math.max((day.count / maxScans) * 200, 4)}px` }}>
                <div className="absolute inset-0 bg-gradient-to-t from-purple-500 to-blue-500 rounded-t-lg" />
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-white font-medium">{day.count}</div>
              </div>
              <div className="mt-2 text-xs text-slate-500">{new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Category & Country Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-6">Top Categories</h2>
          <div className="space-y-4">
            {topCategories.map(([category, count], i) => (
              <div key={category} className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-sm font-bold text-purple-400">{i + 1}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-white">{category}</span>
                    <span className="text-sm text-slate-400">{count}</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full" style={{ width: `${(count / (topCategories[0]?.[1] || 1)) * 100}%` }} />
                  </div>
                </div>
              </div>
            ))}
            {topCategories.length === 0 && <p className="text-slate-500 text-sm">No category data available</p>}
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-6">Top Origin Countries</h2>
          <div className="space-y-4">
            {topCountries.map(([country, count], i) => (
              <div key={country} className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-sm font-bold text-blue-400">{i + 1}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-white">{country}</span>
                    <span className="text-sm text-slate-400">{count}</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full" style={{ width: `${(count / (topCountries[0]?.[1] || 1)) * 100}%` }} />
                  </div>
                </div>
              </div>
            ))}
            {topCountries.length === 0 && <p className="text-slate-500 text-sm">No country data available</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
