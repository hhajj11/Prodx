// FILE: src/components/product/safety-section.tsx
import { Users, AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react'

interface SafetySectionProps {
  safety: { suitable_for: string[]; not_recommended_for: string[]; allergen_warnings: string[]; special_considerations: string[] }
}

export function SafetySection({ safety }: SafetySectionProps) {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: safety.allergen_warnings.length > 0 || safety.special_considerations.length > 0 ? 12 : 0 }}>
        <div style={{ padding: '14px 16px', borderRadius: 14, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Users size={12} color="#15803d"/>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#15803d', textTransform: 'uppercase', letterSpacing: '.06em' }}>Suitable For</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {safety.suitable_for.length > 0 ? safety.suitable_for.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 7, fontSize: 12, color: '#166534', lineHeight: 1.5 }}>
                <CheckCircle size={12} color="#15803d" style={{ flexShrink: 0, marginTop: 1 }}/>{item}
              </div>
            )) : <span style={{ fontSize: 12, color: '#9a8f82', fontStyle: 'italic' }}>Not specified</span>}
          </div>
        </div>
        <div style={{ padding: '14px 16px', borderRadius: 14, background: '#fef2f2', border: '1px solid #fecaca' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <AlertTriangle size={12} color="#b91c1c"/>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '.06em' }}>Not Recommended</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {safety.not_recommended_for.length > 0 ? safety.not_recommended_for.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 7, fontSize: 12, color: '#991b1b', lineHeight: 1.5 }}>
                <XCircle size={12} color="#b91c1c" style={{ flexShrink: 0, marginTop: 1 }}/>{item}
              </div>
            )) : <span style={{ fontSize: 12, color: '#9a8f82', fontStyle: 'italic' }}>No restrictions identified</span>}
          </div>
        </div>
      </div>
      {safety.allergen_warnings.length > 0 && (
        <div style={{ padding: '12px 14px', borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <AlertTriangle size={11} color="#b45309"/>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#b45309', textTransform: 'uppercase', letterSpacing: '.06em' }}>Allergen Warnings</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {safety.allergen_warnings.map((w, i) => (
              <span key={i} style={{ padding: '3px 9px', borderRadius: 100, background: '#fde68a', fontSize: 11, color: '#92400e', fontWeight: 700 }}>⚠️ {w}</span>
            ))}
          </div>
        </div>
      )}
      {safety.special_considerations.length > 0 && (
        <div style={{ padding: '12px 14px', borderRadius: 12, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Info size={11} color="#1d4ed8"/>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: '.06em' }}>Special Considerations</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {safety.special_considerations.map((c, i) => (
              <div key={i} style={{ display: 'flex', gap: 7, fontSize: 12, color: '#1e40af' }}>
                <Info size={11} color="#1d4ed8" style={{ flexShrink: 0, marginTop: 1 }}/>{c}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}