'use client'
// FILE: src/components/product/product-page-client.tsx
// v4 — Premium product intelligence dashboard
// New: portion switcher, additive codes, supply chain map, trust explanation, better recs

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, Package, MapPin, Factory, AlertTriangle, Leaf, Scale,
  CheckCircle, AlertCircle, Shield, ShieldCheck, ShieldAlert, ShieldX,
  Activity, TrendingUp, Heart, User, Lock, Globe, ChevronDown, ChevronUp,
  FlaskConical, Scan, Search, ArrowRight, Info, Award, ExternalLink,
  Truck, Store, Eye, Sparkles, Zap, Weight, Droplets,
} from 'lucide-react'
import { AddToFavouritesButton } from './add-to-favourites'
import { AIInsightsPanel } from './ai-insights-panel'
import { SupplyChainMap } from './supply-chain-map'

// ── Types ─────────────────────────────────────────────────────────────────

type Tab = 'for-you' | 'origin' | 'recommendations'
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
  nutrition: Record<string, number>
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

// ── Constants ─────────────────────────────────────────────────────────────

const C = { safe: '#15803d', caution: '#b45309', danger: '#b91c1c', neutral: '#6b7280', accent: '#92400e', blue: '#1d4ed8' }

const verdictConfig = {
  avoid:   { label: 'Avoid This Product', color: '#b91c1c', bg: '#fef2f2', border: '#fecaca', icon: <ShieldX size={18}/> },
  caution: { label: 'Use With Caution',   color: '#b45309', bg: '#fffbeb', border: '#fde68a', icon: <ShieldAlert size={18}/> },
  good:    { label: 'Good Fit For You',   color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0', icon: <ShieldCheck size={18}/> },
}

// Additive info — E-code → common name + category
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
  'E421': { name: 'Mannitol', category: 'Sweetener' }, 'E450': { name: 'Diphosphates', category: 'Emulsifier' },
  'E451': { name: 'Triphosphates', category: 'Emulsifier' }, 'E471': { name: 'Mono- & Diglycerides', category: 'Emulsifier' },
  'E476': { name: 'Polyglycerol Polyricinoleate', category: 'Emulsifier' }, 'E500': { name: 'Sodium Carbonates', category: 'Raising Agent' },
  'E503': { name: 'Ammonium Carbonates', category: 'Raising Agent' }, 'E621': { name: 'Monosodium Glutamate', category: 'Flavour Enhancer' },
  'E627': { name: 'Disodium Guanylate', category: 'Flavour Enhancer' }, 'E631': { name: 'Disodium Inosinate', category: 'Flavour Enhancer' },
  'E950': { name: 'Acesulfame K', category: 'Sweetener' }, 'E951': { name: 'Aspartame', category: 'Sweetener' },
  'E952': { name: 'Cyclamate', category: 'Sweetener' }, 'E953': { name: 'Isomalt', category: 'Sweetener' },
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

function fmt(n: number | undefined, decimals = 2): string {
  if (n === undefined || n === null) return '—'
  return parseFloat(n.toFixed(decimals)).toString()
}

function SourceBadge({ source }: { source: SourceType }) {
  const cfg = {
    verified: { l: 'Verified', c: C.safe,    bg: '#f0fdf4' },
    rule:     { l: 'Rule-based', c: C.blue,  bg: '#eff6ff' },
    estimated:{ l: 'Estimated', c: C.neutral, bg: '#f9fafb' },
  }[source]
  return <span style={{ padding: '1px 7px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: cfg.bg, color: cfg.c, letterSpacing: '.03em', flexShrink: 0 }}>{cfg.l}</span>
}

// ── NUTRITION SECTION ──────────────────────────────────────────────────────

function NutritionSection({ nutrition, health, product }: { nutrition: Record<string, number>; health: any; product: any }) {
  const [portion, setPortion] = useState<Portion>('100g')

  // Detect liquid vs solid
  const isLiquid = !!(product.volume && product.volume_unit?.toLowerCase().includes('ml'))
  const unitLabel = isLiquid ? 'ml' : 'g'
  const baseQty = 100 // per 100g or 100ml

  // Product total
  const totalQty = isLiquid
    ? (product.volume ?? null)
    : (product.weight ?? null)

  // Serving size (estimate if not provided: 30g for solid, 250ml for liquid)
  const servingQty = isLiquid ? 250 : 30

  const multiplier: number =
    portion === '100g' ? 1
    : portion === 'serving' ? servingQty / baseQty
    : totalQty ? totalQty / baseQty : 1

  const portionLabel =
    portion === '100g' ? `Per 100${unitLabel}`
    : portion === 'serving' ? `Per serving (~${servingQty}${unitLabel})`
    : totalQty ? `Per full product (${totalQty}${unitLabel})` : `Per full product`

  const nutrRows: { key: string; label: string; unit: string; isEnergy?: boolean }[] = [
    { key: 'energy_kcal', label: 'Calories', unit: 'kcal', isEnergy: true },
    { key: 'carbohydrates', label: 'Carbs', unit: 'g' },
    { key: 'sugars', label: 'Sugar', unit: 'g' },
    { key: 'fat', label: 'Fat', unit: 'g' },
    { key: 'saturated_fat', label: 'Sat. Fat', unit: 'g' },
    { key: 'fiber', label: 'Fiber', unit: 'g' },
    { key: 'proteins', label: 'Protein', unit: 'g' },
    { key: 'salt', label: 'Salt', unit: 'g' },
    { key: 'sodium', label: 'Sodium', unit: 'mg' },
  ]

  const available = nutrRows.filter(r => nutrition[r.key] !== undefined)
  if (!available.length) return null

  return (
    <div className="card">
      {/* Header + portion switcher */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={11}/> Nutrition Facts
          </div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            Nutritional Values
            <span style={{ fontSize: 11, fontWeight: 600, color: '#9a8f82', marginLeft: 8 }}>{portionLabel}</span>
          </div>
        </div>
        {/* Portion switcher */}
        <div style={{ display: 'flex', gap: 3, background: '#f5f2ee', padding: 3, borderRadius: 10, border: '1px solid #e8e3db' }}>
          {([
            { key: '100g', label: `100${unitLabel}` },
            { key: 'serving', label: 'Serving' },
            ...(totalQty ? [{ key: 'full', label: 'Full' }] : []),
          ] as { key: Portion; label: string }[]).map(opt => (
            <button key={opt.key} onClick={() => setPortion(opt.key)}
              style={{ padding: '5px 12px', borderRadius: 8, border: 'none', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all .15s', background: portion === opt.key ? '#0D0D0D' : 'transparent', color: portion === opt.key ? '#fff' : '#9a8f82' }}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Nutrition grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {available.map((row) => {
          const rawVal = nutrition[row.key]
          const val = rawVal * (row.key === 'sodium' ? multiplier * 1000 : multiplier)
          const metric = health.metrics.find((m: any) => m.label === row.label)
          const color = metric?.color ?? '#9a8f82'
          const levelLabel = metric?.levelLabel ?? ''
          const pct = metric ? Math.min(100, (rawVal / (metric.label === 'Calories' ? 500 : 30)) * 100) : 0

          return (
            <div key={row.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
              <div style={{ width: 80, flexShrink: 0 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#9a8f82', textTransform: 'uppercase', letterSpacing: '.04em' }}>{row.label}</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: metric ? color : '#1a1a1a', letterSpacing: '-0.3px' }}>
                  {fmt(val)}<span style={{ fontSize: 11, fontWeight: 600, color: '#9a8f82', marginLeft: 2 }}>{row.unit}</span>
                </div>
              </div>
              {metric && (
                <>
                  <div style={{ flex: 1, height: 5, background: '#ede8e0', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width .3s' }}/>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, color, width: 56, textAlign: 'right', flexShrink: 0 }}>{levelLabel}</span>
                </>
              )}
              {!metric && <div style={{ flex: 1 }}/>}
            </div>
          )
        })}
      </div>

      {/* Grade badge */}
      {health.hasData && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, padding: '10px 14px', borderRadius: 12, background: '#faf8f5', border: '1px solid #ede8e0' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: health.gradeBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ fontSize: 18, fontWeight: 900, color: '#fff' }}>{health.grade}</span>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1a1a1a' }}>Health Grade: {health.gradeLabel}</div>
            <div style={{ fontSize: 11, color: '#9a8f82' }}>{health.score}/100 · {health.processLabel}</div>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            <span style={{ padding: '3px 9px', borderRadius: 100, fontSize: 10, fontWeight: 700, background: health.processColor + '15', color: health.processColor, border: `1px solid ${health.processColor}25` }}>
              {health.processedLevel === 'ultra' ? 'NOVA 4' : health.processedLevel === 'moderate' ? 'NOVA 3' : health.processedLevel === 'low' ? 'NOVA 2' : 'NOVA 1'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

// ── INGREDIENTS & ADDITIVES ───────────────────────────────────────────────

function IngredientsSection({ ingAnalysis, ingStats, allHighRisk }: { ingAnalysis: any[]; ingStats: any; allHighRisk: string[] }) {
  const [open, setOpen] = useState(false)

  // Collect all E-numbers from analysis
  const additivesDetected = ingAnalysis.filter(a => a.isAdditive && a.eNumber)
  const allECodes = [...new Set([...allHighRisk, ...additivesDetected.map((a: any) => a.eNumber).filter(Boolean)])]

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: open ? 14 : 0 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 6 }}><FlaskConical size={11}/> Ingredients & Additives</div>
          <div style={{ fontSize: 14, fontWeight: 800 }}>
            {ingStats.total} ingredients ·{' '}
            {ingStats.high > 0
              ? <span style={{ color: C.danger }}>{ingStats.high} high-risk</span>
              : <span style={{ color: C.safe }}>No high-risk</span>}
            {allECodes.length > 0 && <span style={{ color: '#9a8f82', fontWeight: 600 }}> · {allECodes.length} additive{allECodes.length > 1 ? 's' : ''}</span>}
          </div>
        </div>
        <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 14px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, color: '#9a8f82' }}>
          {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {open ? 'Collapse' : 'View All'}
        </button>
      </div>

      {/* High-risk always visible */}
      {ingAnalysis.filter(a => a.risk === 'high').length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
          {ingAnalysis.filter(a => a.risk === 'high').map((ing: any, i: number) => (
            <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 14px', borderRadius: 12, background: '#fef2f2', border: '1px solid #fecaca' }}>
              {ing.eNumber && <div style={{ fontSize: 11, fontWeight: 900, color: C.danger, fontFamily: 'monospace', width: 44, flexShrink: 0, paddingTop: 1 }}>{ing.eNumber}</div>}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', marginBottom: 1 }}>{ing.name}</div>
                <div style={{ fontSize: 11, color: '#6b6059', lineHeight: 1.45 }}>{ing.healthImpact}</div>
              </div>
              <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 800, background: '#fecaca', color: C.danger, alignSelf: 'flex-start', flexShrink: 0 }}>HIGH RISK</span>
            </div>
          ))}
        </div>
      )}

      {/* Additives table */}
      {allECodes.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 8 }}>Additives Detected</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {allECodes.map((code) => {
              const info = ADDITIVE_NAMES[code]
              const risk = getAdditiveRisk(code)
              return (
                <div key={code} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, background: riskBg(risk), border: `1px solid ${riskBorder(risk)}` }}>
                  <div style={{ fontSize: 11, fontWeight: 900, color: riskColor(risk), fontFamily: 'monospace', width: 44, flexShrink: 0 }}>{code}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1a1a' }}>{info?.name ?? code}</div>
                    {info?.category && <div style={{ fontSize: 10, color: '#9a8f82' }}>{info.category}</div>}
                  </div>
                  <span style={{ padding: '2px 8px', borderRadius: 100, fontSize: 9, fontWeight: 800, background: riskColor(risk) + '15', color: riskColor(risk), border: `1px solid ${riskColor(risk)}25`, flexShrink: 0, textTransform: 'uppercase' }}>
                    {risk === 'high' ? 'High' : risk === 'medium' ? 'Medium' : 'Low'} Risk
                  </span>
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
                    <span key={i} title={ing.healthImpact} style={{ padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 600, background: riskBg(ing.risk), color: riskColor(ing.risk), border: `1px solid ${riskColor(ing.risk)}25` }}>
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
  )
}

// ── TRUST SCORE WITH EXPLANATION ──────────────────────────────────────────

function TrustScoreCard({ trust, cfeit }: { trust: any; cfeit: any }) {
  const [open, setOpen] = useState(false)
  const c = trust.total >= 80 ? C.safe : trust.total >= 60 ? C.caution : C.danger
  const lbl = trust.total >= 85 ? 'Excellent' : trust.total >= 70 ? 'Good' : trust.total >= 50 ? 'Moderate' : 'Low'
  const cc = (s: number) => s >= 80 ? C.safe : s >= 60 ? C.caution : C.danger

  // Build human-readable trust explanation
  const trustExplanation: { text: string; good: boolean }[] = []
  const comps = trust.components as Record<string, { score: number; weight: number; description: string }>
  Object.entries(comps).forEach(([key, comp]) => {
    if (comp.score >= 75) trustExplanation.push({ text: comp.description || `Good ${key} score`, good: true })
    else if (comp.score < 50) trustExplanation.push({ text: comp.description || `Low ${key} score`, good: false })
  })
  const keyReasons = trust.reasons.slice(0, 4)

  return (
    <div className="card">
      <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><TrendingUp size={11}/> Trust</div>
      <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>Trust Score</div>

      {/* Score ring + verdict */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
          <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="40" cy="40" r="32" fill="none" stroke="#ede8e0" strokeWidth="5"/>
            <circle cx="40" cy="40" r="32" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray="201" strokeDashoffset={201 - (trust.total / 100) * 201}/>
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: c, lineHeight: 1 }}>{trust.total}</div>
            <div style={{ fontSize: 7, color: '#9a8f82', fontWeight: 700 }}>/ 100</div>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 900, color: c, marginBottom: 2 }}>{lbl}</div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 100, background: c + '10', border: `1px solid ${c}30`, fontSize: 10, fontWeight: 700, color: c, marginBottom: 10 }}>
            {trust.total >= 80 ? '✓ Trusted' : trust.total >= 60 ? '⚠ Unverified' : '✗ At Risk'}
          </div>
          {/* Why block */}
          <div style={{ fontSize: 11, fontWeight: 700, color: '#9a8f82', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.06em' }}>Why this score</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {keyReasons.slice(0, 3).map((r: string, i: number) => (
              <div key={i} style={{ display: 'flex', gap: 6, fontSize: 12, color: '#4a4540', lineHeight: 1.5 }}>
                <span style={{ color: C.accent, flexShrink: 0 }}>→</span>{r}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable breakdown */}
      <button onClick={() => setOpen(!open)} style={{ width: '100%', padding: '9px 14px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: '#9a8f82', cursor: 'pointer', fontFamily: 'inherit' }}>
        {open ? <ChevronUp size={13}/> : <ChevronDown size={13}/>} {open ? 'Hide' : 'Show'} Full Breakdown
      </button>

      {open && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ede8e0' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(comps).map(([key, comp]: [string, any]) => (
              <div key={key} style={{ padding: '10px 12px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6059', textTransform: 'capitalize' }}>{key}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 9, color: '#9a8f82' }}>Weight: {(comp.weight * 100).toFixed(0)}%</span>
                    <span style={{ fontSize: 12, fontWeight: 900, color: cc(comp.score) }}>{comp.score}/100</span>
                  </div>
                </div>
                <div style={{ height: 4, background: '#ede8e0', borderRadius: 2, overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ height: '100%', width: `${comp.score}%`, background: cc(comp.score), borderRadius: 2 }}/>
                </div>
                <div style={{ fontSize: 10, color: '#9a8f82' }}>{comp.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// MAIN CLIENT COMPONENT
// ══════════════════════════════════════════════════════════════════════════

export function ProductPageClient(props: ClientProps) {
  const [tab, setTab] = useState<Tab>('for-you')
  const p = props.product
  const v = verdictConfig[props.personalVerdict]
  const trustColor = props.trust.total >= 80 ? C.safe : props.trust.total >= 60 ? C.caution : C.danger

  return (
    <div style={{ minHeight: '100vh', background: '#F7F4EF', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#1a1a1a' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:#F7F4EF}::-webkit-scrollbar-thumb{background:#d6d0c7;border-radius:3px}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .fu{animation:fadeUp .5s cubic-bezier(.22,1,.36,1) both}
        .d1{animation-delay:.04s}.d2{animation-delay:.1s}.d3{animation-delay:.17s}.d4{animation-delay:.24s}
        .card{background:#fff;border-radius:20px;border:1px solid #e8e3db;padding:24px;margin-bottom:12px;box-shadow:0 1px 4px rgba(0,0,0,.04)}
        @media(max-width:700px){.hero-flex{flex-direction:column!important}.grid2{grid-template-columns:1fr!important}.tab-pills{gap:4px!important}}
      `}</style>

      {/* HEADER */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(247,244,239,.95)', backdropFilter: 'blur(18px)', borderBottom: '1px solid #e8e3db' }}>
        <div style={{ maxWidth: 1060, margin: '0 auto', padding: '13px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#F7F4EF', fontWeight: 900, fontSize: 13 }}>PX</span>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#1a1a1a' }}>ProdX</div>
              <div style={{ fontSize: 10, color: '#9a8f82', marginTop: -1 }}>Product Intelligence</div>
            </div>
          </Link>
          <nav style={{ display: 'flex', gap: 2 }}>
            {[{ href: '/scan', l: 'Scan' }, { href: '/search', l: 'Search' }, ...(props.isLoggedIn ? [{ href: '/dashboard', l: 'Dashboard' }] : [])].map(n => (
              <Link key={n.l} href={n.href} style={{ padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600, color: '#6b6059', textDecoration: 'none' }}>{n.l}</Link>
            ))}
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 1060, margin: '0 auto', padding: '24px 24px 80px' }}>
        <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: '#9a8f82', textDecoration: 'none', marginBottom: 20 }}>
          <ArrowLeft size={14}/> Back
        </Link>

        {/* ══════════════════════════ HERO ══════════════════════════ */}
        <div className="card fu d1" style={{ padding: '28px 32px' }}>
          <div className="hero-flex" style={{ display: 'flex', gap: 28 }}>
            {/* Image */}
            <div style={{ width: 160, height: 160, borderRadius: 18, background: '#f9f7f4', border: '1px solid #e8e3db', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
              {p.image_url ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 12 }}/> : <Package size={40} color="#c9c2b8"/>}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 200 }}>
              {p.brand && <div style={{ fontSize: 11, fontWeight: 800, color: C.accent, letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 4 }}>{p.brand}</div>}
              <h1 style={{ fontSize: 'clamp(22px,3vw,32px)', fontWeight: 900, letterSpacing: '-1px', color: '#1a1a1a', lineHeight: 1.08, marginBottom: 10 }}>{p.name}</h1>

              {/* Verdict badge */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 14px', borderRadius: 100, background: v.bg, border: `1px solid ${v.border}`, marginBottom: 14 }}>
                {v.icon}
                <span style={{ fontSize: 12, fontWeight: 800, color: v.color }}>{v.label}</span>
                <span style={{ fontSize: 10, fontWeight: 600, color: v.color, opacity: 0.7 }}>{props.confidenceLevel}% confidence</span>
              </div>

              {/* Score pills */}
              <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                {/* Trust */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db' }}>
                  <div style={{ position: 'relative', width: 40, height: 40 }}>
                    <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
                      <circle cx="20" cy="20" r="16" fill="none" stroke="#ede8e0" strokeWidth="3"/>
                      <circle cx="20" cy="20" r="16" fill="none" stroke={trustColor} strokeWidth="3" strokeLinecap="round" strokeDasharray="100.5" strokeDashoffset={100.5 - (props.trust.total / 100) * 100.5}/>
                    </svg>
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: trustColor }}>{props.trust.total}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#9a8f82', letterSpacing: '.05em', textTransform: 'uppercase' }}>Trust</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: trustColor }}>{props.trust.total >= 80 ? 'Trusted' : props.trust.total >= 60 ? 'Caution' : 'At Risk'}</div>
                  </div>
                </div>
                {/* Health */}
                {props.health.hasData && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: props.health.gradeBg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ fontSize: 16, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{props.health.grade}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#9a8f82', letterSpacing: '.05em', textTransform: 'uppercase' }}>Health</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: props.health.gradeBg }}>{props.health.score}/100</div>
                    </div>
                  </div>
                )}
                {props.isLoggedIn && <div style={{ marginLeft: 'auto', alignSelf: 'center' }}><AddToFavouritesButton productId={props.productId} initialFavourited={props.isFav}/></div>}
              </div>

              {/* Meta chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {p.category && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 10, fontWeight: 700, color: C.blue }}>{p.category}</span>}
                {p.is_organic && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 10, fontWeight: 700, color: C.safe }}>🌿 Organic</span>}
                {p.is_vegan && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 10, fontWeight: 700, color: C.safe }}>🌱 Vegan</span>}
                {p.is_halal && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 10, fontWeight: 700, color: C.safe }}>☪️ Halal</span>}
                {p.is_kosher && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 10, fontWeight: 700, color: C.safe }}>✡️ Kosher</span>}
                {p.is_gluten_free && <span style={{ padding: '3px 9px', borderRadius: 100, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 10, fontWeight: 700, color: C.caution }}>🌾 Gluten-Free</span>}
                {(p.weight || p.volume) && (
                  <span style={{ padding: '3px 9px', borderRadius: 100, background: '#faf8f5', border: '1px solid #e8e3db', fontSize: 10, fontWeight: 700, color: '#6b6059' }}>
                    {p.weight ? `${p.weight}${p.weight_unit ?? 'g'}` : `${p.volume}${p.volume_unit ?? 'ml'}`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════ TABS ══════════════════════════ */}
        <div className="fu d2 tab-pills" style={{ display: 'flex', gap: 6, marginBottom: 16, background: '#fff', padding: 5, borderRadius: 14, border: '1px solid #e8e3db' }}>
          {([
            { key: 'for-you' as Tab,        label: 'For You',         icon: <User size={13}/> },
            { key: 'origin' as Tab,          label: 'Origin & Trust',  icon: <Globe size={13}/> },
            { key: 'recommendations' as Tab, label: 'Recommendations', icon: <Sparkles size={13}/> },
          ]).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: tab === t.key ? 700 : 600, fontFamily: 'inherit', background: tab === t.key ? '#0D0D0D' : 'transparent', color: tab === t.key ? '#fff' : '#9a8f82', transition: 'all .2s' }}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════ FOR YOU ══════════════════════════ */}
        {tab === 'for-you' && (
          <div className="fu d3">
            {/* Profile setup prompt */}
            {props.isLoggedIn && !props.profileCompleted && (
              <Link href="/profile/health" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderRadius: 14, background: '#fffbeb', border: '1px solid #fde68a', marginBottom: 12, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <User size={15} color={C.caution}/>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#92400e' }}>Set up your health profile</div>
                    <div style={{ fontSize: 12, color: '#b45309' }}>Get personalised safety verdicts for allergies, diet & conditions</div>
                  </div>
                </div>
                <ArrowRight size={14} color="#b45309"/>
              </Link>
            )}

            {/* DOMINANT VERDICT CARD */}
            <div className="card" style={{ background: v.bg, borderColor: v.border, padding: '24px 28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: v.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>{v.icon}</div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: v.color, letterSpacing: '-0.5px' }}>{v.label}</div>
                  <div style={{ fontSize: 12, color: v.color, opacity: 0.7 }}>{props.confidenceLevel}% confidence · {props.health.hasData ? 'Based on full nutritional data' : 'Limited data available'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {props.topReasons.slice(0, 4).map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 12, background: 'rgba(255,255,255,.7)', border: '1px solid rgba(255,255,255,.9)' }}>
                    <span style={{ flexShrink: 0, marginTop: 1 }}>
                      {r.type === 'danger' ? <AlertCircle size={14} color={C.danger}/> : r.type === 'warning' ? <AlertTriangle size={14} color={C.caution}/> : <CheckCircle size={14} color={C.safe}/>}
                    </span>
                    <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: '#4a4540', lineHeight: 1.5 }}>{r.text}</div>
                    <SourceBadge source={r.source}/>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Explanation */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 13 }}>🧠</span></div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#1a1a1a' }}>AI Explanation</div>
                  <div style={{ fontSize: 10, color: '#9a8f82' }}>Structured interpretation of the data above</div>
                </div>
                <div style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: 100, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: 8, fontWeight: 700, color: C.blue }}>AI-GENERATED</div>
              </div>
              <AIInsightsPanel payload={props.aiPayload}/>
            </div>

            {/* Suitability */}
            {props.suit.length > 0 && (
              <div className="card">
                <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}><Heart size={11}/> Suitability</div>

                {/* Relevant to user */}
                {props.suit.filter(s => s.relevantToUser).length > 0 && (
                  <>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#4a4540', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ padding: '1px 7px', borderRadius: 100, background: '#eff6ff', fontSize: 9, fontWeight: 800, color: C.blue }}>YOUR PROFILE</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8, marginBottom: 14 }}>
                      {props.suit.filter(s => s.relevantToUser).map(s => (
                        <div key={s.id} style={{ padding: '12px 14px', borderRadius: 14, background: suitBg(s.status), border: `1.5px solid ${suitBorder(s.status)}`, boxShadow: `0 0 0 2px ${suitColor(s.status)}10` }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 14 }}>{s.icon}</span>
                            <span style={{ fontSize: 9, fontWeight: 800, color: suitColor(s.status), textTransform: 'uppercase' }}>{s.status === 'safe' ? '✓ Safe' : s.status === 'caution' ? '⚠ Caution' : '✗ Avoid'}</span>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: '#1a1a1a', marginBottom: 2 }}>{s.label}</div>
                          <div style={{ fontSize: 11, color: '#6b6059', lineHeight: 1.45 }}>{s.reason}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Other profiles */}
                {props.suit.filter(s => !s.relevantToUser).length > 0 && (
                  <>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#c9c2b8', marginBottom: 8 }}>OTHER PROFILES</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 6 }}>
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
            )}

            {/* Nutrition with portion switcher */}
            {props.health.hasData && (
              <NutritionSection nutrition={props.nutrition} health={props.health} product={p}/>
            )}

            {/* Ingredients & Additives */}
            {props.ingAnalysis.length > 0 && (
              <IngredientsSection ingAnalysis={props.ingAnalysis} ingStats={props.ingStats} allHighRisk={props.allHighRisk}/>
            )}

            {/* Allergen warnings */}
            {props.safety.allergen_warnings.length > 0 && (
              <div style={{ padding: '12px 16px', borderRadius: 14, background: '#fffbeb', border: '1px solid #fde68a', marginBottom: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#b45309', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={10}/> Allergen Warnings
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {props.safety.allergen_warnings.map((w, i) => (
                    <span key={i} style={{ padding: '4px 10px', borderRadius: 100, background: '#fde68a', fontSize: 11, color: '#92400e', fontWeight: 700 }}>⚠️ {w}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════ ORIGIN & TRUST ══════════════════════════ */}
        {tab === 'origin' && (
          <div className="fu d3">
            {/* Supply Chain Map */}
            {props.supplyChain && props.supplyChain.length > 0 && (
              <SupplyChainMap
                waypoints={props.supplyChain}
                productName={p.name}
                userCountry={props.userCountryDisplay}
              />
            )}

            {props.supplyChain && props.supplyChain.length === 0 && (
              <div className="card" style={{ textAlign: 'center', padding: '32px 24px', marginBottom: 12 }}>
                <MapPin size={28} color="#c9c2b8" style={{ margin: '0 auto 10px' }}/>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#9a8f82' }}>Supply chain data unavailable</div>
                <div style={{ fontSize: 12, color: '#c9c2b8', marginTop: 4 }}>No origin or manufacturing data for this product</div>
              </div>
            )}

            {/* Origin cards */}
            <div className="card">
              <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={11}/> Origin</div>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>Product Origin & Manufacturing</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }} className="grid2">
                <div style={{ padding: '14px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={9}/> Origin Country</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#1a1a1a' }}>{props.cname ?? 'Unknown'}</div>
                  {props.countryData && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 6 }}>
                      <div style={{ fontSize: 11, color: '#9a8f82' }}>Safety standards: <strong>{props.countryData.product_safety_standards}/100</strong></div>
                      {props.countryData.labor_rights_score && <div style={{ fontSize: 11, color: '#9a8f82' }}>Labour rights: <strong>{props.countryData.labor_rights_score}/100</strong></div>}
                    </div>
                  )}
                  <div style={{ marginTop: 8 }}><SourceBadge source={p.origin_country ? 'verified' : 'estimated'}/></div>
                </div>
                <div style={{ padding: '14px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #ede8e0' }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#9a8f82', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}><Factory size={9}/> Manufacturing</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#1a1a1a' }}>{props.mcname ?? 'Unknown'}</div>
                  {props.mcname && props.mcname !== props.cname && (
                    <div style={{ fontSize: 11, color: '#b45309', marginTop: 4 }}>⚠ Different from origin country</div>
                  )}
                  <div style={{ marginTop: 8 }}><SourceBadge source={p.manufacturing_country ? 'verified' : 'estimated'}/></div>
                </div>
              </div>
            </div>

            {/* Trust Score with explanation */}
            <TrustScoreCard trust={props.trust} cfeit={props.cfeit}/>

            {/* Counterfeit */}
            <div className="card">
              <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><Shield size={11}/> Authenticity</div>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>Counterfeit Assessment</div>
              <div style={{ padding: '14px 16px', borderRadius: 14, background: props.cfeit.risk === 'low' ? '#f0fdf4' : props.cfeit.risk === 'medium' ? '#fffbeb' : '#fef2f2', border: `1px solid ${props.cfeit.risk === 'low' ? '#bbf7d0' : props.cfeit.risk === 'medium' ? '#fde68a' : '#fecaca'}`, marginBottom: 12 }}>
                <div style={{ fontSize: 17, fontWeight: 900, color: props.cfeit.risk === 'low' ? C.safe : props.cfeit.risk === 'medium' ? C.caution : C.danger, marginBottom: 4 }}>
                  {props.cfeit.risk === 'low' ? '✓ Low Risk — Likely Authentic' : props.cfeit.risk === 'medium' ? '⚠ Medium Risk — Unverified' : '✗ High Risk — Possible Counterfeit'}
                </div>
                <div style={{ fontSize: 12, color: '#6b6059', marginBottom: 10 }}>{props.cfeit.recommendation}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, height: 5, background: '#ede8e0', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${props.cfeit.confidence}%`, background: props.cfeit.risk === 'low' ? C.safe : props.cfeit.risk === 'medium' ? C.caution : C.danger, borderRadius: 3 }}/>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: props.cfeit.risk === 'low' ? C.safe : props.cfeit.risk === 'medium' ? C.caution : C.danger }}>{props.cfeit.confidence}% confidence</span>
                </div>
              </div>
              {props.cfeit.indicators.map((ind: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 7, fontSize: 11, color: '#9a8f82', marginBottom: 4 }}>
                  <span style={{ color: '#c9c2b8' }}>·</span>{ind}
                </div>
              ))}
            </div>

            {/* Certifications */}
            {p.certifications.length > 0 && (
              <div className="card">
                <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}><Award size={11}/> Certifications</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {p.certifications.map((cert: string, i: number) => (
                    <span key={i} style={{ padding: '5px 12px', borderRadius: 100, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 11, fontWeight: 700, color: C.caution, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle size={10}/>{cert}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Data source */}
            {p.external_source && (
              <div style={{ padding: '10px 14px', borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', fontSize: 11, color: '#9a8f82' }}>
                Source: <strong style={{ color: '#6b6059' }}>{p.external_source}</strong>
                {p.external_url && <> · <a href={p.external_url} target="_blank" rel="noopener noreferrer" style={{ color: C.blue, fontWeight: 600 }}>View source ↗</a></>}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════ RECOMMENDATIONS ══════════════════════════ */}
        {tab === 'recommendations' && (
          <div className="fu d3">
            {/* Profile context */}
            {props.userHealthProfile && (
              <div style={{ padding: '12px 16px', borderRadius: 14, background: '#eff6ff', border: '1px solid #bfdbfe', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                <User size={13} color={C.blue}/>
                <div style={{ fontSize: 12, color: '#1e40af' }}>
                  <strong>Recommendations personalised</strong> based on your health profile
                  {props.userHealthProfile.diet_halal && ' · Halal'}
                  {props.userHealthProfile.diet_vegan && ' · Vegan'}
                  {props.userHealthProfile.allergy_gluten && ' · Gluten-free'}
                  {props.userHealthProfile.allergy_lactose && ' · Lactose-free'}
                  {props.userHealthProfile.has_diabetes && ' · Diabetes'}
                  {props.userHealthProfile.goal_weight_loss && ' · Weight loss'}
                </div>
              </div>
            )}

            {/* Instant replacement — only when verdict is not good */}
            {props.personalVerdict !== 'good' && props.alternatives.length > 0 && (
              <div className="card" style={{ borderColor: '#bbf7d0', background: '#f8fdf9' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: C.safe, letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><Zap size={11}/> Instant Replacement</div>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>Safer alternatives available</div>
                <div style={{ fontSize: 12, color: '#6b6059', marginBottom: 14 }}>
                  These products score higher and are a better fit for your profile
                  {props.personalVerdict === 'avoid' && ' — this product should be avoided'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                  {props.alternatives.slice(0, 3).map((alt: any) => (
                    <Link key={alt.id} href={`/products/${alt.alternative_product?.id}`} style={{ display: 'block', textDecoration: 'none', padding: '14px 16px', borderRadius: 14, background: '#fff', border: '1px solid #e8e3db', color: 'inherit' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 10, background: '#faf8f5', border: '1px solid #ede8e0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                          {alt.alternative_product?.image_url ? <img src={alt.alternative_product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}/> : <Package size={18} color="#c9c2b8"/>}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alt.alternative_product?.name}</div>
                          {alt.alternative_product?.brand && <div style={{ fontSize: 10, color: '#9a8f82' }}>{alt.alternative_product.brand}</div>}
                          {alt.score_improvement > 0 && <span style={{ padding: '1px 7px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 9, fontWeight: 700, color: C.safe }}>+{alt.score_improvement} score</span>}
                        </div>
                        <ArrowRight size={12} color="#c9c2b8"/>
                      </div>
                      {alt.reason && <div style={{ fontSize: 10, color: '#9a8f82', marginTop: 8, lineHeight: 1.4 }}>{alt.reason}</div>}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Personalised recs */}
            {props.alternatives.length > 0 && (
              <div className="card">
                <div style={{ fontSize: 10, fontWeight: 800, color: '#9a8f82', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><Sparkles size={11}/> All Alternatives</div>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>Similar products</div>
                <div style={{ fontSize: 12, color: '#9a8f82', marginBottom: 14 }}>
                  {props.userHealthProfile ? 'Sorted by compatibility with your health profile' : 'Sorted by trust & health score improvement'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                  {props.alternatives.map((alt: any) => (
                    <Link key={alt.id} href={`/products/${alt.alternative_product?.id}`} style={{ display: 'block', textDecoration: 'none', padding: '14px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db', color: 'inherit' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f0ece6', border: '1px solid #e8e3db', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                          {alt.alternative_product?.image_url ? <img src={alt.alternative_product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}/> : <Package size={16} color="#c9c2b8"/>}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alt.alternative_product?.name}</div>
                          {alt.alternative_product?.brand && <div style={{ fontSize: 10, color: '#9a8f82' }}>{alt.alternative_product.brand}</div>}
                          {alt.score_improvement > 0 && <span style={{ fontSize: 9, fontWeight: 700, color: C.safe }}>+{alt.score_improvement} better</span>}
                        </div>
                        <ArrowRight size={12} color="#c9c2b8"/>
                      </div>
                      {alt.reason && <div style={{ fontSize: 10, color: '#9a8f82', marginTop: 6, lineHeight: 1.4 }}>{alt.reason}</div>}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* No alternatives */}
            {props.alternatives.length === 0 && (
              <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                <Package size={32} color="#c9c2b8" style={{ margin: '0 auto 12px' }}/>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#4a4540', marginBottom: 6 }}>No alternatives found</div>
                <div style={{ fontSize: 13, color: '#9a8f82', marginBottom: 16 }}>We don&apos;t have replacement suggestions for this product yet</div>
                <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
                  <Search size={13}/> Search Products
                </Link>
              </div>
            )}
          </div>
        )}

        {/* DISCLAIMER */}
        <div style={{ marginTop: 20, padding: '14px 18px', borderRadius: 14, background: '#faf8f5', border: '1px solid #ede8e0' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#9a8f82', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}><AlertTriangle size={10}/> Disclaimer</div>
          <p style={{ fontSize: 11, color: '#9a8f82', lineHeight: 1.6 }}>
            <strong style={{ color: '#6b6059' }}>Informational only.</strong> Not medical or legal advice. Data may be incomplete. Always verify with official sources and consult a professional for medical decisions.
          </p>
        </div>

        {/* Bottom nav */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 28 }}>
          <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 22px', borderRadius: 100, background: '#fff', border: '1px solid #e8e3db', color: '#6b6059', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}><Search size={13}/> Search</Link>
          <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 22px', borderRadius: 100, background: '#1a1a1a', color: '#F7F4EF', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}><Scan size={13}/> Scan Another</Link>
        </div>
      </main>
    </div>
  )
}