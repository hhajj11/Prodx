// FILE: src/app/admin/reports/page.tsx
//
// Converted to creamy premium theme. Same data flow.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { AlertTriangle, ChevronLeft, ChevronRight, Package } from 'lucide-react'
import { formatRelativeTime, formatNumber } from '@/lib/admin/utils'
import { adminTheme as t, severityStyles, statusStyles } from '@/lib/admin/theme'

interface SearchParams { page?: string; status?: string; severity?: string }

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createServerSupabaseClient()
  const page = parseInt(params.page || '1')
  const limit = 20

  let query = supabase.from('counterfeit_reports').select(`
    id, title, description, status, severity, created_at, updated_at, product_id
  `, { count: 'exact' })

  if (params.status)   query = query.eq('status', params.status)
  if (params.severity) query = query.eq('severity', params.severity)

  const { data: reports, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)
  const totalPages = Math.ceil((count || 0) / limit)

  const productIds = reports?.map(r => r.product_id).filter(Boolean) || []
  const { data: products } = productIds.length
    ? await supabase.from('products').select('id, name, barcode').in('id', productIds)
    : { data: [] as any[] }
  const productMap = new Map(products?.map(p => [p.id, p]) || [])

  return (
    <div style={{ fontFamily: t.font }}>
      <PageHeader title="Reports" subtitle={`${formatNumber(count || 0)} total reports`} />

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <FilterSelect name="status" value={params.status} placeholder="All Status"
          options={['pending','investigating','confirmed','dismissed','resolved']} />
        <FilterSelect name="severity" value={params.severity} placeholder="All Severity"
          options={['low','medium','high','critical']} />
      </div>

      {/* Table */}
      <div style={{
        background: t.card, borderRadius: t.radiusXl,
        border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
        overflow: 'hidden',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: t.cardMuted, borderBottom: `1px solid ${t.border}` }}>
                {['Report', 'Product', 'Status', 'Severity', 'Created'].map(h => (
                  <th key={h} style={headStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(reports || []).map((report: any, i) => {
                const product = productMap.get(report.product_id)
                const sev = severityStyles[report.severity] ?? severityStyles.low
                const stat = statusStyles[report.status] ?? statusStyles.pending
                return (
                  <tr key={report.id} style={{
                    borderBottom: i < reports!.length - 1 ? `1px solid ${t.borderSoft}` : 'none',
                  }}>
                    <td style={cellStyle}>
                      <Link href={`/admin/reports/${report.id}`} style={{ textDecoration: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 36, height: 36, borderRadius: 10,
                            background: t.warningBg, display: 'flex',
                            alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          }}>
                            <AlertTriangle size={16} color={t.warning} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: 13, fontWeight: 700, color: t.text, margin: 0 }}>
                              {report.title}
                            </p>
                            <p style={{ fontSize: 11, color: t.textFaint, margin: '2px 0 0',
                              maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {report.description}
                            </p>
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td style={cellStyle}>
                      {product ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Package size={13} color={t.textFaint} />
                          <span style={{ fontSize: 13, color: t.textBody }}>{product.name}</span>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: t.textGhost }}>No product linked</span>
                      )}
                    </td>
                    <td style={cellStyle}>
                      <Pill bg={stat.bg} color={stat.text} border={stat.border}>{report.status}</Pill>
                    </td>
                    <td style={cellStyle}>
                      <Pill bg={sev.bg} color={sev.text} border={sev.border}>{report.severity}</Pill>
                    </td>
                    <td style={cellStyle}>
                      <span style={{ fontSize: 12, color: t.textFaint }}>
                        {formatRelativeTime(report.created_at)}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {(!reports || reports.length === 0) && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <AlertTriangle size={40} color={t.borderStrong} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 15, fontWeight: 700, color: t.text, margin: 0 }}>No reports found</p>
            <p style={{ fontSize: 12, color: t.textFaint, margin: '4px 0 0' }}>
              Reports will appear here when users submit them.
            </p>
          </div>
        )}

        {totalPages > 1 && (
          <Pagination page={page} totalPages={totalPages}
            buildHref={p => `/admin/reports?page=${p}${params.status ? `&status=${params.status}` : ''}${params.severity ? `&severity=${params.severity}` : ''}`} />
        )}
      </div>
    </div>
  )
}

// ── Shared (also reused by other creamy pages) ────────────────
function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
        {title}
      </h1>
      <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>{subtitle}</p>
    </div>
  )
}

function FilterSelect({ name, value, placeholder, options }: {
  name: string; value?: string; placeholder: string; options: string[]
}) {
  return (
    <select name={name} defaultValue={value ?? ''} style={{
      padding: '9px 14px', borderRadius: 12,
      background: t.card, border: `1.5px solid ${t.borderStrong}`,
      fontSize: 12.5, fontWeight: 600, color: t.text,
      fontFamily: t.font, cursor: 'pointer', outline: 'none',
    }}>
      <option value="">{placeholder}</option>
      {options.map(o => (
        <option key={o} value={o} style={{ textTransform: 'capitalize' }}>
          {o.charAt(0).toUpperCase() + o.slice(1)}
        </option>
      ))}
    </select>
  )
}

function Pill({ bg, color, border, children }: {
  bg: string; color: string; border: string; children: React.ReactNode
}) {
  return (
    <span style={{
      fontSize: 11, fontWeight: 700,
      padding: '3px 10px', borderRadius: 100,
      background: bg, color, border: `1px solid ${border}`,
      textTransform: 'capitalize',
    }}>
      {children}
    </span>
  )
}

function Pagination({ page, totalPages, buildHref }: {
  page: number; totalPages: number; buildHref: (p: number) => string
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 20px', borderTop: `1px solid ${t.borderSoft}`,
      background: t.cardMuted,
    }}>
      <span style={{ fontSize: 12, color: t.textFaint }}>
        Page {page} of {totalPages}
      </span>
      <div style={{ display: 'flex', gap: 6 }}>
        <Link href={page > 1 ? buildHref(page - 1) : '#'} style={pageBtn(page <= 1)}>
          <ChevronLeft size={14} color={t.textBody} />
        </Link>
        <Link href={page < totalPages ? buildHref(page + 1) : '#'} style={pageBtn(page >= totalPages)}>
          <ChevronRight size={14} color={t.textBody} />
        </Link>
      </div>
    </div>
  )
}

const headStyle: React.CSSProperties = {
  padding: '12px 20px', textAlign: 'left',
  fontSize: 10.5, fontWeight: 700, color: t.textFaint,
  textTransform: 'uppercase', letterSpacing: '.07em', whiteSpace: 'nowrap',
}

const cellStyle: React.CSSProperties = { padding: '14px 20px' }

function pageBtn(disabled: boolean): React.CSSProperties {
  return {
    width: 32, height: 32, borderRadius: 9,
    background: t.card, border: `1.5px solid ${t.borderStrong}`,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    opacity: disabled ? 0.35 : 1,
    pointerEvents: disabled ? 'none' : 'auto',
    textDecoration: 'none',
  }
}