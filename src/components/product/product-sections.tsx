// FILE: src/components/product/product-sections.tsx

"use client"

import Link from 'next/link'
import { useState } from 'react'
import {
  AlertTriangle, AlertCircle, ShieldAlert, X,
  Package, Factory, MapPin, Globe, Truck, ExternalLink,
  Leaf, Zap, Info, ChevronDown, ChevronUp, CheckCircle,
  FlaskConical, Sparkles, Store, Award,
} from 'lucide-react'

// ── Theme tokens ───────────────────────────────────────────────────────────

const THEME = {
  bg: '#F7F4EF',
  card: '#FFFFFF',
  surface: '#FAF8F5',
  border: '#E8E3DB',
  borderSoft: '#EDE8E0',
  text: '#0D0D0D',
  textMid: '#4A4540',
  textMuted: '#9A8F82',
  textFaint: '#C9C2B8',
  // Accents
  safe: '#15803D',
  safeBg: '#F0FDF4',
  safeBorder: '#BBF7D0',
  caution: '#B45309',
  cautionBg: '#FFFBEB',
  cautionBorder: '#FDE68A',
  danger: '#B91C1C',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  accent: '#C17B2F',
  accentBg: 'rgba(193,123,47,.08)',
  accentBorder: 'rgba(193,123,47,.22)',
  info: '#1D4ED8',
  infoBg: '#EFF6FF',
  infoBorder: '#BFDBFE',
}

// ── Shared helpers ─────────────────────────────────────────────────────────

const cardStyle: React.CSSProperties = {
  background: THEME.card,
  borderRadius: 20,
  border: `1px solid ${THEME.border}`,
  padding: 24,
  marginBottom: 12,
  boxShadow: '0 1px 4px rgba(0,0,0,.04)',
}

function SectionEyebrow({ icon, label, color }: { icon: React.ReactNode; label: string; color?: string }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 800,
        color: color ?? THEME.textMuted,
        letterSpacing: '.1em',
        textTransform: 'uppercase',
        marginBottom: 6,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {icon}
      {label}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 1. PRODUCT WARNING BANNER
// Appears at the TOP of the For-You tab when there are high-severity issues.
// This fulfills the "warnings must be visually stronger" requirement.
// ══════════════════════════════════════════════════════════════════════════

export interface ProductWarning {
  severity: 'critical' | 'high' | 'medium'
  title: string
  description: string
}

export function ProductWarningBanner({
  warnings,
  personalVerdict,
}: {
  warnings: ProductWarning[]
  personalVerdict?: 'avoid' | 'caution' | 'good'
}) {
  const [expanded, setExpanded] = useState(true)

  // Only render banner for critical/high OR an avoid verdict
  const topSeverity = warnings.length > 0
    ? warnings.reduce<ProductWarning['severity']>((max, w) => {
        const order = { critical: 3, high: 2, medium: 1 }
        return order[w.severity] > order[max] ? w.severity : max
      }, 'medium')
    : null

  const shouldShow = topSeverity === 'critical' || topSeverity === 'high' || personalVerdict === 'avoid'
  if (!shouldShow || warnings.length === 0) return null

  const isCritical = topSeverity === 'critical' || personalVerdict === 'avoid'

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 20,
        marginBottom: 14,
        overflow: 'hidden',
        // Bold red gradient surface — eye-catching
        background: isCritical
          ? 'linear-gradient(145deg, #FEF2F2 0%, #FEE2E2 100%)'
          : 'linear-gradient(145deg, #FFFBEB 0%, #FEF3C7 100%)',
        border: `2px solid ${isCritical ? '#FCA5A5' : '#FCD34D'}`,
        boxShadow: isCritical
          ? '0 8px 32px -12px rgba(185,28,28,.28), 0 2px 8px rgba(185,28,28,.08)'
          : '0 8px 32px -12px rgba(180,83,9,.2), 0 2px 8px rgba(180,83,9,.06)',
        animation: 'warnPulse 2.4s ease-in-out infinite',
      }}
    >
      <style>{`
        @keyframes warnPulse {
          0%, 100% { box-shadow: 0 8px 32px -12px rgba(185,28,28,.28), 0 2px 8px rgba(185,28,28,.08); }
          50% { box-shadow: 0 12px 40px -12px rgba(185,28,28,.36), 0 2px 8px rgba(185,28,28,.12); }
        }
      `}</style>

      {/* Accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: isCritical ? '#B91C1C' : '#B45309',
        }}
      />

      <div style={{ padding: '18px 22px 16px' }}>
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: isCritical ? '#B91C1C' : '#B45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: `0 6px 16px ${isCritical ? 'rgba(185,28,28,.35)' : 'rgba(180,83,9,.3)'}`,
            }}
          >
            <ShieldAlert size={22} color="white" strokeWidth={2.5} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 9px',
                borderRadius: 100,
                background: isCritical ? '#B91C1C' : '#B45309',
                color: 'white',
                fontSize: 9,
                fontWeight: 900,
                letterSpacing: '.1em',
                textTransform: 'uppercase',
                marginBottom: 5,
              }}
            >
              <AlertTriangle size={9} /> {isCritical ? 'Critical warning' : 'Important warning'}
            </div>
            <div
              style={{
                fontSize: 17,
                fontWeight: 900,
                color: isCritical ? '#7F1D1D' : '#78350F',
                letterSpacing: '-0.4px',
                lineHeight: 1.25,
                marginBottom: 4,
              }}
            >
              {warnings.length === 1
                ? warnings[0].title
                : `${warnings.length} warnings detected`}
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: isCritical ? '#991B1B' : '#92400E',
                fontWeight: 500,
                lineHeight: 1.55,
              }}
            >
              {warnings.length === 1
                ? warnings[0].description
                : 'Review each warning below before using this product.'}
            </div>
          </div>

          {warnings.length > 1 && (
            <button
              onClick={() => setExpanded(!expanded)}
              style={{
                background: 'rgba(255,255,255,.7)',
                border: `1px solid ${isCritical ? '#FCA5A5' : '#FCD34D'}`,
                borderRadius: 10,
                padding: '6px 10px',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 10,
                fontWeight: 700,
                color: isCritical ? '#991B1B' : '#92400E',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                flexShrink: 0,
              }}
            >
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {expanded ? 'Hide' : 'Show all'}
            </button>
          )}
        </div>

        {/* Expanded list of all warnings */}
        {expanded && warnings.length > 1 && (
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {warnings.map((w, i) => {
              const severityColor =
                w.severity === 'critical' ? '#B91C1C' :
                w.severity === 'high' ? '#DC2626' : '#B45309'
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,.75)',
                    border: `1px solid ${isCritical ? 'rgba(252,165,165,.5)' : 'rgba(252,211,77,.5)'}`,
                  }}
                >
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: severityColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    <AlertCircle size={12} color="white" strokeWidth={3} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: THEME.text, marginBottom: 2 }}>
                      {w.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: THEME.textMid, lineHeight: 1.5 }}>
                      {w.description}
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: 100,
                      fontSize: 8.5,
                      fontWeight: 900,
                      background: severityColor,
                      color: 'white',
                      letterSpacing: '.05em',
                      textTransform: 'uppercase',
                      flexShrink: 0,
                      alignSelf: 'flex-start',
                      marginTop: 2,
                    }}
                  >
                    {w.severity}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Helper: derive ProductWarning[] from existing ClientProps.
 * Use this in product-page-client.tsx so you don't have to
 * rebuild the warning payload manually.
 */
export function buildProductWarnings({
  safety,
  cfeit,
  ingStats,
  personalVerdict,
  product,
}: {
  safety: { allergen_warnings: string[]; not_recommended_for: string[] }
  cfeit: { risk: string; recommendation: string }
  ingStats: { high: number; highRisk: string[]; highRiskAdditives: string[] }
  personalVerdict: 'avoid' | 'caution' | 'good'
  product: { warnings: string | null; age_restriction: number | null }
}): ProductWarning[] {
  const warnings: ProductWarning[] = []

  // Counterfeit risk
  if (cfeit.risk === 'high') {
    warnings.push({
      severity: 'critical',
      title: 'Possible counterfeit detected',
      description: cfeit.recommendation,
    })
  }

  // Personal profile avoid verdict
  if (personalVerdict === 'avoid') {
    warnings.push({
      severity: 'critical',
      title: 'Avoid — not safe for your profile',
      description:
        safety.not_recommended_for[0] ||
        'This product conflicts with your saved health profile.',
    })
  }

  // High-risk ingredients
  if (ingStats.high > 0) {
    warnings.push({
      severity: 'high',
      title: `${ingStats.high} high-risk ingredient${ingStats.high > 1 ? 's' : ''}`,
      description:
        ingStats.highRisk.length > 0
          ? `Contains: ${ingStats.highRisk.slice(0, 3).join(', ')}`
          : 'Review the ingredients section for details.',
    })
  }

  // Allergen warnings
  if (safety.allergen_warnings.length > 0) {
    warnings.push({
      severity: 'high',
      title: `Contains allergens you avoid`,
      description: safety.allergen_warnings.join(', '),
    })
  }

  // Age restriction
  if (product.age_restriction) {
    warnings.push({
      severity: 'medium',
      title: `Age-restricted product`,
      description: `Not suitable for anyone under ${product.age_restriction}.`,
    })
  }

  // Direct product warnings from OFF
  if (product.warnings && !warnings.some(w => w.description === product.warnings)) {
    warnings.push({
      severity: 'medium',
      title: 'Manufacturer warning',
      description: product.warnings,
    })
  }

  return warnings
}

// ══════════════════════════════════════════════════════════════════════════
// 2. INFO GROUP — section header wrapper
// Used to introduce each logical group (Identity / Nutrition / Origin / etc.)
// ══════════════════════════════════════════════════════════════════════════

export function InfoGroupHeader({
  eyebrow,
  title,
  description,
  color = THEME.accent,
}: {
  eyebrow: string
  title: string
  description?: string
  color?: string
}) {
  return (
    <div style={{ marginBottom: 14, marginTop: 22 }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 100,
          background: `${color}12`,
          border: `1px solid ${color}30`,
          fontSize: 9.5,
          fontWeight: 800,
          letterSpacing: '.1em',
          textTransform: 'uppercase',
          color,
          marginBottom: 7,
        }}
      >
        {eyebrow}
      </div>
      <h3
        style={{
          fontSize: 17,
          fontWeight: 900,
          letterSpacing: '-0.5px',
          color: THEME.text,
          margin: 0,
          lineHeight: 1.25,
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            fontSize: 12.5,
            color: THEME.textMuted,
            margin: '4px 0 0',
            lineHeight: 1.55,
            maxWidth: 540,
          }}
        >
          {description}
        </p>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 3. NUTRISCORE BADGE — big A–E letter
// ══════════════════════════════════════════════════════════════════════════

const NUTRISCORE_COLORS: Record<string, { bg: string; label: string }> = {
  a: { bg: '#1A6B3C', label: 'Excellent nutritional quality' },
  b: { bg: '#5BA04B', label: 'Good nutritional quality' },
  c: { bg: '#F0B400', label: 'Fair nutritional quality' },
  d: { bg: '#E87A1F', label: 'Poor nutritional quality' },
  e: { bg: '#C43B3B', label: 'Unhealthy — limit consumption' },
}

export function NutritionScoreBadge({ grade, size = 'lg' }: { grade: string | null; size?: 'sm' | 'md' | 'lg' }) {
  if (!grade) return null
  const g = grade.toLowerCase()
  const meta = NUTRISCORE_COLORS[g]
  if (!meta) return null

  const dims = size === 'sm' ? { w: 32, font: 15, pad: 0 } : size === 'md' ? { w: 44, font: 20, pad: 2 } : { w: 56, font: 26, pad: 4 }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: dims.w,
          height: dims.w,
          borderRadius: 14,
          background: meta.bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: dims.font,
          fontWeight: 900,
          letterSpacing: '-0.5px',
          boxShadow: `0 8px 18px -4px ${meta.bg}55, inset 0 1px 0 rgba(255,255,255,.3)`,
          flexShrink: 0,
          paddingTop: dims.pad,
        }}
      >
        {g.toUpperCase()}
      </div>
      {size !== 'sm' && (
        <div>
          <div
            style={{
              fontSize: 9.5,
              fontWeight: 800,
              color: THEME.textMuted,
              letterSpacing: '.08em',
              textTransform: 'uppercase',
              marginBottom: 2,
            }}
          >
            Nutri-Score
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: meta.bg }}>{meta.label}</div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 4. NOVA EXPLAINER CARD
// Shows NOVA group (1–4) with a plain-English explanation of *why* the
// product received that classification, derived from ingredients/additives.
// ══════════════════════════════════════════════════════════════════════════

const NOVA_META: Record<number, { label: string; description: string; color: string; bg: string; icon: React.ReactNode }> = {
  1: {
    label: 'Unprocessed',
    description: 'Natural whole foods eaten as they come from the plant or animal.',
    color: '#1A6B3C',
    bg: '#F0FDF4',
    icon: <Leaf size={20} />,
  },
  2: {
    label: 'Processed culinary ingredients',
    description: 'Simple substances extracted from foods (oil, butter, salt, sugar) used in cooking.',
    color: '#5BA04B',
    bg: '#F0FDF4',
    icon: <Leaf size={20} />,
  },
  3: {
    label: 'Processed foods',
    description: 'Made by adding salt, oil, sugar, or other substances to whole foods. Still mostly recognisable.',
    color: '#C17B2F',
    bg: '#FFFBEB',
    icon: <Package size={20} />,
  },
  4: {
    label: 'Ultra-processed',
    description: 'Industrial formulations with many additives, preservatives, and artificial ingredients.',
    color: '#C43B3B',
    bg: '#FEF2F2',
    icon: <FlaskConical size={20} />,
  },
}

export function NovaExplainerCard({
  novaGroup,
  additiveCount,
  highRiskAdditives,
  hasArtificialSweeteners,
  hasArtificialColors,
  hasPreservatives,
}: {
  novaGroup: number | null
  additiveCount: number
  highRiskAdditives: string[]
  hasArtificialSweeteners?: boolean
  hasArtificialColors?: boolean
  hasPreservatives?: boolean
}) {
  if (novaGroup == null) return null

  const meta = NOVA_META[novaGroup]
  if (!meta) return null

  // Build derived reasoning bullets
  const reasons: string[] = []
  if (novaGroup === 4) {
    if (additiveCount > 0) reasons.push(`Contains ${additiveCount} industrial additive${additiveCount > 1 ? 's' : ''}`)
    if (highRiskAdditives.length > 0) reasons.push(`Includes high-risk additives: ${highRiskAdditives.slice(0, 3).join(', ')}`)
    if (hasArtificialSweeteners) reasons.push('Contains artificial sweeteners')
    if (hasArtificialColors) reasons.push('Contains artificial colours')
    if (hasPreservatives) reasons.push('Contains industrial preservatives')
    if (reasons.length === 0) reasons.push('Classified as ultra-processed by Open Food Facts')
  } else if (novaGroup === 3) {
    reasons.push('Contains added salt, sugar, oil or other culinary ingredients')
    if (additiveCount > 0) reasons.push(`Contains ${additiveCount} additive${additiveCount > 1 ? 's' : ''}`)
  } else if (novaGroup === 2) {
    reasons.push('Simple culinary ingredient extracted from whole foods')
  } else {
    reasons.push('Whole food in its natural state')
    reasons.push('No industrial processing')
  }

  return (
    <div style={cardStyle}>
      <SectionEyebrow icon={<FlaskConical size={11} />} label="Food Processing (NOVA)" />

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
        {/* NOVA group badge */}
        <div
          style={{
            width: 66,
            height: 66,
            borderRadius: 18,
            background: meta.color,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            flexShrink: 0,
            boxShadow: `0 10px 22px -6px ${meta.color}50, inset 0 1px 0 rgba(255,255,255,.3)`,
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 800, opacity: 0.8, letterSpacing: '.1em' }}>NOVA</div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, letterSpacing: '-1px' }}>{novaGroup}</div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: THEME.text, letterSpacing: '-0.3px', marginBottom: 4 }}>
            {meta.label}
          </div>
          <div style={{ fontSize: 12.5, color: THEME.textMuted, lineHeight: 1.6 }}>
            {meta.description}
          </div>
        </div>
      </div>

      {/* Why this classification — derived reasoning */}
      <div
        style={{
          padding: '12px 14px',
          borderRadius: 12,
          background: meta.bg,
          border: `1px solid ${meta.color}25`,
        }}
      >
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 800,
            color: meta.color,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <Info size={10} /> Why NOVA {novaGroup}?
        </div>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {reasons.map((r, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 7,
                fontSize: 12,
                color: THEME.textMid,
                lineHeight: 1.5,
              }}
            >
              <span style={{ color: meta.color, flexShrink: 0, fontWeight: 900 }}>→</span>
              {r}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 5. SUSTAINABILITY CARD
// Ecoscore, CO₂ estimate, transport distance, environmental detail.
// ══════════════════════════════════════════════════════════════════════════

const ECOSCORE_COLORS: Record<string, { bg: string; label: string }> = {
  a: { bg: '#1A6B3C', label: 'Very low environmental impact' },
  b: { bg: '#5BA04B', label: 'Low environmental impact' },
  c: { bg: '#F0B400', label: 'Moderate environmental impact' },
  d: { bg: '#E87A1F', label: 'High environmental impact' },
  e: { bg: '#C43B3B', label: 'Very high environmental impact' },
}

export function SustainabilityCard({
  ecoscoreGrade,
  estimatedCo2,
  transportDistanceKm,
  impactScore,
  methodology,
}: {
  ecoscoreGrade: string | null
  estimatedCo2?: number | null
  transportDistanceKm?: number | null
  impactScore?: number | null
  methodology?: string | null
}) {
  // If we have literally nothing, don't render
  if (!ecoscoreGrade && estimatedCo2 == null && transportDistanceKm == null && impactScore == null) {
    return null
  }

  const g = ecoscoreGrade?.toLowerCase()
  const eco = g ? ECOSCORE_COLORS[g] : null

  return (
    <div style={cardStyle}>
      <SectionEyebrow icon={<Leaf size={11} />} label="Sustainability" color="#1A6B3C" />
      <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: THEME.text }}>
        Environmental impact
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        {/* Ecoscore */}
        {eco && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 14,
              background: THEME.surface,
              border: `1px solid ${THEME.borderSoft}`,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: eco.bg,
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                fontWeight: 900,
                flexShrink: 0,
                boxShadow: `0 6px 14px -4px ${eco.bg}55`,
              }}
            >
              {g!.toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: THEME.textMuted,
                  letterSpacing: '.06em',
                  textTransform: 'uppercase',
                  marginBottom: 2,
                }}
              >
                Eco-Score
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: eco.bg, lineHeight: 1.35 }}>
                {eco.label}
              </div>
            </div>
          </div>
        )}

        {/* CO2 estimate */}
        {estimatedCo2 != null && (
          <StatTile
            icon={<Zap size={16} color="#C17B2F" />}
            label="CO₂ per 100g"
            value={`${estimatedCo2.toFixed(2)} kg`}
            color="#C17B2F"
          />
        )}

        {/* Transport distance */}
        {transportDistanceKm != null && (
          <StatTile
            icon={<Truck size={16} color="#2B5BE0" />}
            label="Transport distance"
            value={`${Math.round(transportDistanceKm).toLocaleString()} km`}
            color="#2B5BE0"
          />
        )}

        {/* Impact score */}
        {impactScore != null && (
          <StatTile
            icon={<Leaf size={16} color="#1A6B3C" />}
            label="Impact score"
            value={`${impactScore}/100`}
            color="#1A6B3C"
          />
        )}
      </div>

      {methodology && (
        <div
          style={{
            marginTop: 12,
            padding: '8px 12px',
            borderRadius: 10,
            background: 'rgba(0,0,0,.025)',
            border: `1px solid ${THEME.borderSoft}`,
            fontSize: 10.5,
            color: THEME.textMuted,
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: THEME.textMid }}>Methodology:</strong> {methodology}
        </div>
      )}
    </div>
  )
}

function StatTile({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: string
}) {
  return (
    <div
      style={{
        padding: '14px 16px',
        borderRadius: 14,
        background: THEME.surface,
        border: `1px solid ${THEME.borderSoft}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            background: `${color}12`,
            border: `1px solid ${color}25`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 800,
            color: THEME.textMuted,
            letterSpacing: '.06em',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      </div>
      <div
        style={{
          fontSize: 18,
          fontWeight: 900,
          color: THEME.text,
          letterSpacing: '-0.5px',
        }}
      >
        {value}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 6. ORIGIN DETAILS CARD
// Groups origin, manufacturing, processing, countries of sale,
// and source link into ONE clear card (instead of scattered).
// ══════════════════════════════════════════════════════════════════════════

export function OriginDetailsCard({
  originCountry,
  manufacturingCountry,
  transformationCountry,
  countriesSold,
  externalSource,
  externalUrl,
}: {
  originCountry: string | null
  manufacturingCountry: string | null
  transformationCountry?: string | null
  countriesSold?: string[] | null
  externalSource: string | null
  externalUrl: string | null
}) {
  const hasAny =
    originCountry ||
    manufacturingCountry ||
    transformationCountry ||
    (countriesSold && countriesSold.length > 0) ||
    externalUrl

  if (!hasAny) return null

  const rows: Array<{ icon: React.ReactNode; label: string; value: string; color: string }> = []

  if (originCountry) {
    rows.push({
      icon: <MapPin size={14} color="#C17B2F" />,
      label: 'Origin country',
      value: originCountry,
      color: '#C17B2F',
    })
  }
  if (manufacturingCountry) {
    rows.push({
      icon: <Factory size={14} color="#2B5BE0" />,
      label: 'Manufactured in',
      value: manufacturingCountry,
      color: '#2B5BE0',
    })
  }
  if (transformationCountry) {
    rows.push({
      icon: <Zap size={14} color="#7C3AED" />,
      label: 'Processed in',
      value: transformationCountry,
      color: '#7C3AED',
    })
  }

  return (
    <div style={cardStyle}>
      <SectionEyebrow icon={<Globe size={11} />} label="Origin & Source" />
      <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: THEME.text }}>
        Where this product comes from
      </div>

      {/* Location rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((row, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 14px',
              borderRadius: 12,
              background: THEME.surface,
              border: `1px solid ${THEME.borderSoft}`,
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: `${row.color}12`,
                border: `1px solid ${row.color}25`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {row.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 800,
                  color: THEME.textMuted,
                  letterSpacing: '.06em',
                  textTransform: 'uppercase',
                  marginBottom: 2,
                }}
              >
                {row.label}
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: THEME.text, letterSpacing: '-0.2px' }}>
                {row.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Countries of sale */}
      {countriesSold && countriesSold.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div
            style={{
              fontSize: 9.5,
              fontWeight: 800,
              color: THEME.textMuted,
              letterSpacing: '.06em',
              textTransform: 'uppercase',
              marginBottom: 7,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Store size={10} /> Sold in {countriesSold.length} countries
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {countriesSold.slice(0, 12).map((c, i) => (
              <span
                key={i}
                style={{
                  padding: '4px 10px',
                  borderRadius: 100,
                  background: THEME.surface,
                  border: `1px solid ${THEME.borderSoft}`,
                  fontSize: 11,
                  fontWeight: 600,
                  color: THEME.textMid,
                }}
              >
                {c}
              </span>
            ))}
            {countriesSold.length > 12 && (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: 100,
                  fontSize: 11,
                  fontWeight: 600,
                  color: THEME.textFaint,
                }}
              >
                +{countriesSold.length - 12} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* External source link */}
      {externalUrl && (
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
            padding: '11px 14px',
            borderRadius: 12,
            background: THEME.infoBg,
            border: `1px solid ${THEME.infoBorder}`,
            textDecoration: 'none',
            color: THEME.info,
            transition: 'all .2s',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'white',
                border: `1px solid ${THEME.infoBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ExternalLink size={13} color={THEME.info} />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: THEME.info }}>
                View on {externalSource || 'source'}
              </div>
              <div style={{ fontSize: 10.5, color: '#6B7CB0' }}>Open the original product page</div>
            </div>
          </div>
          <ExternalLink size={13} />
        </a>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// 7. IDENTITY CARD — groups barcode, category, brand, weight/volume
// ══════════════════════════════════════════════════════════════════════════

export function IdentityCard({
  barcode,
  category,
  brand,
  weight,
  weightUnit,
  volume,
  volumeUnit,
  description,
}: {
  barcode: string
  category: string | null
  brand: string | null
  weight: number | null
  weightUnit: string | null
  volume: number | null
  volumeUnit: string | null
  description: string | null
}) {
  const rows: Array<{ label: string; value: string }> = []
  if (brand) rows.push({ label: 'Brand', value: brand })
  if (category) rows.push({ label: 'Category', value: category })
  if (weight) rows.push({ label: 'Weight', value: `${weight} ${weightUnit || 'g'}` })
  if (volume) rows.push({ label: 'Volume', value: `${volume} ${volumeUnit || 'ml'}` })
  rows.push({ label: 'Barcode', value: barcode })

  return (
    <div style={cardStyle}>
      <SectionEyebrow icon={<Package size={11} />} label="Product Identity" />
      <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: THEME.text }}>
        Product details
      </div>

      {description && (
        <p
          style={{
            fontSize: 13,
            color: THEME.textMid,
            lineHeight: 1.65,
            marginBottom: 14,
            padding: '10px 12px',
            background: THEME.surface,
            borderRadius: 10,
            border: `1px solid ${THEME.borderSoft}`,
          }}
        >
          {description}
        </p>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 8,
        }}
      >
        {rows.map((row, i) => (
          <div
            key={i}
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: THEME.surface,
              border: `1px solid ${THEME.borderSoft}`,
            }}
          >
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 800,
                color: THEME.textMuted,
                letterSpacing: '.06em',
                textTransform: 'uppercase',
                marginBottom: 3,
              }}
            >
              {row.label}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: THEME.text,
                fontFamily: row.label === 'Barcode' ? 'ui-monospace, monospace' : 'inherit',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {row.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}