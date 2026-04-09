// FILE: src/components/product/counterfeit-risk-badge.tsx
import { Shield, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react'

interface CounterfeitRiskProps {
  assessment: { risk: 'low'|'medium'|'high'; confidence: number; indicators: string[]; recommendation: string }
}

export function CounterfeitRiskBadge({ assessment }: CounterfeitRiskProps) {
  const cfg = {
    low:    { c: '#15803d', bg: '#f0fdf4', b: '#bbf7d0', Icon: CheckCircle,   lbl: 'Low Risk',    sub: 'Likely Authentic' },
    medium: { c: '#b45309', bg: '#fffbeb', b: '#fde68a', Icon: AlertCircle,   lbl: 'Medium Risk', sub: 'Unverified' },
    high:   { c: '#b91c1c', bg: '#fef2f2', b: '#fecaca', Icon: AlertTriangle, lbl: 'High Risk',   sub: 'Possible Counterfeit' },
  }[assessment.risk]
  const { c, bg, b, Icon, lbl, sub } = cfg

  return (
    <div style={{ background: '#fff', borderRadius: 18, border: '1px solid #e8e3db', padding: 22, boxShadow: '0 1px 4px rgba(0,0,0,.04)' }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: '#1a1a1a', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
        <Shield size={14} color="#1d4ed8"/> Counterfeit Assessment
      </div>
      <div style={{ padding: '14px', borderRadius: 14, background: bg, border: `1px solid ${b}`, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `${c}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={18} color={c}/>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 900, color: c }}>{lbl}</div>
            <div style={{ fontSize: 11, color: '#6b6059' }}>{sub}</div>
          </div>
        </div>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 5 }}>Confidence</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, height: 5, background: '#ede8e0', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${assessment.confidence}%`, background: c, borderRadius: 3 }}/>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: c, flexShrink: 0 }}>{assessment.confidence}%</span>
        </div>
      </div>
      <div style={{ padding: '10px 13px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', marginBottom: 12 }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 5 }}>Recommendation</div>
        <div style={{ fontSize: 12, color: '#4a4540', lineHeight: 1.6 }}>{assessment.recommendation}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {assessment.indicators.map((ind, i) => (
          <div key={i} style={{ display: 'flex', gap: 7, fontSize: 11, color: '#9a8f82' }}>
            <span style={{ color: '#c9c2b8', flexShrink: 0 }}>·</span>{ind}
          </div>
        ))}
      </div>
    </div>
  )
}