'use client'

// FILE: src/app/admin/reports/[id]/ReportStatusActions.tsx

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Loader2, ChevronDown } from 'lucide-react'
import { adminTheme as t, statusStyles } from '@/lib/admin/theme'

const STATUS_OPTIONS = ['pending', 'investigating', 'confirmed', 'dismissed', 'resolved'] as const
type ReportStatus = typeof STATUS_OPTIONS[number]

interface Props {
  reportId: string
  currentStatus: ReportStatus
  currentNotes: string
}

export function ReportStatusActions({ reportId, currentStatus, currentNotes }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<ReportStatus>(currentStatus)
  const [notes,  setNotes]  = useState(currentNotes)
  const [saving, setSaving] = useState(false)
  const [saved,  setSaved]  = useState(false)
  const [error,  setError]  = useState('')

  const changed = status !== currentStatus || notes !== currentNotes

  async function handleSave() {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const res = await fetch(`/api/admin/reports/${reportId}/update`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolution_notes: notes }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to update'); return }
      setSaved(true)
      router.refresh()
      setTimeout(() => setSaved(false), 3000)
    } catch {
      setError('Network error, please try again.')
    } finally {
      setSaving(false)
    }
  }

  const stat = statusStyles[status] ?? statusStyles.pending

  return (
    <div style={{
      background: t.card, borderRadius: 16,
      border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
      padding: '16px 18px',
    }}>
      <p style={{
        fontSize: 11, fontWeight: 700, color: t.textFaint,
        textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 14px',
      }}>
        Admin Actions
      </p>

      {/* Status selector */}
      <label style={labelStyle}>Status</label>
      <div style={{ position: 'relative', marginBottom: 12 }}>
        <select
          value={status}
          onChange={e => setStatus(e.target.value as ReportStatus)}
          style={{
            width: '100%', padding: '9px 36px 9px 12px',
            borderRadius: 10, border: `1.5px solid ${stat.border}`,
            background: stat.bg, color: stat.text,
            fontSize: 12.5, fontWeight: 700,
            fontFamily: t.font, cursor: 'pointer', outline: 'none',
            appearance: 'none', textTransform: 'capitalize',
          }}
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s} style={{ textTransform: 'capitalize' }}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
        <ChevronDown size={14} color={stat.text} style={{
          position: 'absolute', right: 10, top: '50%',
          transform: 'translateY(-50%)', pointerEvents: 'none',
        }} />
      </div>

      {/* Resolution notes */}
      <label style={labelStyle}>Resolution Notes</label>
      <textarea
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder="Add internal notes about this report's resolution…"
        rows={4}
        style={{
          width: '100%', padding: '9px 12px',
          borderRadius: 10, border: `1.5px solid ${t.border}`,
          background: t.cardMuted, color: t.text,
          fontSize: 12.5, fontFamily: t.font,
          resize: 'vertical', outline: 'none', lineHeight: 1.5,
        }}
      />

      {error && (
        <div style={{ fontSize: 12, color: t.danger, marginTop: 8, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || (!changed && !saved)}
        style={{
          marginTop: 12, width: '100%', padding: '10px',
          borderRadius: 10,
          background: saved    ? t.successBg
                    : changed  ? t.info
                    :            t.cardMuted,
          color:  saved   ? t.success
                : changed ? '#fff'
                :           t.textFaint,
          border: `1.5px solid ${
            saved   ? t.successBorder
          : changed ? t.info
          :           t.border}`,
          fontSize: 12.5, fontWeight: 700,
          fontFamily: t.font,
          cursor: saving || (!changed && !saved) ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          transition: 'all .2s',
          opacity: saving ? 0.7 : 1,
        }}
      >
        {saving
          ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</>
          : saved
            ? <><CheckCircle2 size={13} /> Saved</>
            : 'Save Changes'}
      </button>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11, fontWeight: 700,
  color: 'var(--textFaint, #9a8f82)',
  marginBottom: 5,
  textTransform: 'uppercase', letterSpacing: '.04em',
}