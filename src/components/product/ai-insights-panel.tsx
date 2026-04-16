'use client'
// FILE: src/components/product/ai-insights-panel.tsx
// v3 — Restructured for clarity: Summary → Benefits/Risks → Personal → Why → Tips
//      No repeated points. Each section is clearly labelled and easy to scan.

import { useEffect, useState } from 'react'
import {
  CheckCircle, AlertTriangle, ChevronRight, User, AlertCircle,
  Sparkles, Info, TrendingUp,
} from 'lucide-react'
import type { AIInsights, AIInsightsPayload } from '@/app/api/ai-insights/route'

interface Props { payload: AIInsightsPayload }

// ── Config ─────────────────────────────────────────────────────────────────

const VERDICT_CFG = {
  excellent: { label: 'Excellent Choice',    c: '#15803d', bg: '#f0fdf4', b: '#bbf7d0' },
  good:      { label: 'Good Choice',         c: '#166534', bg: '#dcfce7', b: '#86efac' },
  moderate:  { label: 'Use with Moderation', c: '#b45309', bg: '#fffbeb', b: '#fde68a' },
  poor:      { label: 'Not Recommended',     c: '#b91c1c', bg: '#fef2f2', b: '#fecaca' },
}

const PERSONAL_CFG = {
  safe:    { label: 'Safe for you',   c: '#15803d', bg: '#f0fdf4', b: '#bbf7d0', dot: '#22c55e' },
  caution: { label: 'Use with care', c: '#b45309', bg: '#fffbeb', b: '#fde68a', dot: '#f59e0b' },
  avoid:   { label: 'Avoid',         c: '#b91c1c', bg: '#fef2f2', b: '#fecaca', dot: '#ef4444' },
}

// ── Loading skeleton ────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{`@keyframes shimmer{0%{opacity:.45}50%{opacity:.85}100%{opacity:.45}}`}</style>
      {[82, 65, 50, 90, 45].map((w, i) => (
        <div key={i} style={{
          height: i === 3 ? 64 : 12,
          borderRadius: i === 3 ? 12 : 6,
          width: `${w}%`,
          background: '#ede8e0',
          animation: `shimmer 1.5s ease-in-out infinite`,
          animationDelay: `${i * .12}s`,
        }}/>
      ))}
    </div>
  )
}

// ── Small reusable bits ─────────────────────────────────────────────────────

function BlockLabel({ text, color = '#9a8f82' }: { text: string; color?: string }) {
  return (
    <div style={{
      fontSize: 9,
      fontWeight: 800,
      color,
      textTransform: 'uppercase',
      letterSpacing: '.09em',
      marginBottom: 8,
    }}>
      {text}
    </div>
  )
}

function PersonalReasonRow({ text }: { text: string }) {
  const isAvoid   = text.startsWith('🚫') || text.toUpperCase().includes('AVOID')
  const isCaution = text.startsWith('⚠')
  const c = isAvoid ? '#b91c1c' : isCaution ? '#b45309' : '#15803d'
  const Icon = isAvoid ? AlertCircle : isCaution ? AlertTriangle : CheckCircle

  return (
    <div style={{ display: 'flex', gap: 8, fontSize: 12.5, color: c, lineHeight: 1.55, fontWeight: isAvoid || isCaution ? 600 : 400 }}>
      <span style={{ flexShrink: 0, marginTop: 1 }}>
        <Icon size={13} color={c}/>
      </span>
      {text.replace(/^[🚫⚠✓✗]\s*/, '')}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════

export function AIInsightsPanel({ payload }: Props) {
  const [insights, setInsights] = useState<AIInsights | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(false)
  const hasProfile = !!payload.user_profile

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/ai-insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error()
        const data: AIInsights = await res.json()
        if (!cancelled) { setInsights(data); setLoading(false) }
      } catch {
        if (!cancelled) { setError(true); setLoading(false) }
      }
    })()
    return () => { cancelled = true }
  }, []) // eslint-disable-line

  if (loading) return <LoadingSkeleton />

  if (error) {
    return (
      <div style={{ display: 'flex', gap: 10, padding: '12px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
        <Info size={14} color="#9a8f82" style={{ flexShrink: 0, marginTop: 1 }}/>
        <p style={{ fontSize: 13, color: '#9a8f82', lineHeight: 1.6, margin: 0 }}>
          AI analysis temporarily unavailable. See the manual sections below for full product intelligence.
        </p>
      </div>
    )
  }

  if (!insights) return null

  const vCfg = VERDICT_CFG[insights.verdict] ?? VERDICT_CFG.moderate
  const pCfg = insights.personalVerdict ? PERSONAL_CFG[insights.personalVerdict] : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── VERDICT PILLS ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '5px 13px', borderRadius: 100,
          background: vCfg.bg, border: `1px solid ${vCfg.b}`,
          fontSize: 12, fontWeight: 700, color: vCfg.c,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: vCfg.c, display: 'inline-block' }}/>
          {vCfg.label}
        </div>

        {hasProfile && pCfg && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '5px 13px', borderRadius: 100,
            background: pCfg.bg, border: `1px solid ${pCfg.b}`,
            fontSize: 12, fontWeight: 700, color: pCfg.c,
          }}>
            <User size={10}/>
            For you: {pCfg.label}
          </div>
        )}
      </div>

      {/* ── SUMMARY ─────────────────────────────────────────────────── */}
      {insights.summary && (
        <p style={{ fontSize: 13.5, color: '#4a4540', lineHeight: 1.72, margin: 0 }}>
          {insights.summary}
        </p>
      )}

      {/* ── BENEFITS + RISKS GRID ───────────────────────────────────── */}
      {(insights.keyBenefits?.length > 0 || insights.keyRisks?.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>

          {/* Benefits */}
          {insights.keyBenefits?.length > 0 && (
            <div style={{ padding: 14, borderRadius: 14, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: '#15803d', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 9, display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle size={9}/> What works
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {insights.keyBenefits.map((b, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#166534', lineHeight: 1.5, display: 'flex', gap: 6 }}>
                    <span style={{ fontWeight: 900, flexShrink: 0, color: '#15803d' }}>+</span>{b}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Risks */}
          {insights.keyRisks?.length > 0 && (
            <div style={{ padding: 14, borderRadius: 14, background: '#fef2f2', border: '1px solid #fecaca' }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: '#b91c1c', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 9, display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertTriangle size={9}/> Watch out for
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {insights.keyRisks.map((r, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#991b1b', lineHeight: 1.5, display: 'flex', gap: 6 }}>
                    <span style={{ fontWeight: 900, flexShrink: 0, color: '#b91c1c' }}>!</span>{r}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── PERSONALISED BLOCK ──────────────────────────────────────── */}
      {hasProfile && insights.personalReasons.length > 0 && pCfg && (
        <div style={{ padding: '14px 16px', borderRadius: 14, background: pCfg.bg, border: `1px solid ${pCfg.b}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
            <User size={12} color={pCfg.c}/>
            <span style={{ fontSize: 9, fontWeight: 800, color: pCfg.c, textTransform: 'uppercase', letterSpacing: '.08em' }}>
              Based on your health profile
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {insights.personalReasons.map((r, i) => (
              <PersonalReasonRow key={i} text={r}/>
            ))}
          </div>
        </div>
      )}

      {/* ── NO PROFILE PROMPT ───────────────────────────────────────── */}
      {!hasProfile && (
        <div style={{ padding: '10px 13px', borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', display: 'flex', gap: 9, alignItems: 'center' }}>
          <User size={13} color="#b45309"/>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#92400e', marginBottom: 2 }}>
              Analysis is not personalised
            </div>
            <a href="/profile/health" style={{ fontSize: 11, color: '#b45309', textDecoration: 'underline' }}>
              Set up your health profile
            </a>
            <span style={{ fontSize: 11, color: '#9a8f82' }}> to get personal safety verdicts</span>
          </div>
        </div>
      )}

      {/* ── WHY THIS SCORE ──────────────────────────────────────────── */}
      {insights.verdictReason && (
        <div style={{ padding: '12px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
          <BlockLabel text="Why this verdict"/>
          <div style={{ fontSize: 12.5, color: '#4a4540', lineHeight: 1.65 }}>
            {insights.verdictReason}
          </div>
        </div>
      )}

      {/* ── RECOMMENDATIONS / TIPS ──────────────────────────────────── */}
      {insights.tipsForConsumption?.length > 0 && (
        <div>
          <BlockLabel text="Recommendations" color="#92400e"/>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {insights.tipsForConsumption.map((tip, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12.5, color: '#6b6059', lineHeight: 1.55, padding: '9px 12px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                <ChevronRight size={13} color="#92400e" style={{ flexShrink: 0, marginTop: 1 }}/>
                {tip}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}