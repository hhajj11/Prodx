'use client'
// FILE: src/components/auth/PwStrength.tsx
// Password strength indicator. Pure presentational — pulls logic from validation lib.

import { CheckCircle } from 'lucide-react'
import { passwordStrength } from '@/lib/validation/register'

export default function PwStrength({ pw }: { pw: string }) {
  const checks = [
    { l: '8+ chars', ok: pw.length >= 8 },
    { l: 'Uppercase', ok: /[A-Z]/.test(pw) },
    { l: 'Number', ok: /\d/.test(pw) },
    { l: 'Symbol', ok: /[^A-Za-z0-9]/.test(pw) },
  ]
  const { score, label } = passwordStrength(pw)
  const col = ['', '#C43B3B', '#C17B2F', '#C17B2F', '#1A6B3C'][score]

  if (!pw) return null

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i < score ? col : '#ede8e0',
            transition: 'background .3s',
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {checks.map(({ l, ok }) => (
            <span key={l} style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 11, color: ok ? '#1A6B3C' : '#c9c2b8', fontWeight: 600,
              transition: 'color .2s',
            }}>
              <CheckCircle size={9} color={ok ? '#1A6B3C' : '#e8e3db'} />{l}
            </span>
          ))}
        </div>
        {score > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: col }}>{label}</span>}
      </div>
    </div>
  )
}