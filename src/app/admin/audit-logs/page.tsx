// FILE: src/app/admin/audit-logs/page.tsx
//
// Converted to creamy premium theme.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { FileText, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDateTime, formatNumber, getEntityIcon } from '@/lib/admin/utils'
import { adminTheme as t } from '@/lib/admin/theme'

interface SearchParams { page?: string; action?: string; entity_type?: string }

const ACTION_COLORS: Record<string, string> = {
  create: '#1A6B3C',
  update: '#2563EB',
  delete: '#C43B3B',
  login:  '#7C3AED',
  export: '#C17B2F',
}

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createServerSupabaseClient()
  const page = parseInt(params.page || '1')
  const limit = 30

  let query = supabase.from('audit_logs').select('*', { count: 'exact' })
  if (params.action)      query = query.eq('action', params.action)
  if (params.entity_type) query = query.eq('entity_type', params.entity_type)

  const { data: logs, count } = await query
    .order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)
  const totalPages = Math.ceil((count || 0) / limit)

  return (
    <div style={{ fontFamily: t.font }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
          Audit Logs
        </h1>
        <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>
          {formatNumber(count || 0)} total entries
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <select name="action" defaultValue={params.action ?? ''} style={selectStyle}>
          <option value="">All Actions</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
          <option value="login">Login</option>
        </select>
        <select name="entity_type" defaultValue={params.entity_type ?? ''} style={selectStyle}>
          <option value="">All Types</option>
          <option value="product">Product</option>
          <option value="user">User</option>
          <option value="report">Report</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      <div style={{
        background: t.card, borderRadius: t.radiusXl,
        border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
        overflow: 'hidden',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: t.cardMuted, borderBottom: `1px solid ${t.border}` }}>
                {['Action', 'Entity', 'Details', 'Time'].map(h => (
                  <th key={h} style={headStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(logs || []).map((log: any, i) => (
                <tr key={log.id} style={{
                  borderBottom: i < logs!.length - 1 ? `1px solid ${t.borderSoft}` : 'none',
                }}>
                  <td style={cellStyle}>
                    <span style={{
                      fontSize: 13, fontWeight: 700,
                      color: ACTION_COLORS[log.action] ?? t.textBody,
                    }}>
                      {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                    </span>
                  </td>
                  <td style={cellStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 16 }}>{getEntityIcon(log.entity_type)}</span>
                      <span style={{ fontSize: 13, color: t.textBody, textTransform: 'capitalize' }}>
                        {log.entity_type}
                      </span>
                    </div>
                  </td>
                  <td style={cellStyle}>
                    {log.entity_name ? (
                      <span style={{ fontSize: 13, color: t.text }}>&ldquo;{log.entity_name}&rdquo;</span>
                    ) : (
                      <span style={{ fontSize: 11, color: t.textGhost, fontFamily: 'ui-monospace, monospace' }}>
                        ID: {log.entity_id?.slice(0, 8)}…
                      </span>
                    )}
                  </td>
                  <td style={cellStyle}>
                    <span style={{ fontSize: 12, color: t.textFaint }}>
                      {formatDateTime(log.created_at)}
                    </span>
                  </td>
                </tr>
              ))}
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
            <span style={{ fontSize: 12, color: t.textFaint }}>Page {page} of {totalPages}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <Link href={page > 1
                ? `/admin/audit-logs?page=${page - 1}${params.action ? `&action=${params.action}` : ''}`
                : '#'} style={pageBtn(page <= 1)}>
                <ChevronLeft size={14} color={t.textBody} />
              </Link>
              <Link href={page < totalPages
                ? `/admin/audit-logs?page=${page + 1}${params.action ? `&action=${params.action}` : ''}`
                : '#'} style={pageBtn(page >= totalPages)}>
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
const cellStyle: React.CSSProperties = { padding: '14px 20px' }
const selectStyle: React.CSSProperties = {
  padding: '9px 14px', borderRadius: 12,
  background: t.card, border: `1.5px solid ${t.borderStrong}`,
  fontSize: 12.5, fontWeight: 600, color: t.text,
  fontFamily: t.font, cursor: 'pointer', outline: 'none',
}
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