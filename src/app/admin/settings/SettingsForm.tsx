'use client'

// FILE: src/app/admin/settings/SettingsForm.tsx

import { useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { adminTheme as t } from '@/lib/admin/theme'

interface Props {
  setting: {
    key: string
    value: any          // stored as jsonb — could be string, number, boolean
    description?: string
    category?: string
    _isDefault?: boolean // flag for rows not yet in DB
  }
  isLast: boolean
}

// Parse jsonb value to something editable
function parseValue(raw: any): { type: 'boolean' | 'number' | 'string'; display: string } {
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw) } catch { /* keep as string */ }
  }
  if (typeof raw === 'boolean') return { type: 'boolean', display: String(raw) }
  if (typeof raw === 'number')  return { type: 'number',  display: String(raw) }
  return { type: 'string', display: String(raw ?? '') }
}

export function SettingsForm({ setting, isLast }: Props) {
  const parsed = parseValue(setting.value)
  const [value,   setValue]   = useState(parsed.display)
  const [saving,  setSaving]  = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [error,   setError]   = useState('')

  const changed = value !== parsed.display

  async function handleSave() {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const res = await fetch('/api/admin/settings/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: setting.key, value, category: setting.category, description: setting.description }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Save failed'); return }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '14px 22px',
      borderBottom: isLast ? 'none' : `1px solid ${t.borderSoft}`,
    }}>
      {/* Key + description */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <code style={{
            fontSize: 12, fontWeight: 700, color: t.text,
            fontFamily: 'ui-monospace, monospace',
            background: t.cardMuted, padding: '1px 6px', borderRadius: 5,
            border: `1px solid ${t.border}`,
          }}>
            {setting.key}
          </code>
          {setting._isDefault && (
            <span style={{
              fontSize: 9, fontWeight: 700, color: t.textGhost,
              textTransform: 'uppercase', letterSpacing: '.05em',
              background: t.cardMuted, padding: '1px 6px', borderRadius: 5,
              border: `1px solid ${t.border}`,
            }}>
              default
            </span>
          )}
        </div>
        {setting.description && (
          <p style={{ fontSize: 11, color: t.textFaint, margin: 0 }}>{setting.description}</p>
        )}
        {error && (
          <p style={{ fontSize: 11, color: t.danger, margin: '4px 0 0', fontWeight: 600 }}>{error}</p>
        )}
      </div>

      {/* Input */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {parsed.type === 'boolean' ? (
          <button
            onClick={() => { setValue(value === 'true' ? 'false' : 'true') }}
            style={{
              width: 46, height: 26, borderRadius: 13,
              background: value === 'true' ? t.success : t.borderStrong,
              border: 'none', cursor: 'pointer', position: 'relative',
              transition: 'background .2s',
            }}
          >
            <span style={{
              position: 'absolute', top: 3,
              left: value === 'true' ? 22 : 3,
              width: 20, height: 20, borderRadius: 10,
              background: '#fff',
              boxShadow: '0 1px 3px rgba(0,0,0,.2)',
              transition: 'left .2s',
            }} />
          </button>
        ) : (
          <input
            value={value}
            onChange={e => setValue(e.target.value)}
            type={parsed.type === 'number' ? 'number' : 'text'}
            style={{
              width: parsed.type === 'number' ? 90 : 200,
              padding: '7px 11px', borderRadius: 9,
              border: `1.5px solid ${changed ? t.warning : t.border}`,
              background: t.cardMuted, color: t.text,
              fontSize: 13, fontFamily: t.font, outline: 'none',
              transition: 'border-color .15s',
            }}
          />
        )}

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={saving || (!changed && !saved)}
          style={{
            padding: '7px 14px', borderRadius: 9,
            background: saved   ? t.successBg
                      : changed ? t.warningBg
                      :           t.cardMuted,
            border: `1.5px solid ${
              saved   ? t.successBorder
            : changed ? t.warningBorder
            :           t.border}`,
            color: saved   ? t.success
                 : changed ? t.warning
                 :           t.textGhost,
            fontSize: 12, fontWeight: 700,
            fontFamily: t.font,
            cursor: saving || (!changed && !saved) ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', gap: 5,
            transition: 'all .15s',
            whiteSpace: 'nowrap',
          }}
        >
          {saving
            ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />Saving</>
            : saved
              ? <><CheckCircle2 size={12} />Saved</>
              : 'Save'}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}