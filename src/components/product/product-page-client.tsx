'use client'
// FILE: src/components/product/product-page-client.tsx
// v7 — Premium Decision Dashboard Redesign
// Hero → 4-Tab Nav (For You / Nutrition / Origin & Trust / Alternatives)
// Animated, personalized, startup-grade product intelligence experience.

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, Package, MapPin, AlertTriangle, AlertCircle,
  CheckCircle, Shield, ShieldCheck, ShieldAlert, ShieldX,
  TrendingUp, Heart, User, Globe, ChevronDown, ChevronUp,
  FlaskConical, Scan, Search, ArrowRight, Award, Sparkles,
  Leaf, Zap, Info, Factory, ExternalLink, Store, Truck, X,
} from 'lucide-react'
import { AddToFavouritesButton } from './add-to-favourites'
import { AIInsightsPanel } from './ai-insights-panel'
import { SupplyChainMap } from './supply-chain-map'
import {
  ProductWarningBanner,
  buildProductWarnings,
  InfoGroupHeader,
  NutritionScoreBadge,
  NovaExplainerCard,
  SustainabilityCard,
  OriginDetailsCard,
  IdentityCard,
} from './product-sections'
import { AlternativesSection } from './alternatives-section'
import { ReportCounterfeitForm } from './report-counterfeit-form'

// ── Types ──────────────────────────────────────────────────────────────────

type Tab = 'for-you' | 'nutrition' | 'origin' | 'recommendations'
type Verdict = 'avoid' | 'caution' | 'good'
type ReasonType = 'danger' | 'warning' | 'good'
type SourceType = 'verified' | 'rule' | 'estimated'
type Portion = '100g' | 'serving' | 'full'

interface TopReason { text: string; type: ReasonType; source: SourceType }

interface ClientProps {
  productId: string
  product: {
    name: string; brand: string | null; category: string | null; barcode: string
    image_url: string | null; origin_country: string | null; manufacturing_country: string | null
    description: string | null; allergens: string[]; certifications: string[]
    is_organic: boolean; is_vegan: boolean; is_halal: boolean; is_kosher: boolean; is_gluten_free: boolean
    weight: number | null; weight_unit: string | null; volume: number | null; volume_unit: string | null
    price_range: string | null; shelf_life_days: number | null
    storage_instructions: string | null; usage_instructions: string | null
    warnings: string | null; age_restriction: number | null
    external_source: string | null; external_url: string | null
    nutriscore_grade?: string | null
    nutriscore_score?: number | null
    ecoscore_grade?: string | null
    ecoscore_score?: number | null
    nova_group?: number | null
    countries_sold?: string[] | null
    transformation_country?: string | null
    estimated_co2?: number | null
    transport_distance_km?: number | null
    environmental_impact_score?: number | null
    environmental_methodology?: string | null
  }
  health: {
    score: number; grade: string; gradeBg: string; gradeLabel: string
    metrics: any[]; processedLevel: string; processLabel: string; processColor: string
    hasData: boolean; profileAdjusted: boolean; profileWarnings: string[]
  }
  trust: { total: number; components: any; reasons: string[] }
  cfeit: { risk: string; confidence: number; indicators: string[]; recommendation: string }
  safety: { suitable_for: string[]; not_recommended_for: string[]; allergen_warnings: string[]; special_considerations: string[] }
  analysis: { positives: string[]; negatives: string[]; neutral: string[] }
  suit: { id: string; label: string; icon: string; status: string; reason: string; relevantToUser: boolean }[]
  ingAnalysis: { name: string; risk: string; role: string; healthImpact: string; isAdditive: boolean; eNumber?: string }[]
  ingStats: { total: number; high: number; moderate: number; low: number; additives: number; sugars: number; highRisk: string[]; highRiskAdditives: string[] }
  nutrition: Record<string, number | null | undefined>
  totalAdditives: number
  allHighRisk: string[]
  alternatives: any[]
  supplyChain: any[]
  aiPayload: any
  isFav: boolean
  isLoggedIn: boolean
  profileCompleted: boolean
  userHealthProfile: any
  userCountryDisplay: string | null
  countryData: any
  personalVerdict: Verdict
  confidenceLevel: number
  topReasons: TopReason[]
  cname: string | null
  mcname: string | null
}

// ── Constants ──────────────────────────────────────────────────────────────

const C = {
  safe: '#15803d', caution: '#b45309', danger: '#b91c1c',
  neutral: '#6b7280', accent: '#92400e', blue: '#1d4ed8',
}

const verdictConfig = {
  avoid:   { label: 'Avoid This Product', shortLabel: 'Avoid', color: '#b91c1c', bg: '#fef2f2', border: '#fecaca', icon: <ShieldX size={18}/>, gradient: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)' },
  caution: { label: 'Use With Caution',   shortLabel: 'Caution', color: '#b45309', bg: '#fffbeb', border: '#fde68a', icon: <ShieldAlert size={18}/>, gradient: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)' },
  good:    { label: 'Good Fit For You',   shortLabel: 'Good Fit', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', icon: <ShieldCheck size={18}/>, gradient: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' },
}

const DEFAULT_NUTRITION_THRESHOLDS: Record<string, {
  low: number; medium: number; unit: string
  levelLabel: (v: number) => string; color: (v: number) => string
}> = {
  energy_kcal: { low: 150, medium: 350, unit: 'kcal', levelLabel: v => v < 150 ? 'Low cal' : v < 350 ? 'Medium' : 'High cal', color: v => v < 150 ? C.safe : v < 350 ? C.caution : C.danger },
  fat: { low: 3, medium: 17.5, unit: 'g', levelLabel: v => v < 3 ? 'Low fat' : v < 17.5 ? 'Medium' : 'High fat', color: v => v < 3 ? C.safe : v < 17.5 ? C.caution : C.danger },
  saturated_fat: { low: 1.5, medium: 5, unit: 'g', levelLabel: v => v < 1.5 ? 'Low' : v < 5 ? 'Medium' : 'High', color: v => v < 1.5 ? C.safe : v < 5 ? C.caution : C.danger },
  carbohydrates: { low: 10, medium: 40, unit: 'g', levelLabel: v => v < 10 ? 'Low carb' : v < 40 ? 'Medium' : 'High carb', color: v => v < 10 ? C.safe : v < 40 ? C.caution : C.danger },
  sugars: { low: 5, medium: 12.5, unit: 'g', levelLabel: v => v < 5 ? 'Low sugar' : v < 12.5 ? 'Medium' : 'High sugar', color: v => v < 5 ? C.safe : v < 12.5 ? C.caution : C.danger },
  fiber: { low: 3, medium: 6, unit: 'g', levelLabel: v => v >= 6 ? 'High fibre' : v >= 3 ? 'Good' : 'Low fibre', color: v => v >= 6 ? C.safe : v >= 3 ? C.caution : '#9a8f82' },
  proteins: { low: 5, medium: 12, unit: 'g', levelLabel: v => v >= 12 ? 'High protein' : v >= 5 ? 'Good' : 'Low protein', color: v => v >= 12 ? C.safe : v >= 5 ? C.caution : '#9a8f82' },
  salt: { low: 0.3, medium: 1.5, unit: 'g', levelLabel: v => v < 0.3 ? 'Low salt' : v < 1.5 ? 'Medium' : 'High salt', color: v => v < 0.3 ? C.safe : v < 1.5 ? C.caution : C.danger },
  sodium: { low: 0.12, medium: 0.6, unit: 'mg', levelLabel: v => v < 0.12 ? 'Low sodium' : v < 0.6 ? 'Medium' : 'High sodium', color: v => v < 0.12 ? C.safe : v < 0.6 ? C.caution : C.danger },
}

const ADDITIVE_NAMES: Record<string, { name: string; category: string }> = {
  'E100': { name: 'Curcumin', category: 'Colour' }, 'E101': { name: 'Riboflavin', category: 'Colour' },
  'E102': { name: 'Tartrazine', category: 'Colour' }, 'E104': { name: 'Quinoline Yellow', category: 'Colour' },
  'E110': { name: 'Sunset Yellow', category: 'Colour' }, 'E120': { name: 'Carmine', category: 'Colour' },
  'E122': { name: 'Carmoisine', category: 'Colour' }, 'E123': { name: 'Amaranth', category: 'Colour' },
  'E124': { name: 'Ponceau 4R', category: 'Colour' }, 'E127': { name: 'Erythrosine', category: 'Colour' },
  'E129': { name: 'Allura Red', category: 'Colour' }, 'E131': { name: 'Patent Blue V', category: 'Colour' },
  'E132': { name: 'Indigo Carmine', category: 'Colour' }, 'E133': { name: 'Brilliant Blue', category: 'Colour' },
  'E150A': { name: 'Plain Caramel', category: 'Colour' }, 'E150D': { name: 'Sulphite Caramel', category: 'Colour' },
  'E160A': { name: 'Beta-Carotene', category: 'Colour' }, 'E200': { name: 'Sorbic Acid', category: 'Preservative' },
  'E202': { name: 'Potassium Sorbate', category: 'Preservative' }, 'E210': { name: 'Benzoic Acid', category: 'Preservative' },
  'E211': { name: 'Sodium Benzoate', category: 'Preservative' }, 'E212': { name: 'Potassium Benzoate', category: 'Preservative' },
  'E220': { name: 'Sulphur Dioxide', category: 'Preservative' }, 'E249': { name: 'Potassium Nitrite', category: 'Preservative' },
  'E250': { name: 'Sodium Nitrite', category: 'Preservative' }, 'E251': { name: 'Sodium Nitrate', category: 'Preservative' },
  'E300': { name: 'Ascorbic Acid', category: 'Antioxidant' }, 'E306': { name: 'Tocopherols', category: 'Antioxidant' },
  'E320': { name: 'BHA', category: 'Antioxidant' }, 'E321': { name: 'BHT', category: 'Antioxidant' },
  'E407': { name: 'Carrageenan', category: 'Stabiliser' }, 'E412': { name: 'Guar Gum', category: 'Thickener' },
  'E415': { name: 'Xanthan Gum', category: 'Thickener' }, 'E420': { name: 'Sorbitol', category: 'Sweetener' },
  'E471': { name: 'Mono- & Diglycerides', category: 'Emulsifier' }, 'E476': { name: 'Polyglycerol Polyricinoleate', category: 'Emulsifier' },
  'E500': { name: 'Sodium Carbonates', category: 'Raising Agent' }, 'E621': { name: 'Monosodium Glutamate', category: 'Flavour Enhancer' },
  'E950': { name: 'Acesulfame K', category: 'Sweetener' }, 'E951': { name: 'Aspartame', category: 'Sweetener' },
  'E954': { name: 'Saccharin', category: 'Sweetener' }, 'E955': { name: 'Sucralose', category: 'Sweetener' },
  'E960': { name: 'Steviol Glycosides', category: 'Sweetener' },
}

const HIGH_RISK_CODES = new Set(['E102','E110','E123','E124','E127','E129','E211','E249','E250','E320','E321','E951','E952','E954'])
const MED_RISK_CODES  = new Set(['E104','E120','E122','E150D','E210','E212','E220','E407','E621','E627','E631','E950','E953','E955'])

function getAdditiveRisk(code: string): 'high' | 'medium' | 'low' {
  if (HIGH_RISK_CODES.has(code)) return 'high'
  if (MED_RISK_CODES.has(code)) return 'medium'
  return 'low'
}

function riskColor(r: string) { return r === 'low' ? C.safe : r === 'moderate' || r === 'medium' ? C.caution : r === 'high' ? C.danger : C.neutral }
function riskBg(r: string)    { return r === 'low' ? '#f0fdf4' : r === 'moderate' || r === 'medium' ? '#fffbeb' : r === 'high' ? '#fef2f2' : '#f9fafb' }
function riskBorder(r: string){ return r === 'low' ? '#bbf7d0' : r === 'moderate' || r === 'medium' ? '#fde68a' : r === 'high' ? '#fecaca' : '#e5e7eb' }
function suitColor(s: string) { return s === 'safe' ? C.safe : s === 'caution' ? C.caution : s === 'avoid' ? C.danger : C.neutral }
function suitBg(s: string)    { return s === 'safe' ? '#f0fdf4' : s === 'caution' ? '#fffbeb' : s === 'avoid' ? '#fef2f2' : '#f9fafb' }
function suitBorder(s: string){ return s === 'safe' ? '#bbf7d0' : s === 'caution' ? '#fde68a' : s === 'avoid' ? '#fecaca' : '#e5e7eb' }

function fmt(n: number | null | undefined, decimals = 2): string {
  if (n === undefined || n === null) return '—'
  return parseFloat(n.toFixed(decimals)).toString()
}

function SourceBadge({ source }: { source: SourceType }) {
  const cfg = {
    verified:  { l: 'Verified',   c: C.safe,    bg: '#f0fdf4' },
    rule:      { l: 'Rule-based', c: C.blue,    bg: '#eff6ff' },
    estimated: { l: 'Estimated',  c: C.neutral, bg: '#f9fafb' },
  }[source]
  return <span style={{ padding: '1px 7px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: cfg.bg, color: cfg.c, letterSpacing: '.03em', flexShrink: 0 }}>{cfg.l}</span>
}

// ── Animation hook for scroll reveal ────────────────────────────────────

function useReveal() {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { threshold: 0.08 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return { ref, visible }
}

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useReveal()
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(18px)',
        transition: `opacity .55s cubic-bezier(.22,1,.36,1) ${delay}ms, transform .55s cubic-bezier(.22,1,.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

// ── Animated counter ────────────────────────────────────────────────────

function AnimatedNumber({ value, duration = 800 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let start = 0
    const startTime = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * value))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [value, duration])
  return <span ref={ref}>{display}</span>
}

// ══════════════════════════════════════════════════════════════════════════
// NUTRITION SECTION
// ══════════════════════════════════════════════════════════════════════════

function NutritionSection({ nutrition, health, product }: {
  nutrition: Record<string, number | null | undefined>
  health: any
  product: any
}) {
  const [portion, setPortion] = useState<Portion>('100g')

  const isLiquid = !!(product.volume && product.volume_unit?.toLowerCase().includes('ml'))
  const unitLabel = isLiquid ? 'ml' : 'g'
  const baseQty = 100
  const totalQty = isLiquid ? (product.volume ?? null) : (product.weight ?? null)
  const servingQty = isLiquid ? 250 : 30

  const multiplier: number =
    portion === '100g' ? 1
    : portion === 'serving' ? servingQty / baseQty
    : totalQty ? totalQty / baseQty : 1

  const portionLabel =
    portion === '100g' ? `Per 100${unitLabel}`
    : portion === 'serving' ? `Per serving (~${servingQty}${unitLabel})`
    : totalQty ? `Per full product (${totalQty}${unitLabel})` : `Per full product`

  const nutrRows = [
    { key: 'energy_kcal',   label: 'Calories',      unit: 'kcal' },
    { key: 'fat',           label: 'Fat',           unit: 'g' },
    { key: 'saturated_fat', label: 'Saturated Fat', unit: 'g' },
    { key: 'carbohydrates', label: 'Carbs',         unit: 'g' },
    { key: 'sugars',        label: 'Sugars',        unit: 'g' },
    { key: 'fiber',         label: 'Fibre',         unit: 'g' },
    { key: 'proteins',      label: 'Protein',       unit: 'g' },
    { key: 'salt',          label: 'Salt',          unit: 'g' },
    { key: 'sodium',        label: 'Sodium',        unit: 'mg' },
  ]

  const hasAnyValue = nutrRows.some(r => {
    const v = nutrition[r.key]
    return typeof v === 'number' && !isNaN(v)
  })
  if (!hasAnyValue) return null

  return (
    <Reveal>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={11}/> Nutrition Facts
            </div>
            <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: '-0.3px' }}>{portionLabel}</div>
          </div>

          <div style={{ display: 'flex', gap: 3, padding: 3, borderRadius: 12, background: '#f5f2ed', border: '1px solid #e8e3db' }}>
            {(['100g', 'serving', 'full'] as Portion[]).map(p => {
              const disabled = p === 'full' && !totalQty
              const labelText = p === '100g' ? `100${unitLabel}` : p === 'serving' ? 'Serving' : 'Full'
              return (
                <button
                  key={p}
                  disabled={disabled}
                  onClick={() => setPortion(p)}
                  style={{
                    padding: '7px 14px', borderRadius: 9, border: 'none', fontFamily: 'inherit',
                    fontSize: 11, fontWeight: portion === p ? 800 : 600,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    background: portion === p ? '#1a1a1a' : 'transparent',
                    color: portion === p ? '#fff' : disabled ? '#d4cfc8' : '#9a8f82',
                    transition: 'all .25s cubic-bezier(.22,1,.36,1)', opacity: disabled ? 0.5 : 1,
                  }}
                >
                  {labelText}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {nutrRows.map((row, idx) => {
            const rawVal = nutrition[row.key]
            const hasValue = typeof rawVal === 'number' && !isNaN(rawVal)
            const displayVal = hasValue ? rawVal! * (row.key === 'sodium' ? multiplier * 1000 : multiplier) : null
            const pipelineMetric = health.metrics.find((m: any) => m.label === row.label)
            const defaultThreshold = DEFAULT_NUTRITION_THRESHOLDS[row.key]
            let color = '#9a8f82', levelLabel = '', pct = 0
            if (hasValue && rawVal !== null && rawVal !== undefined) {
              if (pipelineMetric?.color) {
                color = pipelineMetric.color; levelLabel = pipelineMetric.levelLabel ?? ''
                pct = Math.min(100, (rawVal / (pipelineMetric.label === 'Calories' ? 500 : 30)) * 100)
              } else if (defaultThreshold) {
                color = defaultThreshold.color(rawVal); levelLabel = defaultThreshold.levelLabel(rawVal)
                pct = Math.min(100, (rawVal / (defaultThreshold.medium * 1.8)) * 100)
              }
            }
            return (
              <div
                key={row.key}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '11px 14px', borderRadius: 12,
                  background: hasValue ? '#faf8f5' : 'rgba(250,248,245,.5)',
                  border: '1px solid #ede8e0', opacity: hasValue ? 1 : 0.55,
                  animationDelay: `${idx * 40}ms`,
                }}
              >
                <div style={{ width: 92, flexShrink: 0 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.04em' }}>{row.label}</div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: hasValue ? color : '#C8C4BE', letterSpacing: '-0.3px' }}>
                    {hasValue ? <>{fmt(displayVal)}<span style={{ fontSize: 11, fontWeight: 600, color: '#9a8f82', marginLeft: 2 }}>{row.unit}</span></> : <span style={{ fontSize: 13, fontWeight: 700, color: '#C8C4BE' }}>—</span>}
                  </div>
                </div>
                {hasValue && (pipelineMetric || defaultThreshold) ? (
                  <>
                    <div style={{ flex: 1, height: 6, background: '#ede8e0', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width .6s cubic-bezier(.22,1,.36,1)' }}/>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 800, color, width: 60, textAlign: 'right', flexShrink: 0 }}>{levelLabel}</span>
                  </>
                ) : hasValue ? (
                  <><div style={{ flex: 1, height: 5, background: '#ede8e0', borderRadius: 3 }}/><span style={{ width: 60, flexShrink: 0 }}/></>
                ) : (
                  <><div style={{ flex: 1 }}/><span style={{ fontSize: 10, fontWeight: 700, color: '#C8C4BE', width: 60, textAlign: 'right', flexShrink: 0, fontStyle: 'italic' }}>No data</span></>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </Reveal>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// INGREDIENTS & ADDITIVES — with "Show Why" interaction
// ══════════════════════════════════════════════════════════════════════════

function IngredientsSection({ ingAnalysis, ingStats, allHighRisk }: {
  ingAnalysis: any[]; ingStats: any; allHighRisk: string[]
}) {
  const [open, setOpen] = useState(false)
  const [expandedIng, setExpandedIng] = useState<string | null>(null)
  const additivesDetected = ingAnalysis.filter(a => a.isAdditive && a.eNumber)
  const allECodes = [...new Set([...allHighRisk, ...additivesDetected.map((a: any) => a.eNumber).filter(Boolean)])]

  return (
    <Reveal delay={60}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: open ? 14 : 0 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
              <FlaskConical size={11}/> Ingredients & Additives
            </div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>
              {ingStats.total} ingredients ·{' '}
              {ingStats.high > 0
                ? <span style={{ color: C.danger }}>{ingStats.high} high-risk</span>
                : <span style={{ color: C.safe }}>No high-risk</span>}
              {allECodes.length > 0 && <span style={{ color: '#9a8f82', fontWeight: 600 }}> · {allECodes.length} additive{allECodes.length > 1 ? 's' : ''}</span>}
            </div>
          </div>
          <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 14px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, color: '#9a8f82', transition: 'all .2s' }}>
            {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {open ? 'Collapse' : 'View All'}
          </button>
        </div>

        {/* High-risk always visible — with "Show Why" */}
        {ingAnalysis.filter(a => a.risk === 'high').length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
            {ingAnalysis.filter(a => a.risk === 'high').map((ing: any, i: number) => {
              const isExpanded = expandedIng === `high-${i}`
              return (
                <div key={i}>
                  <div style={{ display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 14, background: '#fef2f2', border: `1.5px solid ${isExpanded ? '#f87171' : '#fecaca'}`, transition: 'all .25s' }}>
                    {ing.eNumber && <div style={{ fontSize: 11, fontWeight: 900, color: C.danger, fontFamily: 'monospace', width: 44, flexShrink: 0, paddingTop: 1 }}>{ing.eNumber}</div>}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 2 }}>{ing.name}</div>
                      <div style={{ fontSize: 11, color: '#6b6059', lineHeight: 1.45 }}>{ing.role || 'Ingredient'}</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                      <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 800, background: '#fecaca', color: C.danger }}>HIGH RISK</span>
                      <button
                        onClick={() => setExpandedIng(isExpanded ? null : `high-${i}`)}
                        style={{ padding: '3px 10px', borderRadius: 100, background: 'rgba(185,28,28,.08)', border: '1px solid rgba(185,28,28,.2)', fontSize: 10, fontWeight: 700, color: C.danger, cursor: 'pointer', fontFamily: 'inherit', transition: 'all .2s' }}
                      >
                        {isExpanded ? 'Hide' : 'Why?'}
                      </button>
                    </div>
                  </div>
                  {/* Expandable explanation panel */}
                  <div style={{
                    maxHeight: isExpanded ? 200 : 0,
                    opacity: isExpanded ? 1 : 0,
                    overflow: 'hidden',
                    transition: 'max-height .35s cubic-bezier(.22,1,.36,1), opacity .3s ease',
                  }}>
                    <div style={{ padding: '12px 16px', margin: '4px 0 0', borderRadius: 12, background: '#fff5f5', border: '1px solid #fecaca' }}>
                      <div style={{ fontSize: 12, color: '#7f1d1d', lineHeight: 1.6, marginBottom: 6 }}>{ing.healthImpact || 'This ingredient has been flagged as potentially harmful based on available research data.'}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: '#f0fdf4', color: C.safe }}>Verified fact</span>
                        {ing.isAdditive && <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: '#eff6ff', color: C.blue }}>Additive</span>}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Additives table with "Show Why" */}
        {allECodes.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 8 }}>Additives Detected</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {allECodes.map((code) => {
                const info = ADDITIVE_NAMES[code]
                const risk = getAdditiveRisk(code)
                const isExpanded = expandedIng === `add-${code}`
                return (
                  <div key={code}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 12, background: riskBg(risk), border: `1px solid ${riskBorder(risk)}`, transition: 'all .2s' }}>
                      <div style={{ fontSize: 11, fontWeight: 900, color: riskColor(risk), fontFamily: 'monospace', width: 44, flexShrink: 0 }}>{code}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1a1a' }}>{info?.name ?? code}</div>
                        {info?.category && <div style={{ fontSize: 10, color: '#9a8f82' }}>{info.category}</div>}
                      </div>
                      <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 800, background: riskColor(risk) + '15', color: riskColor(risk), border: `1px solid ${riskColor(risk)}25`, flexShrink: 0, textTransform: 'uppercase' }}>
                        {risk === 'high' ? 'High' : risk === 'medium' ? 'Medium' : 'Low'} Risk
                      </span>
                      {risk !== 'low' && (
                        <button
                          onClick={() => setExpandedIng(isExpanded ? null : `add-${code}`)}
                          style={{ padding: '3px 9px', borderRadius: 100, background: riskColor(risk) + '10', border: `1px solid ${riskColor(risk)}25`, fontSize: 9, fontWeight: 700, color: riskColor(risk), cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0, transition: 'all .2s' }}
                        >
                          {isExpanded ? 'Hide' : 'Why?'}
                        </button>
                      )}
                    </div>
                    {risk !== 'low' && (
                      <div style={{
                        maxHeight: isExpanded ? 150 : 0, opacity: isExpanded ? 1 : 0, overflow: 'hidden',
                        transition: 'max-height .35s cubic-bezier(.22,1,.36,1), opacity .3s ease',
                      }}>
                        <div style={{ padding: '10px 14px', margin: '3px 0 0', borderRadius: 10, background: riskBg(risk), border: `1px solid ${riskBorder(risk)}` }}>
                          <div style={{ fontSize: 11.5, color: '#4a4540', lineHeight: 1.55 }}>
                            {risk === 'high' ? `${info?.name || code} is flagged as high-risk. Studies suggest potential adverse health effects with regular consumption.` : `${info?.name || code} has moderate concerns. May cause sensitivity in some individuals.`}
                          </div>
                          <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
                            <span style={{ padding: '2px 7px', borderRadius: 100, fontSize: 8, fontWeight: 700, background: '#eff6ff', color: C.blue }}>Rule-based</span>
                            <span style={{ padding: '2px 7px', borderRadius: 100, fontSize: 8, fontWeight: 700, background: '#faf8f5', color: '#9a8f82' }}>{info?.category || 'Additive'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Full ingredient list */}
        {open && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ede8e0' }}>
            {(['moderate', 'low', 'unknown'] as const).map(risk => {
              const group = ingAnalysis.filter(a => a.risk === risk)
              if (!group.length) return null
              return (
                <div key={risk} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: riskColor(risk), letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 6 }}>
                    {risk === 'moderate' ? '⚠ Moderate risk' : risk === 'low' ? '✓ Low risk / Safe' : '— Unknown'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {group.map((ing: any, i: number) => (
                      <span key={i} title={ing.healthImpact} style={{ padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 600, background: riskBg(ing.risk), color: riskColor(ing.risk), border: `1px solid ${riskColor(ing.risk)}25`, cursor: ing.healthImpact ? 'help' : 'default' }}>
                        {ing.eNumber && <span style={{ fontWeight: 900, marginRight: 3 }}>{ing.eNumber}</span>}
                        {ing.name.length > 28 ? ing.name.slice(0, 26) + '…' : ing.name}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Reveal>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// TRUST SCORE CARD — animated ring
// ══════════════════════════════════════════════════════════════════════════

function TrustScoreCard({ trust }: { trust: any }) {
  const [open, setOpen] = useState(false)
  const c = trust.total >= 80 ? C.safe : trust.total >= 60 ? C.caution : C.danger
  const lbl = trust.total >= 85 ? 'Excellent' : trust.total >= 70 ? 'Good' : trust.total >= 50 ? 'Moderate' : 'Low'
  const cc = (s: number) => s >= 80 ? C.safe : s >= 60 ? C.caution : C.danger
  const comps = trust.components as Record<string, { score: number; weight: number; description: string }>

  return (
    <Reveal>
      <div className="card">
        <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <TrendingUp size={11}/> Trust
        </div>
        <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 14, letterSpacing: '-0.3px' }}>Trust Score</div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
            <svg width="88" height="88" viewBox="0 0 88 88" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="44" cy="44" r="36" fill="none" stroke="#ede8e0" strokeWidth="5"/>
              <circle cx="44" cy="44" r="36" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round"
                strokeDasharray="226" strokeDashoffset={226 - (trust.total / 100) * 226}
                style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)' }}/>
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 900, color: c, lineHeight: 1 }}><AnimatedNumber value={trust.total}/></div>
              <div style={{ fontSize: 8, color: '#9a8f82', fontWeight: 700 }}>/ 100</div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: c, marginBottom: 2, letterSpacing: '-0.3px' }}>{lbl}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 100, background: c + '10', border: `1px solid ${c}30`, fontSize: 10, fontWeight: 700, color: c, marginBottom: 10 }}>
              {trust.total >= 80 ? '✓ Trusted' : trust.total >= 60 ? '⚠ Unverified' : '✗ At Risk'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {trust.reasons.slice(0, 3).map((r: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 6, fontSize: 12, color: '#4a4540', lineHeight: 1.5 }}>
                  <span style={{ color: C.accent, flexShrink: 0 }}>→</span>{r}
                </div>
              ))}
            </div>
          </div>
        </div>

        <button onClick={() => setOpen(!open)} style={{ width: '100%', padding: '10px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#9a8f82', cursor: 'pointer', fontFamily: 'inherit', transition: 'all .2s' }}>
          {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {open ? 'Hide' : 'Show'} Full Breakdown
        </button>

        <div style={{
          maxHeight: open ? 600 : 0, opacity: open ? 1 : 0, overflow: 'hidden',
          transition: 'max-height .5s cubic-bezier(.22,1,.36,1), opacity .35s ease',
        }}>
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ede8e0', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(comps).map(([key, comp]: [string, any]) => (
              <div key={key} style={{ padding: '10px 12px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6059', textTransform: 'capitalize' }}>{key}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 9, color: '#9a8f82' }}>Weight: {(comp.weight * 100).toFixed(0)}%</span>
                    <span style={{ fontSize: 12, fontWeight: 900, color: cc(comp.score) }}>{comp.score}/100</span>
                  </div>
                </div>
                <div style={{ height: 5, background: '#ede8e0', borderRadius: 2.5, overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ height: '100%', width: `${comp.score}%`, background: cc(comp.score), borderRadius: 2.5, transition: 'width .5s ease' }}/>
                </div>
                <div style={{ fontSize: 10, color: '#9a8f82' }}>{comp.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// COUNTERFEIT CARD
// ══════════════════════════════════════════════════════════════════════════

function CounterfeitCard({ cfeit }: { cfeit: any }) {
  const col = cfeit.risk === 'low' ? C.safe : cfeit.risk === 'medium' ? C.caution : C.danger
  const bg = cfeit.risk === 'low' ? '#f0fdf4' : cfeit.risk === 'medium' ? '#fffbeb' : '#fef2f2'
  const border = cfeit.risk === 'low' ? '#bbf7d0' : cfeit.risk === 'medium' ? '#fde68a' : '#fecaca'

  return (
    <Reveal delay={80}>
      <div className="card">
        <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Shield size={11}/> Authenticity
        </div>
        <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 14, letterSpacing: '-0.3px' }}>Counterfeit Assessment</div>
        <div style={{ padding: '14px 16px', borderRadius: 14, background: bg, border: `1.5px solid ${border}`, marginBottom: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: col, marginBottom: 4 }}>
            {cfeit.risk === 'low' ? '✓ Low Risk — Likely Authentic' : cfeit.risk === 'medium' ? '⚠ Medium Risk — Unverified' : '✗ High Risk — Possible Counterfeit'}
          </div>
          <div style={{ fontSize: 12, color: '#6b6059', marginBottom: 10, lineHeight: 1.5 }}>{cfeit.recommendation}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, height: 6, background: '#ede8e0', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${cfeit.confidence}%`, background: col, borderRadius: 3, transition: 'width .8s ease' }}/>
            </div>
            <span style={{ fontSize: 11, fontWeight: 800, color: col }}>{cfeit.confidence}% confidence</span>
          </div>
        </div>
        {cfeit.indicators.map((ind: string, i: number) => (
          <div key={i} style={{ display: 'flex', gap: 7, fontSize: 11, color: '#9a8f82', marginBottom: 4 }}>
            <span style={{ color: '#c9c2b8' }}>·</span>{ind}
          </div>
        ))}
      </div>
    </Reveal>
  )
}


// ══════════════════════════════════════════════════════════════════════════
// MAIN CLIENT COMPONENT
// ══════════════════════════════════════════════════════════════════════════

export function ProductPageClient(props: ClientProps) {
  const [tab, setTab] = useState<Tab>('for-you')
  const [heroLoaded, setHeroLoaded] = useState(false)
  const p = props.product
  const v = verdictConfig[props.personalVerdict]
  const trustColor = props.trust.total >= 80 ? C.safe : props.trust.total >= 60 ? C.caution : C.danger

  useEffect(() => {
    const t = setTimeout(() => setHeroLoaded(true), 60)
    return () => clearTimeout(t)
  }, [])

  const warnings = buildProductWarnings({
    safety: props.safety,
    cfeit: props.cfeit,
    ingStats: props.ingStats,
    personalVerdict: props.personalVerdict,
    product: { warnings: p.warnings, age_restriction: p.age_restriction },
  })

  const hasArtificialSweeteners = props.ingAnalysis.some((i: any) => i.role?.toLowerCase().includes('sweetener'))
  const hasArtificialColors     = props.ingAnalysis.some((i: any) => i.role?.toLowerCase().includes('colour') || i.role?.toLowerCase().includes('color'))
  const hasPreservatives        = props.ingAnalysis.some((i: any) => i.role?.toLowerCase().includes('preservative'))

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'for-you',          label: 'For You',          icon: <User size={14}/> },
    { key: 'nutrition',        label: 'Nutrition',        icon: <FlaskConical size={14}/> },
    { key: 'origin',           label: 'Origin & Trust',   icon: <Globe size={14}/> },
    { key: 'recommendations',  label: 'Alternatives',     icon: <Sparkles size={14}/> },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#F7F4EF', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#1a1a1a' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:#F7F4EF}::-webkit-scrollbar-thumb{background:#d6d0c7;border-radius:3px}
        .card{background:#fff;border-radius:22px;border:1px solid #e8e3db;padding:24px;margin-bottom:12px;box-shadow:0 2px 12px rgba(0,0,0,.04);transition:box-shadow .3s ease}
        .card:hover{box-shadow:0 4px 20px rgba(0,0,0,.07)}
        @keyframes heroImageIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
        @keyframes heroTextIn{from{opacity:0;transform:translateY(12px);filter:blur(4px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}
        @keyframes scorePop{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}}
        @keyframes verdictSlide{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
        @keyframes chipFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        @keyframes tabContentIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:-200px 0}100%{background-position:200px 0}}
        .hero-img-anim{animation:heroImageIn .65s cubic-bezier(.22,1,.36,1) .1s both}
        .hero-text-anim{animation:heroTextIn .55s cubic-bezier(.22,1,.36,1) .2s both}
        .hero-verdict-anim{animation:verdictSlide .5s cubic-bezier(.22,1,.36,1) .35s both}
        .hero-score-anim{animation:scorePop .45s cubic-bezier(.22,1,.36,1) both}
        .hero-chip-anim{animation:chipFade .4s cubic-bezier(.22,1,.36,1) both}
        .tab-content-anim{animation:tabContentIn .4s cubic-bezier(.22,1,.36,1) both}
        @media(max-width:740px){
          .hero-flex{flex-direction:column!important}
          .hero-img-wrap{width:100%!important;height:200px!important}
          .grid2{grid-template-columns:1fr!important}
          .tab-bar{overflow-x:auto!important;-webkit-overflow-scrolling:touch}
          .tab-bar::-webkit-scrollbar{display:none}
          .scores-row{flex-wrap:wrap!important}
        }
      `}</style>

      <main style={{ maxWidth: 1060, margin: '0 auto', padding: '16px 20px 80px' }}>
        {/* Back */}
        <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: '#9a8f82', textDecoration: 'none', marginBottom: 16, transition: 'color .2s' }}>
          <ArrowLeft size={14}/> Back
        </Link>

        {/* ══════════════════════════ HERO ══════════════════════════ */}
        <div className="card" style={{
          padding: 0, overflow: 'hidden', marginBottom: 16,
          background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
          border: '1px solid #e8e3db',
          boxShadow: '0 4px 24px rgba(0,0,0,.06)',
        }}>
          {/* Verdict accent bar at top */}
          <div style={{ height: 4, background: v.color, opacity: 0.9 }}/>

          <div style={{ padding: '28px 32px 24px' }}>
            <div className="hero-flex" style={{ display: 'flex', gap: 28 }}>
              {/* Product image */}
              <div
                className={heroLoaded ? 'hero-img-anim hero-img-wrap' : 'hero-img-wrap'}
                style={{ width: 180, height: 180, borderRadius: 20, background: '#f5f2ed', border: '1px solid #e8e3db', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, position: 'relative' }}
              >
                {p.image_url
                  ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 14 }}/>
                  : <Package size={44} color="#c9c2b8"/>
                }
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 200 }}>
                {p.brand && (
                  <div className={heroLoaded ? 'hero-text-anim' : ''} style={{ fontSize: 11, fontWeight: 800, color: C.accent, letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 5 }}>
                    {p.brand}
                  </div>
                )}
                <h1 className={heroLoaded ? 'hero-text-anim' : ''} style={{ fontSize: 'clamp(22px,3.2vw,32px)', fontWeight: 900, letterSpacing: '-0.8px', color: '#1a1a1a', lineHeight: 1.1, marginBottom: 12, animationDelay: '.25s' }}>
                  {p.name}
                </h1>

                {/* DOMINANT VERDICT BADGE */}
                <div className={heroLoaded ? 'hero-verdict-anim' : ''} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 10,
                  padding: '10px 20px', borderRadius: 14,
                  background: v.gradient, border: `1.5px solid ${v.border}`,
                  marginBottom: 16,
                  boxShadow: `0 4px 16px ${v.color}18`,
                }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: v.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: `0 4px 12px ${v.color}40` }}>
                    {v.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: v.color, letterSpacing: '-0.3px' }}>{v.label}</div>
                    <div style={{ fontSize: 11, color: v.color, opacity: 0.7, fontWeight: 600 }}>
                      {props.confidenceLevel}% confidence · {props.health.hasData ? 'Full data' : 'Limited data'}
                    </div>
                  </div>
                </div>

                {/* Score pills row */}
                <div className="scores-row" style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                  {/* Trust ring */}
                  <div className={heroLoaded ? 'hero-score-anim' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db', animationDelay: '.4s' }}>
                    <div style={{ position: 'relative', width: 40, height: 40 }}>
                      <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
                        <circle cx="20" cy="20" r="16" fill="none" stroke="#ede8e0" strokeWidth="3"/>
                        <circle cx="20" cy="20" r="16" fill="none" stroke={trustColor} strokeWidth="3" strokeLinecap="round" strokeDasharray="100.5" strokeDashoffset={100.5 - (props.trust.total / 100) * 100.5}
                          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)' }}/>
                      </svg>
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: trustColor }}>{props.trust.total}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', letterSpacing: '.05em', textTransform: 'uppercase' }}>Trust</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: trustColor }}>{props.trust.total >= 80 ? 'Trusted' : props.trust.total >= 60 ? 'Caution' : 'At Risk'}</div>
                    </div>
                  </div>

                  {/* Health score */}
                  {props.health.hasData && (
                    <div className={heroLoaded ? 'hero-score-anim' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db', animationDelay: '.48s' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: props.health.gradeBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ fontSize: 16, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{props.health.grade}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', letterSpacing: '.05em', textTransform: 'uppercase' }}>Health</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: props.health.gradeBg }}>{props.health.score}/100</div>
                      </div>
                    </div>
                  )}

                  {/* Nutri-Score */}
                  {p.nutriscore_grade && (
                    <div className={heroLoaded ? 'hero-score-anim' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db', animationDelay: '.55s' }}>
                      <NutritionScoreBadge grade={p.nutriscore_grade} size="sm"/>
                      <div>
                        <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', letterSpacing: '.05em', textTransform: 'uppercase' }}>Nutri-Score</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#0D0D0D' }}>Official</div>
                      </div>
                    </div>
                  )}

                  {props.isLoggedIn && (
                    <div style={{ marginLeft: 'auto', alignSelf: 'center', display: 'flex', gap: 8 }}>
                      <ReportCounterfeitForm 
                        productId={props.productId} 
                        productName={p.name} 
                        barcode={p.barcode}
                      />
                      <AddToFavouritesButton productId={props.productId} initialFavourited={props.isFav}/>
                    </div>
                  )}
                </div>

                {/* Meta chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {[
                    p.category && { label: p.category, bg: '#eff6ff', border: '#bfdbfe', color: C.blue },
                    p.is_organic && { label: '🌿 Organic', bg: '#f0fdf4', border: '#bbf7d0', color: C.safe },
                    p.is_vegan && { label: '🌱 Vegan', bg: '#f0fdf4', border: '#bbf7d0', color: C.safe },
                    p.is_halal && { label: '☪️ Halal', bg: '#f0fdf4', border: '#bbf7d0', color: C.safe },
                    p.is_kosher && { label: '✡️ Kosher', bg: '#f0fdf4', border: '#bbf7d0', color: C.safe },
                    p.is_gluten_free && { label: '🌾 Gluten-Free', bg: '#fffbeb', border: '#fde68a', color: C.caution },
                    (p.weight || p.volume) && { label: p.weight ? `${p.weight}${p.weight_unit ?? 'g'}` : `${p.volume}${p.volume_unit ?? 'ml'}`, bg: '#faf8f5', border: '#e8e3db', color: '#6b6059' },
                  ].filter(Boolean).map((chip: any, idx) => (
                    <span key={idx} className={heroLoaded ? 'hero-chip-anim' : ''} style={{ padding: '3px 10px', borderRadius: 100, background: chip.bg, border: `1px solid ${chip.border}`, fontSize: 10, fontWeight: 700, color: chip.color, animationDelay: `${550 + idx * 50}ms` }}>
                      {chip.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ══ TAB NAVIGATION ══ */}
        <div className="tab-bar" style={{
          display: 'flex', gap: 4, marginBottom: 16, background: '#fff',
          padding: 4, borderRadius: 16, border: '1px solid #e8e3db',
          boxShadow: '0 1px 6px rgba(0,0,0,.03)',
          position: 'sticky', top: 0, zIndex: 40,
          backdropFilter: 'blur(16px)',
        }}>
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '11px 14px', borderRadius: 12, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: tab === t.key ? 700 : 600, fontFamily: 'inherit',
                background: tab === t.key ? '#0D0D0D' : 'transparent',
                color: tab === t.key ? '#fff' : '#9a8f82',
                transition: 'all .25s cubic-bezier(.22,1,.36,1)',
                whiteSpace: 'nowrap',
                position: 'relative',
              }}
            >
              {t.icon} {t.label}
              {/* Active indicator dot */}
              {tab === t.key && (
                <span style={{
                  position: 'absolute', bottom: 3, left: '50%', transform: 'translateX(-50%)',
                  width: 4, height: 4, borderRadius: '50%', background: '#fff', opacity: 0.5,
                }}/>
              )}
            </button>
          ))}
        </div>

        {/* ══════════════════════════ FOR YOU TAB ══════════════════════════ */}
        {tab === 'for-you' && (
          <div className="tab-content-anim" key="for-you">
            {/* Profile setup prompt */}
            {props.isLoggedIn && !props.profileCompleted && (
              <Reveal>
                <Link href="/profile/health" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderRadius: 16, background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', border: '1px solid #fde68a', marginBottom: 12, textDecoration: 'none', color: 'inherit', transition: 'all .2s', boxShadow: '0 2px 12px rgba(180,83,9,.08)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: '#fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <User size={16} color={C.caution}/>
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#92400e' }}>Set up your health profile</div>
                      <div style={{ fontSize: 12, color: '#b45309' }}>Get personalised safety verdicts for allergies, diet & conditions</div>
                    </div>
                  </div>
                  <ArrowRight size={14} color="#b45309"/>
                </Link>
              </Reveal>
            )}

            {/* Warning banner */}
            <ProductWarningBanner warnings={warnings} personalVerdict={props.personalVerdict}/>

            {/* ─── VERDICT CARD ─── */}
            <Reveal delay={40}>
              <div className="card" style={{ background: v.gradient, borderColor: v.border, padding: '26px 28px', boxShadow: `0 6px 24px ${v.color}12` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 16, background: v.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: `0 6px 18px ${v.color}40` }}>{v.icon}</div>
                  <div>
                    <div style={{ fontSize: 21, fontWeight: 900, color: v.color, letterSpacing: '-0.5px' }}>{v.label}</div>
                    <div style={{ fontSize: 12, color: v.color, opacity: 0.7, fontWeight: 600 }}>
                      {props.confidenceLevel}% confidence · {props.health.hasData ? 'Based on full nutritional data' : 'Limited data available'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {props.topReasons.slice(0, 4).map((r, i) => (
                    <Reveal key={i} delay={80 + i * 60}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 16px', borderRadius: 14, background: 'rgba(255,255,255,.75)', border: '1px solid rgba(255,255,255,.9)', backdropFilter: 'blur(8px)' }}>
                        <span style={{ flexShrink: 0, marginTop: 1 }}>
                          {r.type === 'danger' ? <AlertCircle size={14} color={C.danger}/> : r.type === 'warning' ? <AlertTriangle size={14} color={C.caution}/> : <CheckCircle size={14} color={C.safe}/>}
                        </span>
                        <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: '#4a4540', lineHeight: 1.5 }}>{r.text}</div>
                        <SourceBadge source={r.source}/>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* ─── AI EXPLANATION ─── */}
            <Reveal delay={120}>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg, #1a1a1a 0%, #333 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 14 }}>🧠</span>
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#1a1a1a' }}>AI Explanation</div>
                    <div style={{ fontSize: 10, color: '#9a8f82' }}>Structured interpretation of the data above</div>
                  </div>
                  <div style={{ marginLeft: 'auto', padding: '3px 10px', borderRadius: 100, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 9, fontWeight: 700, color: C.blue }}>AI-GENERATED</div>
                </div>
                <AIInsightsPanel payload={props.aiPayload}/>
              </div>
            </Reveal>

            {/* ─── SUITABILITY ─── */}
            {props.suit.length > 0 && (
              <Reveal delay={180}>
                <div className="card">
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Heart size={11}/> Suitability
                  </div>

                  {props.suit.filter(s => s.relevantToUser).length > 0 && (
                    <>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#4a4540', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ padding: '2px 8px', borderRadius: 100, background: '#eff6ff', fontSize: 9, fontWeight: 800, color: C.blue }}>YOUR PROFILE</span>
                      </div>
                      <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 8, marginBottom: 14 }}>
                        {props.suit.filter(s => s.relevantToUser).map(s => (
                          <div key={s.id} style={{ padding: '14px 16px', borderRadius: 16, background: suitBg(s.status), border: `1.5px solid ${suitBorder(s.status)}`, transition: 'all .2s' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                              <span style={{ fontSize: 16 }}>{s.icon}</span>
                              <span style={{ fontSize: 9, fontWeight: 800, color: suitColor(s.status), textTransform: 'uppercase' }}>
                                {s.status === 'safe' ? '✓ Safe' : s.status === 'caution' ? '⚠ Caution' : '✗ Avoid'}
                              </span>
                            </div>
                            <div style={{ fontSize: 12, fontWeight: 800, color: '#1a1a1a', marginBottom: 3 }}>{s.label}</div>
                            <div style={{ fontSize: 11, color: '#6b6059', lineHeight: 1.45 }}>{s.reason}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {props.suit.filter(s => !s.relevantToUser).length > 0 && (
                    <>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#c9c2b8', marginBottom: 8 }}>OTHER PROFILES</div>
                      <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 6 }}>
                        {props.suit.filter(s => !s.relevantToUser).map(s => (
                          <div key={s.id} style={{ padding: '10px 12px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                              <span style={{ fontSize: 12 }}>{s.icon}</span>
                              <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6059' }}>{s.label}</span>
                              <span style={{ marginLeft: 'auto', fontSize: 9, fontWeight: 700, color: suitColor(s.status) }}>{s.status === 'safe' ? 'Safe' : s.status === 'caution' ? 'Caution' : 'Avoid'}</span>
                            </div>
                            <div style={{ fontSize: 10, color: '#9a8f82', lineHeight: 1.4 }}>{s.reason}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </Reveal>
            )}

            {/* Allergen warnings */}
            {props.safety.allergen_warnings.length > 0 && (
              <Reveal delay={220}>
                <div style={{ padding: '14px 18px', borderRadius: 16, background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', border: '1.5px solid #fde68a', marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#b45309', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={10}/> Allergen Warnings
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {props.safety.allergen_warnings.map((w, i) => (
                      <span key={i} style={{ padding: '5px 12px', borderRadius: 100, background: '#fde68a', fontSize: 11, color: '#92400e', fontWeight: 700 }}>⚠️ {w}</span>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}
          </div>
        )}

        {/* ══════════════════════════ NUTRITION TAB ══════════════════════════ */}
        {tab === 'nutrition' && (
          <div className="tab-content-anim" key="nutrition">
            {/* Nutri-Score hero */}
            {p.nutriscore_grade && (
              <Reveal>
                <div className="card" style={{ padding: '24px 28px' }}>
                  <NutritionScoreBadge grade={p.nutriscore_grade} size="lg"/>
                </div>
              </Reveal>
            )}

            {/* Nutrition table */}
            {props.health.hasData && (
              <NutritionSection nutrition={props.nutrition} health={props.health} product={p}/>
            )}

            {/* Ingredients */}
            {props.ingAnalysis.length > 0 && (
              <IngredientsSection ingAnalysis={props.ingAnalysis} ingStats={props.ingStats} allHighRisk={props.allHighRisk}/>
            )}

            {/* NOVA explainer */}
            <Reveal delay={120}>
              <NovaExplainerCard
                novaGroup={p.nova_group ?? null}
                additiveCount={props.totalAdditives}
                highRiskAdditives={props.ingStats.highRiskAdditives}
                hasArtificialSweeteners={hasArtificialSweeteners}
                hasArtificialColors={hasArtificialColors}
                hasPreservatives={hasPreservatives}
              />
            </Reveal>

            {/* Allergen warnings */}
            {props.safety.allergen_warnings.length > 0 && (
              <Reveal delay={160}>
                <div style={{ padding: '14px 18px', borderRadius: 16, background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', border: '1.5px solid #fde68a', marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#b45309', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={10}/> Allergen Warnings
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {props.safety.allergen_warnings.map((w, i) => (
                      <span key={i} style={{ padding: '5px 12px', borderRadius: 100, background: '#fde68a', fontSize: 11, color: '#92400e', fontWeight: 700 }}>⚠️ {w}</span>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* No nutrition data fallback */}
            {!props.health.hasData && props.ingAnalysis.length === 0 && (
              <Reveal>
                <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
                  <FlaskConical size={32} color="#c9c2b8" style={{ margin: '0 auto 12px' }}/>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#9a8f82', marginBottom: 6 }}>No nutrition data available</div>
                  <div style={{ fontSize: 13, color: '#c9c2b8' }}>This product doesn't have detailed nutritional information in our database.</div>
                </div>
              </Reveal>
            )}
          </div>
        )}

        {/* ══════════════════════════ ORIGIN & TRUST TAB ══════════════════════════ */}
        {tab === 'origin' && (
          <div className="tab-content-anim" key="origin">
            <Reveal>
              <InfoGroupHeader
                eyebrow="Group 1 · Identity"
                title="What this product is"
                description="Basic facts about the item — who makes it, what category it belongs to, and how it's sized."
              />
            </Reveal>
            <Reveal delay={40}>
              <IdentityCard
                barcode={p.barcode}
                category={p.category}
                brand={p.brand}
                weight={p.weight}
                weightUnit={p.weight_unit}
                volume={p.volume}
                volumeUnit={p.volume_unit}
                description={p.description}
              />
            </Reveal>

            <Reveal delay={80}>
              <InfoGroupHeader
                eyebrow="Group 2 · Origin"
                title="Where it comes from"
                description="Verified origin, manufacturing location, processing country, and the markets where this product is sold."
                color="#C17B2F"
              />
            </Reveal>
            <Reveal delay={100}>
              <OriginDetailsCard
                originCountry={props.cname}
                manufacturingCountry={props.mcname}
                transformationCountry={p.transformation_country ?? null}
                countriesSold={p.countries_sold ?? null}
                externalSource={p.external_source}
                externalUrl={p.external_url}
              />
            </Reveal>

            {/* Country indicators */}
            {props.countryData && (
              <Reveal delay={140}>
                <div className="card">
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={11}/> Country Quality Indicators
                  </div>
                  <div className="grid2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                    {[
                      { label: 'Safety standards', val: props.countryData.product_safety_standards },
                      { label: 'Labour rights',    val: props.countryData.labor_rights_score },
                      { label: 'Environmental',    val: props.countryData.environmental_score },
                      { label: 'Counterfeit risk', val: props.countryData.counterfeit_risk },
                    ].filter(r => r.val != null).map(r => (
                      <div key={r.label} style={{ padding: '14px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 3 }}>{r.label}</div>
                        <div style={{ fontSize: 20, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.5px' }}>
                          <AnimatedNumber value={r.val}/><span style={{ fontSize: 11, fontWeight: 600, color: '#9a8f82', marginLeft: 3 }}>/100</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* Supply chain map */}
            {props.supplyChain && props.supplyChain.length > 0 && (
              <Reveal delay={180}>
                <SupplyChainMap
                  waypoints={props.supplyChain}
                  productName={p.name}
                  userCountry={props.userCountryDisplay}
                />
              </Reveal>
            )}

            {props.supplyChain && props.supplyChain.length === 0 && (
              <Reveal delay={180}>
                <div className="card" style={{ textAlign: 'center', padding: '32px 24px', marginBottom: 12 }}>
                  <MapPin size={28} color="#c9c2b8" style={{ margin: '0 auto 10px' }}/>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#9a8f82' }}>Supply chain data unavailable</div>
                  <div style={{ fontSize: 12, color: '#c9c2b8', marginTop: 4 }}>No origin or manufacturing data for this product</div>
                </div>
              </Reveal>
            )}

            <Reveal delay={220}>
              <InfoGroupHeader
                eyebrow="Group 3 · Sustainability"
                title="Environmental impact"
                description="Eco-Score rating, CO₂ footprint, transport distance, and how this product's production affects the planet."
                color="#1A6B3C"
              />
            </Reveal>
            <Reveal delay={240}>
              <SustainabilityCard
                ecoscoreGrade={p.ecoscore_grade ?? null}
                estimatedCo2={p.estimated_co2 ?? null}
                transportDistanceKm={p.transport_distance_km ?? null}
                impactScore={p.environmental_impact_score ?? null}
                methodology={p.environmental_methodology ?? null}
              />
            </Reveal>

            <Reveal delay={280}>
              <InfoGroupHeader
                eyebrow="Group 4 · Trust"
                title="Can you trust this data?"
                description="How confident we are in what we're telling you, plus counterfeit risk assessment."
              />
            </Reveal>
            <TrustScoreCard trust={props.trust}/>
            <CounterfeitCard cfeit={props.cfeit}/>

            {/* Halal / Certifications */}
            {(p.certifications && p.certifications.length > 0) && (
              <Reveal delay={340}>
                <div className="card">
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Award size={11}/> Certifications
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {p.certifications.map((cert: string, i: number) => (
                      <span key={i} style={{ padding: '6px 14px', borderRadius: 100, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11, fontWeight: 700, color: C.caution, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <CheckCircle size={10}/>{cert}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* Halal status — always shown for transparency */}
            <Reveal delay={360}>
              <div className="card">
                <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={11}/> Halal Status
                </div>
                {p.is_halal ? (
                  <div style={{ padding: '12px 16px', borderRadius: 14, background: '#f0fdf4', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle size={16} color={C.safe}/>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: C.safe }}>Certified Halal</div>
                      <div style={{ fontSize: 11, color: '#6b6059' }}>Based on product labels. Source: Open Food Facts</div>
                    </div>
                    <span style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: '#f0fdf4', color: C.safe, border: '1px solid #bbf7d0' }}>Source-reported</span>
                  </div>
                ) : (
                  <div style={{ padding: '12px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #ede8e0', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Info size={16} color="#9a8f82"/>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#6b6059' }}>Certification not found</div>
                      <div style={{ fontSize: 11, color: '#9a8f82' }}>No halal certification on record. Requires manual verification.</div>
                    </div>
                    <span style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: '#faf8f5', color: '#9a8f82', border: '1px solid #ede8e0' }}>Unknown</span>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        )}

        {/* ══════════════════════════ RECOMMENDATIONS TAB ══════════════════════════ */}
        {tab === 'recommendations' && (
          <div className="tab-content-anim" key="recommendations">
            {props.userHealthProfile && (
              <Reveal>
                <div style={{ padding: '14px 18px', borderRadius: 16, background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', border: '1px solid #bfdbfe', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: '#bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={14} color={C.blue}/>
                  </div>
                  <div style={{ fontSize: 12, color: '#1e40af' }}>
                    <strong>Recommendations personalised</strong> based on your health profile
                    {props.userHealthProfile.diet_halal && ' · Halal'}
                    {props.userHealthProfile.diet_vegan && ' · Vegan'}
                    {props.userHealthProfile.allergy_gluten && ' · Gluten-free'}
                    {props.userHealthProfile.has_diabetes && ' · Diabetes'}
                    {props.userHealthProfile.goal_weight_loss && ' · Weight loss'}
                  </div>
                </div>
              </Reveal>
            )}

            {/* If product is bad, show instant replacement header */}
            {props.personalVerdict === 'avoid' && props.alternatives.length > 0 && (
              <Reveal delay={40}>
                <div style={{ padding: '16px 20px', borderRadius: 16, background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)', border: '1.5px solid #fecaca', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: C.danger, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${C.danger}40` }}>
                    <ShieldX size={18} color="white"/>
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#7f1d1d' }}>Instant Replacements Available</div>
                    <div style={{ fontSize: 12, color: '#991b1b' }}>These products are safer alternatives for your profile</div>
                  </div>
                </div>
              </Reveal>
            )}

            <Reveal delay={80}>
              <div className="card" style={{ padding: 24 }}>
                <AlternativesSection
                  alternatives={props.alternatives}
                  productCategory={p.category}
                  productName={p.name}
                  hasUserHistory={props.isLoggedIn}
                />
              </div>
            </Reveal>
          </div>
        )}

        {/* ─── DISCLAIMER ─── */}
        <Reveal delay={100}>
          <div style={{ marginTop: 20, padding: '16px 20px', borderRadius: 16, background: '#faf8f5', border: '1px solid #ede8e0' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#9a8f82', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertTriangle size={10}/> Disclaimer
            </div>
            <p style={{ fontSize: 11, color: '#9a8f82', lineHeight: 1.6, margin: 0 }}>
              <strong style={{ color: '#6b6059' }}>Informational only.</strong> Not medical or legal advice. Data may be incomplete or outdated. Always verify with official sources and consult a professional for medical decisions.
            </p>
          </div>
        </Reveal>

        {/* ─── BOTTOM NAV ─── */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 28 }}>
          <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '12px 24px', borderRadius: 100, background: '#fff', border: '1px solid #e8e3db', color: '#6b6059', fontSize: 13, fontWeight: 700, textDecoration: 'none', transition: 'all .2s', boxShadow: '0 1px 4px rgba(0,0,0,.03)' }}>
            <Search size={13}/> Search
          </Link>
          <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '12px 24px', borderRadius: 100, background: '#1a1a1a', color: '#F7F4EF', fontSize: 13, fontWeight: 700, textDecoration: 'none', transition: 'all .2s', boxShadow: '0 2px 8px rgba(0,0,0,.15)' }}>
            <Scan size={13}/> Scan Another
          </Link>
        </div>
      </main>
    </div>
  )
}