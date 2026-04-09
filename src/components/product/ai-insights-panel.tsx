'use client'
// FILE: src/components/product/ai-insights-panel.tsx
import { useEffect, useState } from 'react'
import { CheckCircle, AlertTriangle, ChevronRight, User, AlertCircle } from 'lucide-react'
import type { AIInsights, AIInsightsPayload } from '@/app/api/ai-insights/route'

interface Props { payload: AIInsightsPayload }

const VERDICT_CFG = {
  excellent: { label: 'Excellent Choice',    c: '#15803d', bg: '#f0fdf4', b: '#bbf7d0' },
  good:      { label: 'Good Choice',         c: '#166534', bg: '#dcfce7', b: '#86efac' },
  moderate:  { label: 'Use with Moderation', c: '#b45309', bg: '#fffbeb', b: '#fde68a' },
  poor:      { label: 'Not Recommended',     c: '#b91c1c', bg: '#fef2f2', b: '#fecaca' },
}
const PERSONAL_CFG = {
  safe:    { label: 'Safe for you',    c: '#15803d', bg: '#f0fdf4', b: '#bbf7d0', dot: '#22c55e' },
  caution: { label: 'Use with care',  c: '#b45309', bg: '#fffbeb', b: '#fde68a', dot: '#f59e0b' },
  avoid:   { label: 'Avoid',          c: '#b91c1c', bg: '#fef2f2', b: '#fecaca', dot: '#ef4444' },
}

export function AIInsightsPanel({ payload }: Props) {
  const [insights, setInsights] = useState<AIInsights | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(false)
  const hasProfile = !!payload.user_profile

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/ai-insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error()
        const data: AIInsights = await res.json()
        if (!cancelled) { setInsights(data); setLoading(false) }
      } catch {
        if (!cancelled) { setError(true); setLoading(false) }
      }
    })()
    return () => { cancelled = true }
  }, []) // eslint-disable-line

  const vCfg = insights ? (VERDICT_CFG[insights.verdict] ?? VERDICT_CFG.moderate) : null
  const pCfg = insights?.personalVerdict ? PERSONAL_CFG[insights.personalVerdict] : null

  return (
    <div>
      <style>{`@keyframes shimmer{0%{opacity:.5}50%{opacity:.9}100%{opacity:.5}}`}</style>

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {[88, 70, 55].map((w, i) => (
            <div key={i} style={{ height: 12, borderRadius: 6, width: `${w}%`, background: '#ede8e0', animation: 'shimmer 1.5s ease-in-out infinite', animationDelay: `${i * .15}s` }}/>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
            {[1, 2].map(i => <div key={i} style={{ height: 80, borderRadius: 12, background: '#f5f2ee', animation: 'shimmer 1.5s ease-in-out infinite', animationDelay: `${i * .2}s` }}/>)}
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <p style={{ fontSize: 13, color: '#9a8f82', lineHeight: 1.6 }}>
          AI analysis temporarily unavailable. See the manual sections below for full product intelligence.
        </p>
      )}

      {insights && !loading && (
        <div>
          {/* Verdict badges */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {vCfg && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 100, background: vCfg.bg, border: `1px solid ${vCfg.b}`, fontSize: 12, fontWeight: 700, color: vCfg.c }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: vCfg.c, display: 'inline-block' }}/>
                {vCfg.label}
              </div>
            )}
            {hasProfile && pCfg && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 100, background: pCfg.bg, border: `1px solid ${pCfg.b}`, fontSize: 12, fontWeight: 700, color: pCfg.c }}>
                <User size={10}/> For you: {pCfg.label}
              </div>
            )}
          </div>

          {/* PERSONALIZED block */}
          {hasProfile && insights.personalReasons.length > 0 && (
            <div style={{ padding: '14px 16px', borderRadius: 14, background: pCfg?.bg, border: `1px solid ${pCfg?.b}`, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <User size={12} color={pCfg?.c}/>
                <span style={{ fontSize: 10, fontWeight: 800, color: pCfg?.c, textTransform: 'uppercase', letterSpacing: '.07em' }}>
                  Personalised — Based on Your Health Profile
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {insights.personalReasons.map((r, i) => {
                  const isAvoid   = r.startsWith('🚫') || r.startsWith('⚠ AVOID')
                  const isCaution = r.startsWith('⚠')
                  const c = isAvoid ? '#b91c1c' : isCaution ? '#b45309' : '#15803d'
                  return (
                    <div key={i} style={{ fontSize: 13, color: c, lineHeight: 1.55, display: 'flex', gap: 8, fontWeight: isAvoid || isCaution ? 600 : 400 }}>
                      <span style={{ flexShrink: 0, marginTop: 1 }}>
                        {isAvoid ? <AlertCircle size={13} color="#b91c1c"/> : isCaution ? <AlertTriangle size={13} color="#b45309"/> : <CheckCircle size={13} color="#15803d"/>}
                      </span>
                      {r.replace(/^[🚫⚠✓✗]\s*/, '')}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* No profile prompt */}
          {!hasProfile && (
            <div style={{ padding: '11px 14px', borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', marginBottom: 14, display: 'flex', gap: 9, alignItems: 'center' }}>
              <User size={13} color="#b45309"/>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#92400e', marginBottom: 2 }}>Analysis is not personalised</div>
                <a href="/profile/health" style={{ fontSize: 11, color: '#b45309', textDecoration: 'underline' }}>Set up your health profile</a>
                <span style={{ fontSize: 11, color: '#9a8f82' }}> to get personal safety verdicts</span>
              </div>
            </div>
          )}

          {/* Summary */}
          <p style={{ fontSize: 14, color: '#4a4540', lineHeight: 1.72, marginBottom: 14 }}>{insights.summary}</p>

          {/* Verdict reason */}
          {insights.verdictReason && (
            <div style={{ padding: '11px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0', marginBottom: 14 }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 4 }}>Why this score</div>
              <div style={{ fontSize: 13, color: '#4a4540', lineHeight: 1.6 }}>{insights.verdictReason}</div>
            </div>
          )}

          {/* Benefits + Risks */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: insights.tipsForConsumption?.length ? 12 : 0 }}>
            {insights.keyBenefits?.length > 0 && (
              <div style={{ padding: '13px', borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: 9, fontWeight: 800, color: '#15803d', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 9, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle size={9}/> Benefits
                </div>
                {insights.keyBenefits.map((b, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#166534', lineHeight: 1.5, display: 'flex', gap: 5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 800, flexShrink: 0 }}>+</span>{b}
                  </div>
                ))}
              </div>
            )}
            {insights.keyRisks?.length > 0 && (
              <div style={{ padding: '13px', borderRadius: 12, background: '#fef2f2', border: '1px solid #fecaca' }}>
                <div style={{ fontSize: 9, fontWeight: 800, color: '#b91c1c', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 9, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <AlertTriangle size={9}/> Risks
                </div>
                {insights.keyRisks.map((r, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#991b1b', lineHeight: 1.5, display: 'flex', gap: 5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 800, flexShrink: 0 }}>!</span>{r}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tips */}
          {insights.tipsForConsumption?.length > 0 && (
            <div style={{ paddingTop: 12, borderTop: '1px solid #ede8e0' }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 8 }}>Recommendations</div>
              {insights.tipsForConsumption.map((tip, i) => (
                <div key={i} style={{ display: 'flex', gap: 7, fontSize: 12, color: '#6b6059', lineHeight: 1.55, marginBottom: 6 }}>
                  <ChevronRight size={12} color="#92400e" style={{ flexShrink: 0, marginTop: 1 }}/>{tip}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}