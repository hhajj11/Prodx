'use client'
// FILE: src/components/auth/Field.tsx
// Small, themed field wrapper. Error renders directly under the input.
// Keeps a11y solid: aria-invalid + aria-describedby wired up automatically.

import { ReactNode, useId } from 'react'
import { AlertCircle } from 'lucide-react'

type Props = {
  label: string
  optional?: boolean
  hint?: string
  error?: string | null
  icon?: ReactNode
  children: (ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode
}

export default function Field({ label, optional, hint, error, icon, children }: Props) {
  const id = useId()
  const errId = `${id}-err`
  const hintId = `${id}-hint`
  const invalid = !!error
  const describedBy = invalid ? errId : hint ? hintId : undefined

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span style={{ color: '#c9c2b8', fontWeight: 500, marginLeft: 6 }}>(optional)</span>}
      </label>

      <div style={{ position: 'relative' }}>
        {icon && (
          <div style={{
            position: 'absolute', left: 15, top: '50%',
            transform: 'translateY(-50%)', pointerEvents: 'none',
            display: 'flex', zIndex: 1,
          }}>
            {icon}
          </div>
        )}
        {children({ id, describedBy, invalid })}
      </div>

      {!invalid && hint && (
        <p id={hintId} style={{ fontSize: 11.5, color: '#9a8f82', marginTop: 6, lineHeight: 1.4 }}>
          {hint}
        </p>
      )}

      {invalid && (
        <p
          id={errId}
          role="alert"
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, color: '#C43B3B', fontWeight: 600,
            marginTop: 7, lineHeight: 1.4,
          }}
        >
          <AlertCircle size={12} style={{ flexShrink: 0 }} />
          {error}
        </p>
      )}
    </div>
  )
}