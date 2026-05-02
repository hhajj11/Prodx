'use client'

// FILE: src/app/admin/audit-logs/AuditLogsFilters.tsx

import { useRouter } from 'next/navigation'
import { adminTheme as t } from '@/lib/admin/theme'

const ACTIONS = [
  { value: 'create',               label: 'Create' },
  { value: 'update',               label: 'Update' },
  { value: 'delete',               label: 'Delete' },
  { value: 'login',                label: 'Login' },
  { value: 'update_report_status', label: 'Report Status Update' },
]

const ENTITY_TYPES = [
  { value: 'product',            label: 'Product' },
  { value: 'user',               label: 'User' },
  { value: 'report',             label: 'Report' },
  { value: 'counterfeit_report', label: 'Counterfeit Report' },
  { value: 'settings',           label: 'Settings' },
]

interface Props { action?: string; entityType?: string }

export function AuditLogsFilters({ action, entityType }: Props) {
  const router = useRouter()

  function navigate(newAction?: string, newEntityType?: string) {
    const qs = new URLSearchParams()
    qs.set('page', '1')
    if (newAction)      qs.set('action', newAction)
    if (newEntityType)  qs.set('entity_type', newEntityType)
    router.push(`/admin/audit-logs?${qs.toString()}`)
  }

  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
      <select
        value={action ?? ''}
        onChange={e => navigate(e.target.value || undefined, entityType)}
        style={selectStyle}
      >
        <option value="">All Actions</option>
        {ACTIONS.map(a => (
          <option key={a.value} value={a.value}>{a.label}</option>
        ))}
      </select>

      <select
        value={entityType ?? ''}
        onChange={e => navigate(action, e.target.value || undefined)}
        style={selectStyle}
      >
        <option value="">All Entity Types</option>
        {ENTITY_TYPES.map(et => (
          <option key={et.value} value={et.value}>{et.label}</option>
        ))}
      </select>

      {(action || entityType) && (
        <button
          onClick={() => router.push('/admin/audit-logs')}
          style={{
            padding: '9px 14px', borderRadius: 12,
            background: t.dangerBg, border: `1.5px solid ${t.dangerBorder}`,
            fontSize: 12, fontWeight: 700, color: t.danger,
            fontFamily: t.font, cursor: 'pointer',
          }}
        >
          Clear filters
        </button>
      )}
    </div>
  )
}

const selectStyle: React.CSSProperties = {
  padding: '9px 14px', borderRadius: 12,
  background: t.card, border: `1.5px solid ${t.borderStrong}`,
  fontSize: 12.5, fontWeight: 600, color: t.text,
  fontFamily: t.font, cursor: 'pointer', outline: 'none',
}