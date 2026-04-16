// FILE: src/app/admin/analytics/page.tsx
//
// Converted to creamy premium theme + adds user-health-data insights
// (allergies prevalence, diet distribution) so that user inputs are
// surfaced as analytics.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { BarChart3, TrendingUp, Scan, Package, Users, Heart } from 'lucide-react'
import { formatNumber } from '@/lib/admin/utils'
import { adminTheme as t } from '@/lib/admin/theme'

export default async function AnalyticsPage() {
  const supabase = await createServerSupabaseClient()

  const [
    { count: totalProducts },
    { count: totalScans },
    { count: totalFavourites },
    { count: totalUsers },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('scan_history').select('*', { count: 'exact', head: true }),
    supabase.from('favourites').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ])

  // 7-day scan trend
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - i)
    return d.toISOString().split('T')[0]
  }).reverse()

  const scansByDay = await Promise.all(last7Days.map(async date => {
    const start = `${date}T00:00:00.000Z`
    const end   = `${date}T23:59:59.999Z`
    const { count } = await supabase
      .from('scan_history')
      .select('*', { count: 'exact', head: true })
      .gte('scanned_at', start).lte('scanned_at', end)
    return { date, count: count || 0 }
  }))

  // Category distribution
  const { data: categoryData } = await supabase.from('products').select('category')
  const categoryCounts = (categoryData || []).reduce((acc: Record<string, number>, p) => {
    if (p.category) acc[p.category] = (acc[p.category] || 0) + 1
    return acc
  }, {})
  const topCategories = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  // Origin country
  const { data: countryData } = await supabase.from('products').select('origin_country')
  const countryCounts = (countryData || []).reduce((acc: Record<string, number>, p) => {
    if (p.origin_country) acc[p.origin_country] = (acc[p.origin_country] || 0) + 1
    return acc
  }, {})
  const topCountries = Object.entries(countryCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  // ── User health data aggregates ───────────────────────────
  const { data: healthData } = await supabase
    .from('profiles')
    .select(`
      allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish,
      diet_vegan, diet_vegetarian, diet_halal, diet_kosher, diet_keto
    `)

  const allergyCounts = {
    Gluten:    (healthData ?? []).filter(p => p.allergy_gluten).length,
    Lactose:   (healthData ?? []).filter(p => p.allergy_lactose).length,
    Nuts:      (healthData ?? []).filter(p => p.allergy_nuts).length,
    Eggs:      (healthData ?? []).filter(p => p.allergy_eggs).length,
    Soy:       (healthData ?? []).filter(p => p.allergy_soy).length,
    Shellfish: (healthData ?? []).filter(p => p.allergy_shellfish).length,
  }
  const topAllergies = Object.entries(allergyCounts).sort((a, b) => b[1] - a[1]).filter(e => e[1] > 0)

  const dietCounts = {
    Vegan:      (healthData ?? []).filter(p => p.diet_vegan).length,
    Vegetarian: (healthData ?? []).filter(p => p.diet_vegetarian).length,
    Halal:      (healthData ?? []).filter(p => p.diet_halal).length,
    Kosher:     (healthData ?? []).filter(p => p.diet_kosher).length,
    Keto:       (healthData ?? []).filter(p => p.diet_keto).length,
  }
  const topDiets = Object.entries(dietCounts).sort((a, b) => b[1] - a[1]).filter(e => e[1] > 0)

  const maxScans = Math.max(...scansByDay.map(d => d.count), 1)

  return (
    <div style={{ fontFamily: t.font }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
          Analytics
        </h1>
        <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>
          Platform statistics and user behavior insights.
        </p>
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
        <SummaryStat icon={<Package size={18} />}    color={t.purple} value={formatNumber(totalProducts || 0)} label="Total Products" />
        <SummaryStat icon={<Scan size={18} />}       color={t.info}   value={formatNumber(totalScans || 0)}    label="Total Scans" />
        <SummaryStat icon={<Heart size={18} />}      color={t.danger} value={formatNumber(totalFavourites || 0)} label="Total Favourites" />
        <SummaryStat icon={<Users size={18} />}      color={t.success} value={formatNumber(totalUsers || 0)}   label="Registered Users" />
      </div>

      {/* Scans chart */}
      <Card>
        <CardTitle icon={<BarChart3 size={17} color={t.purple} />}>
          Scans Over Last 7 Days
        </CardTitle>
        <div style={{ height: 240, display: 'flex', alignItems: 'flex-end', gap: 12, paddingTop: 24 }}>
          {scansByDay.map(day => {
            const h = Math.max((day.count / maxScans) * 200, 6)
            return (
              <div key={day.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: '100%', height: h,
                  background: `linear-gradient(180deg, ${t.text} 0%, #3a3530 100%)`,
                  borderRadius: '8px 8px 0 0', position: 'relative',
                }}>
                  <div style={{
                    position: 'absolute', top: -22, left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: 11, fontWeight: 800, color: t.text,
                  }}>
                    {day.count}
                  </div>
                </div>
                <div style={{ marginTop: 6, fontSize: 11, color: t.textFaint, fontWeight: 600 }}>
                  {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Health data row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 18 }}>
        <Card>
          <CardTitle icon={<TrendingUp size={17} color={t.danger} />}>User Allergies</CardTitle>
          <BarList items={topAllergies} color={t.danger} emptyText="No allergy data recorded" />
        </Card>
        <Card>
          <CardTitle icon={<TrendingUp size={17} color={t.success} />}>Dietary Preferences</CardTitle>
          <BarList items={topDiets} color={t.success} emptyText="No diet data recorded" />
        </Card>
      </div>

      {/* Product distributions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 18 }}>
        <Card>
          <CardTitle icon={<Package size={17} color={t.purple} />}>Top Categories</CardTitle>
          <BarList items={topCategories} color={t.purple} emptyText="No category data" />
        </Card>
        <Card>
          <CardTitle icon={<Package size={17} color={t.info} />}>Top Origin Countries</CardTitle>
          <BarList items={topCountries} color={t.info} emptyText="No country data" />
        </Card>
      </div>
    </div>
  )
}

// ─── Building blocks ───
function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusXl,
      border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
      padding: '22px 24px',
    }}>
      {children}
    </div>
  )
}

function CardTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 style={{
      display: 'flex', alignItems: 'center', gap: 8,
      fontSize: 14, fontWeight: 800, color: t.text,
      margin: '0 0 16px',
    }}>
      {icon} {children}
    </h2>
  )
}

function SummaryStat({ icon, color, value, label }: {
  icon: React.ReactNode; color: string; value: string; label: string
}) {
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusLg,
      border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
      padding: '18px 20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          padding: 11, borderRadius: 12,
          background: `${color}14`, color,
        }}>
          {icon}
        </div>
        <div>
          <p style={{ fontSize: 24, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
            {value}
          </p>
          <p style={{ fontSize: 12, color: t.textFaint, margin: 0, fontWeight: 600 }}>{label}</p>
        </div>
      </div>
    </div>
  )
}

function BarList({ items, color, emptyText }: {
  items: [string, number][]; color: string; emptyText: string
}) {
  if (items.length === 0) {
    return <p style={{ fontSize: 13, color: t.textGhost, fontStyle: 'italic' }}>{emptyText}</p>
  }
  const max = items[0][1]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {items.map(([label, count], i) => (
        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: `${color}14`, color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 800,
          }}>
            {i + 1}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between',
              fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
              <span style={{ color: t.text, textTransform: 'capitalize' }}>{label}</span>
              <span style={{ color: t.textFaint }}>{count}</span>
            </div>
            <div style={{ height: 6, borderRadius: 100, background: 'rgba(0,0,0,.06)', overflow: 'hidden' }}>
              <div style={{
                width: `${(count / max) * 100}%`, height: '100%',
                background: color, borderRadius: 100,
              }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}