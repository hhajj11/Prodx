// FILE: src/app/admin/audit-logs/page.tsx
//
// Creamy premium theme — filters now navigate on change.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { FileText, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDateTime, formatNumber, getEntityIcon } from '@/lib/admin/utils'
import { adminTheme as t } from '@/lib/admin/theme'
import { AuditLogsFilters } from './AuditLogsFilters'

interface SearchParams { page?: string; action?: string; entity_type?: string }

const ACTION_COLORS: Record<string, string> = {
  create:               t.success,
  update:               t.info,
  delete:               t.danger,
  login:                t.purple,
  export:               t.warning,
  update_report_status: t.info,
}

const ACTION_BG: Record<string, string> = {
  create:               t.successBg,
  update:               t.infoBg,
  delete:               t.dangerBg,
  login:                t.purpleBg,
  export:               t.warningBg,
  update_report_status: t.infoBg,
}

const ACTION_BORDER: Record<string, string> = {
  create:               t.successBorder,
  update:               t.infoBorder,
  delete:               t.dangerBorder,
  login:                t.purpleBorder,
  export:               t.warningBorder,
  update_report_status: t.infoBorder,
}

function actionLabel(action: string) {
  return action.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params    = await searchParams
  const supabase  = await createServerSupabaseClient()
  const page      = parseInt(params.page || '1')
  const limit     = 30

  let query = supabase.from('audit_logs').select('*', { count: 'exact' })
  if (params.action)      query = query.eq('action', params.action)
  if (params.entity_type) query = query.eq('entity_type', params.entity_type)

  const { data: logs, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)

  const totalPages = Math.ceil((count || 0) / limit)

  function buildHref(p: number) {
    const qs = new URLSearchParams()
    qs.set('page', String(p))
    if (params.action)      qs.set('action', params.action)
    if (params.entity_type) qs.set('entity_type', params.entity_type)
    return `/admin/audit-logs?${qs.toString()}`
  }

  return (
    <div style={{ fontFamily: t.font }}>

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
          Audit Logs
        </h1>
        <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>
          {formatNumber(count || 0)} total entries
        </p>
      </div>

      {/* Filters — client component so selects navigate on change */}
      <AuditLogsFilters action={params.action} entityType={params.entity_type} />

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
                {['Action', 'Entity', 'Details', 'Changes', 'Time'].map(h => (
                  <th key={h} style={headStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(logs || []).map((log: any, i) => {
                const actionColor  = ACTION_COLORS[log.action] ?? t.textBody
                const actionBg     = ACTION_BG[log.action]     ?? 'rgba(0,0,0,.04)'
                const actionBorder = ACTION_BORDER[log.action] ?? 'rgba(0,0,0,.08)'
                return (
                  <tr key={log.id} style={{
                    borderBottom: i < (logs?.length ?? 0) - 1 ? `1px solid ${t.borderSoft}` : 'none',
                    transition: 'background .1s',
                  }}>

                    {/* Action */}
                    <td style={cellStyle}>
                      <span style={{
                        display: 'inline-block',
                        fontSize: 11, fontWeight: 700,
                        padding: '3px 10px', borderRadius: 100,
                        background: actionBg, color: actionColor,
                        border: `1px solid ${actionBorder}`,
                        whiteSpace: 'nowrap',
                      }}>
                        {actionLabel(log.action)}
                      </span>
                    </td>

                    {/* Entity type */}
                    <td style={cellStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span style={{ fontSize: 16 }}>{getEntityIcon(log.entity_type)}</span>
                        <span style={{ fontSize: 13, color: t.textBody, textTransform: 'capitalize' }}>
                          {log.entity_type}
                        </span>
                      </div>
                    </td>

                    {/* Entity name / id */}
                    <td style={cellStyle}>
                      {log.entity_name ? (
                        <span style={{ fontSize: 13, color: t.text, fontWeight: 600 }}>
                          &ldquo;{log.entity_name}&rdquo;
                        </span>
                      ) : log.entity_id ? (
                        <span style={{ fontSize: 11, color: t.textGhost, fontFamily: 'ui-monospace, monospace' }}>
                          {log.entity_id.slice(0, 8)}…
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: t.textGhost }}>—</span>
                      )}
                    </td>

                    {/* New values preview */}
                    <td style={cellStyle}>
                      {log.new_values && Object.keys(log.new_values).length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 220 }}>
                          {Object.entries(log.new_values).slice(0, 3).map(([k, v]) => (
                            <span key={k} style={{
                              fontSize: 10, fontWeight: 600,
                              padding: '2px 7px', borderRadius: 6,
                              background: t.cardMuted,
                              border: `1px solid ${t.border}`,
                              color: t.textFaint,
                              whiteSpace: 'nowrap',
                            }}>
                              {k}: <span style={{ color: t.textBody }}>{String(v).slice(0, 20)}</span>
                            </span>
                          ))}
                          {Object.keys(log.new_values).length > 3 && (
                            <span style={{ fontSize: 10, color: t.textGhost }}>
                              +{Object.keys(log.new_values).length - 3} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: t.textGhost }}>—</span>
                      )}
                    </td>

                    {/* Time */}
                    <td style={cellStyle}>
                      <span style={{ fontSize: 12, color: t.textFaint, whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.created_at)}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {(!logs || logs.length === 0) && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <FileText size={40} color={t.borderStrong} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 15, fontWeight: 700, color: t.text, margin: 0 }}>No audit logs found</p>
            <p style={{ fontSize: 12, color: t.textFaint, margin: '4px 0 0' }}>
              Admin activities will be logged here.
            </p>
          </div>
        )}

        {totalPages > 1 && (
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
        )}
      </div>
    </div>
  )
}

const headStyle: React.CSSProperties = {
  padding: '12px 20px', textAlign: 'left',
  fontSize: 10.5, fontWeight: 700, color: t.textFaint,
  textTransform: 'uppercase', letterSpacing: '.07em', whiteSpace: 'nowrap',
}
const cellStyle: React.CSSProperties = { padding: '13px 20px', verticalAlign: 'middle' }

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