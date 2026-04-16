// FILE: src/app/admin/page.tsx
//
// REFACTORED: Creamy premium theme + user-data-derived insights.
// New "Insights" card surfaces smart observations:
//   • % of users with incomplete profiles
//   • Number of users who added notes
//   • Top allergy detected across the user base

import { createServerSupabaseClient } from '@/lib/supabase/server'
import {
  Package, Users, Scan, AlertTriangle, TrendingUp, TrendingDown,
  ArrowRight, Clock, Shield, BarChart3, Sparkles, StickyNote,
} from 'lucide-react'
import Link from 'next/link'
import { formatRelativeTime, formatNumber, getActionColor, getEntityIcon } from '@/lib/admin/utils'
import { adminTheme as t, severityStyles } from '@/lib/admin/theme'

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

// ── NEW: Smart insights from user data ──────────────────────────
async function getUserInsights(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: profiles } = await supabase
    .from('profiles')
    .select(`
      id, health_completed, health_notes,
      allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish,
      diet_vegan, diet_vegetarian, diet_halal, diet_keto,
      country
    `)

  const rows = profiles ?? []
  const total = rows.length

  if (total === 0) {
    return {
      total: 0, incompletePct: 0, withNotes: 0, topAllergy: null,
      topAllergyCount: 0, topDiet: null, topDietCount: 0,
    }
  }

  const incomplete = rows.filter(p => !p.health_completed).length
  const withNotes  = rows.filter(p => p.health_notes && String(p.health_notes).trim().length > 0).length

  const allergyCounts: Record<string, number> = {
    gluten:    rows.filter(p => p.allergy_gluten).length,
    lactose:   rows.filter(p => p.allergy_lactose).length,
    nuts:      rows.filter(p => p.allergy_nuts).length,
    eggs:      rows.filter(p => p.allergy_eggs).length,
    soy:       rows.filter(p => p.allergy_soy).length,
    shellfish: rows.filter(p => p.allergy_shellfish).length,
  }
  const topAllergyEntry = Object.entries(allergyCounts).sort((a, b) => b[1] - a[1])[0]

  const dietCounts: Record<string, number> = {
    vegan:      rows.filter(p => p.diet_vegan).length,
    vegetarian: rows.filter(p => p.diet_vegetarian).length,
    halal:      rows.filter(p => p.diet_halal).length,
    keto:       rows.filter(p => p.diet_keto).length,
  }
  const topDietEntry = Object.entries(dietCounts).sort((a, b) => b[1] - a[1])[0]

  return {
    total,
    incompletePct: Math.round((incomplete / total) * 100),
    withNotes,
    topAllergy: topAllergyEntry && topAllergyEntry[1] > 0 ? topAllergyEntry[0] : null,
    topAllergyCount: topAllergyEntry?.[1] ?? 0,
    topDiet: topDietEntry && topDietEntry[1] > 0 ? topDietEntry[0] : null,
    topDietCount: topDietEntry?.[1] ?? 0,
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

async function getTopProducts(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: rpcData, error: rpcError } = await supabase
    .rpc('get_top_scanned_products', { result_limit: 5 })

  if (!rpcError && rpcData) {
    return rpcData as { id: string; name: string; brand: string | null; barcode: string; scan_count: number }[]
  }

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
  const [stats, insights, recentActivity, topProducts, pendingReports] = await Promise.all([
    getDashboardStats(supabase),
    getUserInsights(supabase),
    getRecentActivity(supabase),
    getTopProducts(supabase),
    getPendingReports(supabase),
  ])

  const dailyAvg = stats.scansWeek > 0 ? stats.scansWeek / 7 : 0
  const vsAvgPct = dailyAvg > 0
    ? Math.round(((stats.scansToday / dailyAvg) - 1) * 100)
    : 0

  return (
    <div style={{ fontFamily: t.font }}>
      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
        <StatCard
          title="Total Products" value={stats.totalProducts}
          change={stats.newProductsWeek} changeLabel="new this week"
          icon={Package} color={t.info}
        />
        <StatCard
          title="Active Users" value={stats.totalUsers}
          change={0} changeLabel=""
          icon={Users} color={t.success}
        />
        <StatCard
          title="Scans Today" value={stats.scansToday}
          change={vsAvgPct} changeLabel="vs 7-day avg"
          icon={Scan} color={t.purple}
          isPercentage
        />
        <StatCard
          title="Pending Reports" value={stats.pendingReports}
          change={stats.criticalReports} changeLabel="critical / high"
          icon={AlertTriangle} color={t.warning}
          isWarning={stats.criticalReports > 0}
        />
      </div>

      {/* ── Insights card ────────────────────────────────── */}
      <div style={{
        background: t.cardWarm,
        borderRadius: t.radiusXl,
        border: `1px solid ${t.warningBorder}`,
        padding: '22px 26px',
        marginBottom: 22,
        boxShadow: t.shadowSm,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Sparkles size={16} color={t.warning} />
          <h2 style={{
            fontSize: 13, fontWeight: 800, color: t.text,
            textTransform: 'uppercase', letterSpacing: '.06em', margin: 0,
          }}>
            Smart Insights
          </h2>
          <span style={{ fontSize: 11, color: t.textFaint, marginLeft: 'auto' }}>
            derived from {insights.total} user {insights.total === 1 ? 'profile' : 'profiles'}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          <InsightTile
            value={`${insights.incompletePct}%`}
            text="of users have incomplete profiles"
            tone={insights.incompletePct > 40 ? 'danger' : 'warning'}
          />
          <InsightTile
            value={insights.withNotes}
            text={insights.withNotes === 1 ? 'user added personal notes' : 'users added personal notes'}
            tone="info"
            icon={<StickyNote size={11} />}
          />
          <InsightTile
            value={insights.topAllergy ? insights.topAllergyCount : '—'}
            text={insights.topAllergy
              ? `users with ${insights.topAllergy} allergy (top)`
              : 'no allergies recorded yet'}
            tone="danger"
          />
        </div>
      </div>

      {/* Main content grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18, marginBottom: 22 }}>
        {/* Recent Activity */}
        <Card>
          <CardHeader
            title="Recent Activity"
            icon={<Clock size={17} color={t.info} />}
            actionHref="/admin/audit-logs"
          />
          {recentActivity.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentActivity.map((log: any) => (
                <div key={log.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px', borderRadius: 12,
                  background: t.cardMuted,
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: 'white', border: `1px solid ${t.borderSoft}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, flexShrink: 0,
                  }}>
                    {getEntityIcon(log.entity_type)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, color: t.text, margin: 0 }}>
                      <span className={getActionColor(log.action)} style={{ fontWeight: 700 }}>
                        {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                      </span>
                      <span style={{ color: t.textFaint }}> {log.entity_type}</span>
                      {log.entity_name && (
                        <span style={{ color: t.textBody }}> &ldquo;{log.entity_name}&rdquo;</span>
                      )}
                    </p>
                    <p style={{ fontSize: 11, color: t.textFaint, margin: '2px 0 0' }}>
                      {formatRelativeTime(log.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Clock size={36} color={t.borderStrong} />} text="No recent activity" />
          )}
        </Card>

        {/* Pending Reports */}
        <Card>
          <CardHeader
            title="Open Reports"
            icon={<AlertTriangle size={17} color={t.warning} />}
            actionHref="/admin/reports"
          />
          {pendingReports.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingReports.map((report: any) => {
                const sev = severityStyles[report.severity] ?? severityStyles.low
                return (
                  <Link key={report.id} href={`/admin/reports/${report.id}`}
                    style={{
                      display: 'block', padding: '10px 12px', borderRadius: 12,
                      background: t.cardMuted, textDecoration: 'none',
                      border: `1px solid ${t.borderSoft}`,
                    }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', marginBottom: 4 }}>
                      <span style={{
                        fontSize: 10, fontWeight: 800,
                        padding: '2px 8px', borderRadius: 100,
                        background: sev.bg, color: sev.text,
                        border: `1px solid ${sev.border}`,
                        textTransform: 'capitalize',
                      }}>
                        {report.severity}
                      </span>
                      <span style={{ fontSize: 10, color: t.textFaint }}>
                        {formatRelativeTime(report.created_at)}
                      </span>
                    </div>
                    <p style={{ fontSize: 12.5, color: t.text, fontWeight: 600,
                      margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {report.title}
                    </p>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState icon={<Shield size={36} color={t.borderStrong} />}
              text="No pending reports" sub="All clear 🎉" />
          )}
        </Card>
      </div>

      {/* Top scanned products */}
      <Card>
        <CardHeader
          title="Top Scanned Products"
          icon={<BarChart3 size={17} color={t.success} />}
          actionHref="/admin/products"
        />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', fontSize: 10.5, color: t.textFaint,
                borderBottom: `1px solid ${t.borderSoft}`,
                textTransform: 'uppercase', letterSpacing: '.07em' }}>
                <th style={{ padding: '10px 0', fontWeight: 700 }}>#</th>
                <th style={{ padding: '10px 0', fontWeight: 700 }}>Product</th>
                <th style={{ padding: '10px 0', fontWeight: 700 }}>Barcode</th>
                <th style={{ padding: '10px 0', fontWeight: 700, textAlign: 'right' }}>Scans</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((product, index) => (
                <tr key={product.id} style={{ borderBottom: `1px solid ${t.borderSoft}` }}>
                  <td style={{ padding: '12px 16px 12px 0' }}>
                    <span style={{
                      display: 'inline-flex', width: 28, height: 28, borderRadius: 8,
                      background: t.cardMuted, border: `1px solid ${t.borderSoft}`,
                      alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 800, color: t.textMuted,
                    }}>
                      {index + 1}
                    </span>
                  </td>
                  <td style={{ padding: '12px 0' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: t.text }}>{product.name}</div>
                    {product.brand && (
                      <div style={{ fontSize: 11, color: t.textFaint }}>{product.brand}</div>
                    )}
                  </td>
                  <td style={{ padding: '12px 0' }}>
                    <code style={{
                      fontSize: 11, color: t.textMuted,
                      background: t.cardMuted, padding: '3px 8px',
                      borderRadius: 6, fontFamily: 'ui-monospace, monospace',
                    }}>
                      {product.barcode}
                    </code>
                  </td>
                  <td style={{ padding: '12px 0', textAlign: 'right',
                    fontSize: 14, fontWeight: 800, color: t.text }}>
                    {formatNumber(product.scan_count)}
                  </td>
                </tr>
              ))}
              {topProducts.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 40, textAlign: 'center',
                    color: t.textFaint, fontSize: 13 }}>
                    No scan data yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Building blocks
// ─────────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusXl,
      border: `1px solid ${t.border}`,
      padding: '22px 24px',
      boxShadow: t.shadowSm,
    }}>
      {children}
    </div>
  )
}

function CardHeader({ title, icon, actionHref }: {
  title: string; icon: React.ReactNode; actionHref?: string
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 16,
    }}>
      <h2 style={{
        display: 'flex', alignItems: 'center', gap: 8,
        fontSize: 14, fontWeight: 800, color: t.text, margin: 0,
      }}>
        {icon} {title}
      </h2>
      {actionHref && (
        <Link href={actionHref} style={{
          display: 'flex', alignItems: 'center', gap: 4,
          fontSize: 12, fontWeight: 700, color: t.info, textDecoration: 'none',
        }}>
          View all <ArrowRight size={13} />
        </Link>
      )}
    </div>
  )
}

function EmptyState({ icon, text, sub }: { icon: React.ReactNode; text: string; sub?: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px', color: t.textFaint }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>{icon}</div>
      <p style={{ fontSize: 13, margin: 0 }}>{text}</p>
      {sub && <p style={{ fontSize: 11, margin: '4px 0 0' }}>{sub}</p>}
    </div>
  )
}

function InsightTile({ value, text, tone, icon }: {
  value: string | number
  text: string
  tone: 'danger' | 'warning' | 'info' | 'success'
  icon?: React.ReactNode
}) {
  const toneColor = {
    danger: t.danger, warning: t.warning, info: t.info, success: t.success,
  }[tone]
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusLg,
      border: `1px solid ${t.border}`,
      padding: '14px 16px',
    }}>
      <div style={{
        display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4,
      }}>
        {icon && <span style={{ color: toneColor }}>{icon}</span>}
        <span style={{ fontSize: 26, fontWeight: 900, color: toneColor, letterSpacing: '-1px' }}>
          {value}
        </span>
      </div>
      <div style={{ fontSize: 12, color: t.textMuted, lineHeight: 1.35 }}>
        {text}
      </div>
    </div>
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
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusLg,
      border: `1px solid ${t.border}`,
      padding: 20, boxShadow: t.shadowSm,
      transition: 'box-shadow .2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{
          padding: 10, borderRadius: 12,
          background: `${color}12`, color,
        }}>
          <Icon size={18} />
        </div>
        {change !== 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 3,
            fontSize: 11, fontWeight: 800,
            color: isWarning ? t.warning : isPositive ? t.success : t.danger,
          }}>
            {!isWarning && (isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />)}
            <span>{isPercentage ? `${change > 0 ? '+' : ''}${change}%` : `+${change}`}</span>
          </div>
        )}
      </div>
      <p style={{
        fontSize: 28, fontWeight: 900, color: t.text,
        margin: '0 0 3px', letterSpacing: '-1px',
      }}>
        {formatNumber(value)}
      </p>
      <p style={{ fontSize: 12.5, color: t.textFaint, fontWeight: 600, margin: 0 }}>
        {title}
      </p>
      {change !== 0 && changeLabel && (
        <p style={{ fontSize: 10.5, color: t.textGhost, margin: '2px 0 0' }}>
          {changeLabel}
        </p>
      )}
    </div>
  )
}