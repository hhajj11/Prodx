// FILE: src/app/products/[id]/page.tsx
import { notFound } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import {
  ArrowLeft, Package, MapPin, Factory, AlertTriangle,
  Leaf, Scale, Info, CheckCircle,
  Wheat, AlertCircle, Award, Thermometer, Calendar,
  Tag, Scan, Search, Heart
} from 'lucide-react'
import { TrustScoreDisplay }    from '@/components/product/trust-score-display'
import { CounterfeitRiskBadge } from '@/components/product/counterfeit-risk-badge'
import { SafetySection }        from '@/components/product/safety-section'
import { AnalysisSection }      from '@/components/product/analysis-section'
import { AlternativesSection }  from '@/components/product/alternatives-section'
import { AddToFavouritesButton } from '@/components/product/add-to-favourites'
import { SupplyChainMap }       from '@/components/product/supply-chain-map'
import { calculateTrustScore }  from '@/server/scoring/trust-score'
import { assessCounterfeitRisk } from '@/server/scoring/counterfeit'
import { assessProductSafety }  from '@/server/scoring/safety'
import { analyzeProduct }       from '@/server/scoring/analysis'
import { buildSupplyChainRoute } from '@/lib/utils/supply-chain'

interface PageProps {
  params: Promise<{ id: string }>
}

const COUNTRY_NAMES: Record<string, string> = {
  MA:'Morocco', US:'United States', FR:'France', DE:'Germany',
  GB:'United Kingdom', IT:'Italy', ES:'Spain', CN:'China',
  JP:'Japan', NL:'Netherlands', BE:'Belgium', CH:'Switzerland',
  CA:'Canada', AU:'Australia', IN:'India', KR:'South Korea',
  BR:'Brazil', SA:'Saudi Arabia', AE:'UAE', TH:'Thailand',
  MY:'Malaysia', SG:'Singapore', EG:'Egypt', TR:'Turkey',
  PL:'Poland', PT:'Portugal', MX:'Mexico', ZA:'South Africa',
}
const countryName = (code: string) => COUNTRY_NAMES[code] || code

/** True when image_url is missing — handles null, undefined, and empty string */
function isMissingImage(url: any): boolean {
  return !url || (typeof url === 'string' && url.trim() === '')
}

/**
 * Fetch product image from Open Food Facts by barcode.
 * Uses v2 API with a 5s timeout and proper User-Agent.
 */
async function fetchOFFImage(barcode: string): Promise<string | null> {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=image_front_url,image_url,image_small_url`
    console.log(`[OFF] product page fetching image for: ${barcode}`)

    const res = await fetch(url, {
      headers: { 'User-Agent': 'ProdX/1.0 (contact@prodx.app)' },
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) return null

    const data = await res.json()
    if (data.status !== 1 || !data.product) return null

    const img =
      data.product.image_front_url ||
      data.product.image_url ||
      data.product.image_small_url ||
      null

    console.log(`[OFF] product page image for ${barcode}: ${img ? 'found' : 'none'}`)
    return img
  } catch (err: any) {
    console.log(`[OFF] product page error for ${barcode}: ${err?.message}`)
    return null
  }
}

export default async function ProductPage({ params }: PageProps) {
  const { id }   = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  // ── Product ─────────────────────────────────────────────────────
  const { data: product, error: productError } = await supabase
    .from('products').select('*').eq('id', id).single()

  if (productError || !product) notFound()

  // ── Image: DB first, then Open Food Facts fallback ───────────────
  let resolvedImageUrl: string | null = isMissingImage(product.image_url)
    ? null
    : product.image_url

  if (!resolvedImageUrl && product.barcode) {
    resolvedImageUrl = await fetchOFFImage(product.barcode)
    // Persist back to DB so next load is instant
    if (resolvedImageUrl) {
      // Fire-and-forget: persist image back to DB (void to suppress PromiseLike type error)
      void (async () => {
        try {
          await supabase
            .from('products')
            .update({ image_url: resolvedImageUrl })
            .eq('id', id)
          console.log(`[OFF] persisted image for product ${id}`)
        } catch {
          // ignore persistence errors — image still shows from resolvedImageUrl
        }
      })()
    }
  }

  // ── Country data ─────────────────────────────────────────────────
  let country_data = null
  if (product.origin_country) {
    const { data } = await supabase
      .from('country_indicators').select('*')
      .eq('country_code', product.origin_country).single()
    country_data = data
  }

  // ── User profile → country ────────────────────────────────────────
  let userCountry: string | null = null
  let userCountryDisplay: string | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles').select('country, country_code').eq('id', user.id).single()
    userCountry        = profile?.country_code || profile?.country || null
    userCountryDisplay = profile?.country || null
  }

  // ── Scores ────────────────────────────────────────────────────────
  const trust_score = calculateTrustScore({
    origin_country: product.origin_country,
    manufacturing_country: product.manufacturing_country,
    brand: product.brand,
    category: product.category,
    external_source: product.external_source,
  }, country_data)

  const counterfeit = assessCounterfeitRisk({
    origin_country: product.origin_country,
    manufacturing_country: product.manufacturing_country,
    brand: product.brand,
    external_source: product.external_source,
  }, country_data?.counterfeit_risk ?? null)

  const safety = assessProductSafety({
    name: product.name,
    category: product.category,
    brand: product.brand,
  })

  const analysis = analyzeProduct(
    trust_score.total, counterfeit.risk,
    country_data ? {
      labor_rights_score: country_data.labor_rights_score,
      environmental_score: country_data.environmental_score,
      product_safety_standards: country_data.product_safety_standards,
    } : null,
    { origin_country: product.origin_country, brand: product.brand, external_source: product.external_source }
  )

  // ── Alternatives ──────────────────────────────────────────────────
  const { data: altData } = await supabase
    .from('product_alternatives')
    .select(`id, reason, score_improvement,
      alternative_product:alternative_product_id (id, name, brand, image_url, barcode)`)
    .eq('product_id', id).limit(3)

  const alternatives = (altData || []).map((a: any) => ({
    id: a.id, reason: a.reason, score_improvement: a.score_improvement,
    alternative_product: Array.isArray(a.alternative_product)
      ? a.alternative_product[0] : a.alternative_product,
  }))

  // ── Favourited ────────────────────────────────────────────────────
  let isFavourited = false
  if (user) {
    const { data: fav } = await supabase.from('favourites')
      .select('id').eq('user_id', user.id).eq('product_id', id).single()
    isFavourited = !!fav
  }

  // ── Supply chain ──────────────────────────────────────────────────
  const { data: dbWaypoints } = await supabase
    .from('supply_chain_waypoints').select('*')
    .eq('product_id', id).order('step', { ascending: true })

  const supplyChainRoute = buildSupplyChainRoute({
    origin_country: product.origin_country,
    manufacturing_country: product.manufacturing_country,
    user_country: userCountry,
    dbWaypoints: dbWaypoints || [],
  })

  const trustColor = trust_score.total >= 80 ? '#1A6B3C'
    : trust_score.total >= 60 ? '#C17B2F' : '#C43B3B'

  return (
    <div style={{ minHeight: '100vh', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#0D0D0D' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:5px}
        ::-webkit-scrollbar-track{background:#F0EDE8}
        ::-webkit-scrollbar-thumb{background:#D4CFC8;border-radius:3px}
        .page-dot-bg::before{
          content:'';position:fixed;inset:0;pointer-events:none;z-index:0;
          background-image:radial-gradient(rgba(0,0,0,.04) 1px,transparent 1px);
          background-size:32px 32px;
        }
        .tag-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:100px;font-size:12px;font-weight:700;border:1px solid}
        .section-card{background:white;border-radius:24px;border:1px solid rgba(0,0,0,.07);padding:24px;margin-bottom:20px;box-shadow:0 2px 12px rgba(0,0,0,.04)}
        .info-chip{background:rgba(0,0,0,.04);border-radius:14px;padding:12px 16px;border:1px solid rgba(0,0,0,.06)}
        .chip-label{font-size:10px;font-weight:700;color:#aaa;letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px;display:flex;align-items:center;gap:4px}
        .chip-value{font-size:14px;font-weight:700;color:#0D0D0D}
        .nav-a{padding:8px 16px;border-radius:100px;font-size:14px;font-weight:500;color:#444;transition:all .2s;text-decoration:none}
        .nav-a:hover{background:rgba(0,0,0,.07);color:#000}
        .back-btn{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#888;text-decoration:none;transition:color .15s;margin-bottom:24px;position:relative;z-index:1}
        .back-btn:hover{color:#0D0D0D}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        .fu{animation:fadeUp .5s cubic-bezier(.22,1,.36,1) both}
        .fu1{animation-delay:.04s}.fu2{animation-delay:.12s}.fu3{animation-delay:.20s}.fu4{animation-delay:.28s}.fu5{animation-delay:.36s}
      `}</style>

      <div className="page-dot-bg">
        {/* HEADER */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 50,
          background: 'rgba(240,237,232,.92)', backdropFilter: 'blur(24px)',
          borderBottom: '1px solid rgba(0,0,0,.07)',
        }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '14px 28px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
              <div style={{ width: 38, height: 38, background: '#0D0D0D', borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: 'white', fontWeight: 800, fontSize: 15, letterSpacing: '-0.5px' }}>PX</span>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: '#0D0D0D', letterSpacing: '-0.3px' }}>ProdX</div>
                <div style={{ fontSize: 11, color: '#888', marginTop: -2 }}>Product Intelligence</div>
              </div>
            </Link>
            <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {[['Scan', '/scan', false], ['Search', '/search', false], ['Origins', '/origins', true]].map(([l, h, accent]) => (
                <Link key={String(l)} href={String(h)} className="nav-a"
                  style={accent ? { color: '#C17B2F', fontWeight: 600 } : {}}>{l}</Link>
              ))}
              {user && <Link href="/dashboard" className="nav-a">Dashboard</Link>}
            </nav>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!user && (
                <Link href="/auth/login" style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px',
                  borderRadius: 100, background: '#0D0D0D', color: 'white',
                  fontWeight: 700, fontSize: 13, textDecoration: 'none',
                }}>Sign In</Link>
              )}
            </div>
          </div>
        </header>

        <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 28px 100px', position: 'relative', zIndex: 1 }}>

          <Link href="/search" className="back-btn">
            <ArrowLeft size={15} /> Back to search
          </Link>

          {/* ── PRODUCT HERO ─────────────────────────────────────────── */}
          <div className="section-card fu fu1" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>

              {/* Image */}
              <div style={{ flexShrink: 0 }}>
                {resolvedImageUrl ? (
                  <img
                    src={resolvedImageUrl}
                    alt={product.name}
                    style={{
                      width: 180, height: 180, objectFit: 'contain', borderRadius: 18,
                      border: '1px solid rgba(0,0,0,.08)', background: '#F8F5F0', padding: 12,
                    }}
                  />
                ) : (
                  <div style={{ width: 180, height: 180, borderRadius: 18,
                    background: 'linear-gradient(145deg,#F5F0EA,#EAE4D8)',
                    border: '1px solid rgba(0,0,0,.07)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    gap: 8 }}>
                    <Package size={40} color="#C8C4BE" />
                    <span style={{ fontSize: 10, color: '#C8C4BE', fontWeight: 600 }}>No image</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 12 }}>
                  <div>
                    {product.brand && (
                      <div style={{ fontSize: 11, fontWeight: 800, color: '#C17B2F',
                        letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 6 }}>
                        {product.brand}
                      </div>
                    )}
                    <h1 style={{ fontSize: 'clamp(24px,3vw,36px)', fontWeight: 900,
                      letterSpacing: '-1.5px', color: '#0D0D0D', lineHeight: 1.05, marginBottom: 10 }}>
                      {product.name}
                    </h1>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                      {product.category && (
                        <span className="tag-pill" style={{ background:'rgba(43,91,224,.07)', color:'#2B5BE0', borderColor:'rgba(43,91,224,.15)' }}>
                          <Tag size={10} />{product.category}
                        </span>
                      )}
                      {product.is_organic && <span className="tag-pill" style={{ background:'rgba(26,107,60,.07)', color:'#1A6B3C', borderColor:'rgba(26,107,60,.15)' }}><Leaf size={10}/>Organic</span>}
                      {product.is_vegan   && <span className="tag-pill" style={{ background:'rgba(26,107,60,.07)', color:'#1A6B3C', borderColor:'rgba(26,107,60,.15)' }}>🌱 Vegan</span>}
                      {product.is_halal   && <span className="tag-pill" style={{ background:'rgba(26,107,60,.07)', color:'#1A6B3C', borderColor:'rgba(26,107,60,.15)' }}>☪️ Halal</span>}
                      {product.is_kosher  && <span className="tag-pill" style={{ background:'rgba(43,91,224,.07)', color:'#2B5BE0', borderColor:'rgba(43,91,224,.15)' }}>✡️ Kosher</span>}
                      {(product as any).is_gluten_free && <span className="tag-pill" style={{ background:'rgba(193,123,47,.08)', color:'#C17B2F', borderColor:'rgba(193,123,47,.15)' }}><Wheat size={10}/>GF</span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                    <div style={{
                      width: 64, height: 64, borderRadius: '50%', flexShrink: 0,
                      border: `3px solid ${trustColor}30`,
                      background: `${trustColor}08`,
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <div style={{ fontSize: 20, fontWeight: 900, color: trustColor, letterSpacing: '-1px', lineHeight: 1 }}>
                        {trust_score.total}
                      </div>
                      <div style={{ fontSize: 8, fontWeight: 700, color: trustColor, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                        Trust
                      </div>
                    </div>
                    {user && <AddToFavouritesButton productId={id} initialFavourited={isFavourited} />}
                  </div>
                </div>

                {product.description && (
                  <p style={{ fontSize: 14, color: '#666', lineHeight: 1.65, marginBottom: 16, maxWidth: 520 }}>
                    {product.description}
                  </p>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px,1fr))', gap: 10 }}>
                  <div className="info-chip">
                    <div className="chip-label">Barcode</div>
                    <div className="chip-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{product.barcode}</div>
                  </div>
                  {product.origin_country && (
                    <div className="info-chip">
                      <div className="chip-label"><MapPin size={9}/>Origin</div>
                      <div className="chip-value">{countryName(product.origin_country)}</div>
                    </div>
                  )}
                  {product.manufacturing_country && (
                    <div className="info-chip">
                      <div className="chip-label"><Factory size={9}/>Made in</div>
                      <div className="chip-value">{countryName(product.manufacturing_country)}</div>
                    </div>
                  )}
                  {(product.weight || product.volume) && (
                    <div className="info-chip">
                      <div className="chip-label"><Scale size={9}/>Size</div>
                      <div className="chip-value">
                        {product.weight  && `${product.weight}${product.weight_unit || 'g'}`}
                        {product.weight  && product.volume && ' / '}
                        {product.volume  && `${product.volume}${product.volume_unit || 'ml'}`}
                      </div>
                    </div>
                  )}
                  {product.price_range && (
                    <div className="info-chip">
                      <div className="chip-label">Price range</div>
                      <div className="chip-value">{product.price_range}</div>
                    </div>
                  )}
                  {product.shelf_life_days && (
                    <div className="info-chip">
                      <div className="chip-label"><Calendar size={9}/>Shelf life</div>
                      <div className="chip-value">{product.shelf_life_days}d</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── SUPPLY CHAIN MAP ─────────────────────────────────────── */}
          {supplyChainRoute.length >= 2 && (
            <div className="fu fu2">
              <SupplyChainMap
                waypoints={supplyChainRoute}
                productName={product.name}
                userCountry={userCountryDisplay}
              />
            </div>
          )}

          {/* ── TRUST + COUNTERFEIT ──────────────────────────────────── */}
          <div className="fu fu3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <TrustScoreDisplay   scoreData={trust_score} />
            <CounterfeitRiskBadge assessment={counterfeit} />
          </div>

          {/* ── ANALYSIS ─────────────────────────────────────────────── */}
          <div className="fu fu3"><AnalysisSection analysis={analysis} /></div>

          {/* ── SAFETY ───────────────────────────────────────────────── */}
          <div className="fu fu4"><SafetySection safety={safety} /></div>

          {/* ── INGREDIENTS ──────────────────────────────────────────── */}
          {product.ingredients && product.ingredients.length > 0 && (
            <div className="section-card fu fu4">
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0D0D0D', marginBottom: 16,
                display: 'flex', alignItems: 'center', gap: 8 }}>
                <Info size={16} color="#2B5BE0" /> Ingredients
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {product.ingredients.map((ing: string, i: number) => (
                  <span key={i} style={{ padding: '6px 12px', borderRadius: 100,
                    background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)',
                    fontSize: 13, color: '#555', fontWeight: 500 }}>{ing}</span>
                ))}
              </div>
            </div>
          )}

          {/* ── ALLERGENS ────────────────────────────────────────────── */}
          {product.allergens && product.allergens.length > 0 && (
            <div className="section-card fu fu4">
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0D0D0D', marginBottom: 14,
                display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} color="#C43B3B" /> Allergen Warnings
              </h2>
              <div style={{ padding: 16, borderRadius: 16, background: 'rgba(196,59,59,.05)',
                border: '1px solid rgba(196,59,59,.15)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {product.allergens.map((a: string, i: number) => (
                  <span key={i} style={{ padding: '6px 12px', borderRadius: 100,
                    background: 'rgba(196,59,59,.09)', border: '1px solid rgba(196,59,59,.18)',
                    fontSize: 12, color: '#B83232', fontWeight: 700 }}>⚠️ {a}</span>
                ))}
              </div>
            </div>
          )}

          {/* ── CERTIFICATIONS ───────────────────────────────────────── */}
          {product.certifications && product.certifications.length > 0 && (
            <div className="section-card fu fu4">
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0D0D0D', marginBottom: 14,
                display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={16} color="#C17B2F" /> Certifications
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {product.certifications.map((c: string, i: number) => (
                  <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '7px 14px', borderRadius: 100,
                    background: 'rgba(193,123,47,.08)', border: '1px solid rgba(193,123,47,.18)',
                    fontSize: 12, color: '#C17B2F', fontWeight: 700 }}>
                    <CheckCircle size={12} />{c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ── INSTRUCTIONS ─────────────────────────────────────────── */}
          {(product.storage_instructions || product.usage_instructions) && (
            <div className="section-card fu fu4">
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0D0D0D', marginBottom: 16,
                display: 'flex', alignItems: 'center', gap: 8 }}>
                <Thermometer size={16} color="#2B5BE0" /> Instructions
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {product.storage_instructions && (
                  <div style={{ padding: '14px 16px', borderRadius: 14,
                    background: 'rgba(43,91,224,.05)', border: '1px solid rgba(43,91,224,.1)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#2B5BE0', marginBottom: 5 }}>Storage</div>
                    <div style={{ fontSize: 13, color: '#555', lineHeight: 1.6 }}>{product.storage_instructions}</div>
                  </div>
                )}
                {product.usage_instructions && (
                  <div style={{ padding: '14px 16px', borderRadius: 14,
                    background: 'rgba(0,0,0,.03)', border: '1px solid rgba(0,0,0,.07)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#555', marginBottom: 5 }}>Usage</div>
                    <div style={{ fontSize: 13, color: '#555', lineHeight: 1.6 }}>{product.usage_instructions}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── WARNINGS ─────────────────────────────────────────────── */}
          {(product.warnings || product.age_restriction) && (
            <div className="fu fu4" style={{ padding: '20px 24px', borderRadius: 20, marginBottom: 20,
              background: 'rgba(193,123,47,.06)', border: '1px solid rgba(193,123,47,.18)' }}>
              <h2 style={{ fontSize: 15, fontWeight: 800, color: '#C17B2F', marginBottom: 10,
                display: 'flex', alignItems: 'center', gap: 7 }}>
                <AlertTriangle size={15} /> Warnings
              </h2>
              {product.warnings && <p style={{ fontSize: 13, color: '#7A5520', lineHeight: 1.65 }}>{product.warnings}</p>}
              {product.age_restriction && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10,
                  padding: '6px 14px', borderRadius: 100,
                  background: 'rgba(193,123,47,.12)', border: '1px solid rgba(193,123,47,.22)',
                  fontSize: 12, fontWeight: 700, color: '#C17B2F' }}>
                  Age {product.age_restriction}+ only
                </div>
              )}
            </div>
          )}

          {/* ── ALTERNATIVES ─────────────────────────────────────────── */}
          {alternatives.length > 0 && (
            <div className="fu fu5"><AlternativesSection alternatives={alternatives} /></div>
          )}

          {/* ── DATA SOURCE ──────────────────────────────────────────── */}
          {product.external_source && (
            <div style={{ padding: '12px 18px', borderRadius: 14, marginBottom: 20,
              background: 'rgba(0,0,0,.03)', border: '1px solid rgba(0,0,0,.07)',
              fontSize: 12, color: '#888' }}>
              Data source: <strong style={{ color: '#555' }}>{product.external_source}</strong>
              {product.external_url && (
                <> · <a href={product.external_url} target="_blank" rel="noopener noreferrer"
                  style={{ color: '#2B5BE0', textDecoration: 'none', fontWeight: 600 }}>View source ↗</a></>
              )}
            </div>
          )}

          {/* ── DISCLAIMER ───────────────────────────────────────────── */}
          <div style={{ padding: '20px 24px', borderRadius: 20,
            background: 'rgba(193,123,47,.05)', border: '1px solid rgba(193,123,47,.18)' }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: '#C17B2F', marginBottom: 10,
              display: 'flex', alignItems: 'center', gap: 7 }}>
              <AlertTriangle size={14} /> Disclaimer
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {[
                ['Informational only', 'Generated from available data and statistical models.'],
                ['Not medical advice', 'Consult professionals for health or legal decisions.'],
                ['Verify independently', 'Always check product authenticity through official channels.'],
              ].map(([title, desc]) => (
                <p key={title} style={{ fontSize: 12, color: '#7A5520', lineHeight: 1.65 }}>
                  <strong>{title}:</strong> {desc}
                </p>
              ))}
            </div>
          </div>

          {/* ── BOTTOM NAV ───────────────────────────────────────────── */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}>
            <Link href="/search" style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '12px 24px', borderRadius: 100,
              border: '1.5px solid rgba(0,0,0,.12)', background: 'white',
              color: '#555', fontSize: 13, fontWeight: 700, textDecoration: 'none',
            }}><Search size={14}/> More Products</Link>
            <Link href="/scan" style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '12px 24px', borderRadius: 100,
              background: '#0D0D0D', color: 'white', fontSize: 13, fontWeight: 700, textDecoration: 'none',
            }}><Scan size={14}/> Scan Another</Link>
          </div>

        </main>
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: product } = await supabase.from('products').select('name, brand').eq('id', id).single()
  return {
    title: product ? `${product.name}${product.brand ? ` by ${product.brand}` : ''} | ProdX` : 'Product | ProdX',
    description: 'Full product intelligence — trust score, supply chain route, safety & counterfeit analysis.',
  }
}