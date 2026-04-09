'use client'
// FILE: src/components/product/trust-score-display.tsx
import { TrendingUp, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

interface TrustScoreProps {
  scoreData: {
    total: number
    components: {
      origin:        { score: number; weight: number; description: string }
      safety:        { score: number; weight: number; description: string }
      authenticity:  { score: number; weight: number; description: string }
      environmental: { score: number; weight: number; description: string }
      ethical:       { score: number; weight: number; description: string }
    }
    reasons: string[]
  }
}

export function TrustScoreDisplay({ scoreData }: TrustScoreProps) {
  const [open, setOpen] = useState(false)
  const c = scoreData.total >= 80 ? '#15803d' : scoreData.total >= 60 ? '#b45309' : '#b91c1c'
  const lbl = scoreData.total >= 85 ? 'Excellent' : scoreData.total >= 70 ? 'Good' : scoreData.total >= 50 ? 'Moderate' : 'Low'
  const cc = (s: number) => s >= 80 ? '#15803d' : s >= 60 ? '#b45309' : '#b91c1c'

  return (
    <div style={{ background: '#fff', borderRadius: 18, border: '1px solid #e8e3db', padding: 22, boxShadow: '0 1px 4px rgba(0,0,0,.04)' }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: '#1a1a1a', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
        <TrendingUp size={14} color="#92400e"/> Trust Score
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
          <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="40" cy="40" r="32" fill="none" stroke="#ede8e0" strokeWidth="5"/>
            <circle cx="40" cy="40" r="32" fill="none" stroke={c} strokeWidth="5"
              strokeLinecap="round" strokeDasharray="201"
              strokeDashoffset={201 - (scoreData.total / 100) * 201}/>
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: c, lineHeight: 1 }}>{scoreData.total}</div>
            <div style={{ fontSize: 7, color: '#9a8f82', fontWeight: 700 }}>/ 100</div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 900, color: c, marginBottom: 3 }}>{lbl}</div>
          <div style={{ fontSize: 11, color: '#9a8f82' }}>Trust Level</div>
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 100, background: `${c}10`, border: `1px solid ${c}30`, fontSize: 10, fontWeight: 700, color: c }}>
            {scoreData.total >= 80 ? '✓ Verified' : scoreData.total >= 60 ? '⚠ Unverified' : '✗ Risk'}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
        {scoreData.reasons.slice(0, 3).map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: 7, fontSize: 12, color: '#6b6059' }}>
            <span style={{ color: '#92400e', flexShrink: 0 }}>→</span>{r}
          </div>
        ))}
      </div>
      <button onClick={() => setOpen(!open)} style={{ width: '100%', padding: '9px 14px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#9a8f82', cursor: 'pointer', fontFamily: 'inherit' }}>
        {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {open ? 'Hide' : 'Show'} Breakdown
      </button>
      {open && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ede8e0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Object.entries(scoreData.components).map(([key, comp]) => (
            <div key={key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6059', textTransform: 'capitalize' }}>{key}</span>
                <span style={{ fontSize: 11, fontWeight: 800, color: cc(comp.score) }}>{comp.score}/100</span>
              </div>
              <div style={{ height: 4, background: '#ede8e0', borderRadius: 2, overflow: 'hidden', marginBottom: 4 }}>
                <div style={{ height: '100%', width: `${comp.score}%`, background: cc(comp.score), borderRadius: 2 }}/>
              </div>
              <div style={{ fontSize: 11, color: '#9a8f82', lineHeight: 1.5 }}>{comp.description}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}