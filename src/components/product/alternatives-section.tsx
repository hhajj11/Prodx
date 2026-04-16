// FILE: src/components/product/alternatives-section.tsx



import Link from 'next/link'
import {
  ArrowRight,
  Package,
  Sparkles,
  TrendingUp,
  Search,
  Scan,
  Info,
  Award,
  ShieldCheck,
  Leaf,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────

interface AlternativeProduct {
  id: string
  name: string
  brand: string | null
  image_url: string | null
  barcode: string
  trust_score?: number | null
  nutriscore_grade?: string | null
  is_organic?: boolean
}

interface Alternative {
  id: string
  reason: string
  score_improvement: number
  alternative_product: AlternativeProduct
}

interface AlternativesSectionProps {
  alternatives: Alternative[]
  productCategory?: string | null
  productName?: string
  hasUserHistory?: boolean
}

// ── Reason → icon + color mapping ──────────────────────────────────────────

function getReasonMeta(reason: string): { icon: React.ReactNode; color: string; bg: string; border: string } {
  const r = reason.toLowerCase()
  if (r.includes('score') || r.includes('trust') || r.includes('rated')) {
    return { icon: <Award size={10} />, color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', border: 'rgba(26,107,60,.18)' }
  }
  if (r.includes('organic') || r.includes('natural') || r.includes('bio') || r.includes('eco')) {
    return { icon: <Leaf size={10} />, color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', border: 'rgba(26,107,60,.18)' }
  }
  if (r.includes('safer') || r.includes('safety') || r.includes('fewer') || r.includes('less')) {
    return { icon: <ShieldCheck size={10} />, color: '#2B5BE0', bg: 'rgba(43,91,224,.08)', border: 'rgba(43,91,224,.18)' }
  }
  if (r.includes('trend') || r.includes('popular')) {
    return { icon: <TrendingUp size={10} />, color: '#C17B2F', bg: 'rgba(193,123,47,.08)', border: 'rgba(193,123,47,.18)' }
  }
  return { icon: <Sparkles size={10} />, color: '#6b6059', bg: 'rgba(0,0,0,.04)', border: 'rgba(0,0,0,.08)' }
}

// ── Main component ─────────────────────────────────────────────────────────

export function AlternativesSection({
  alternatives,
  productCategory,
  productName,
  hasUserHistory = false,
}: AlternativesSectionProps) {
  const hasAlternatives = alternatives && alternatives.length > 0

  // ── HEADER ──────────────────────────────────────────────────────────────
  const header = (
    <div style={{ marginBottom: 18 }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 100,
          background: 'rgba(193,123,47,.08)',
          border: '1px solid rgba(193,123,47,.18)',
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: '.08em',
          textTransform: 'uppercase',
          color: '#C17B2F',
          marginBottom: 8,
        }}
      >
        <Sparkles size={10} /> Better Alternatives
      </div>
      <h3
        style={{
          fontSize: 19,
          fontWeight: 900,
          letterSpacing: '-0.5px',
          color: '#0D0D0D',
          margin: 0,
        }}
      >
        {hasAlternatives ? 'You might prefer these' : 'No direct alternatives yet'}
      </h3>
      <p
        style={{
          fontSize: 12.5,
          color: '#9a8f82',
          margin: '4px 0 0',
          lineHeight: 1.55,
          maxWidth: 540,
        }}
      >
        {hasAlternatives ? (
          <>
            Ranked by trust score, health profile fit, and category match
            {productName ? ` against ${productName}` : ''}.
          </>
        ) : (
          'Alternatives appear here when we find safer, healthier, or more ethical products in the same category. Here are some ways to keep exploring.'
        )}
      </p>
    </div>
  )

  // ── EMPTY STATE ─────────────────────────────────────────────────────────
  if (!hasAlternatives) {
    return (
      <div>
        {header}
        <EmptyState productCategory={productCategory} hasUserHistory={hasUserHistory} />
        <RecommendationLogicNote />
      </div>
    )
  }

  // ── GRID ────────────────────────────────────────────────────────────────
  return (
    <div>
      {header}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 14,
        }}
      >
        {alternatives.map((alt) => (
          <AlternativeCard key={alt.id} alt={alt} />
        ))}
      </div>
      <RecommendationLogicNote />
    </div>
  )
}

// ── Individual alternative card ────────────────────────────────────────────

function AlternativeCard({ alt }: { alt: Alternative }) {
  const p = alt.alternative_product
  const reasonMeta = getReasonMeta(alt.reason)
  const trust = p.trust_score
  const hasTrust = typeof trust === 'number'

  return (
    <Link
      href={`/products/${p.id}`}
      style={{
        display: 'block',
        textDecoration: 'none',
        color: 'inherit',
        padding: 16,
        borderRadius: 16,
        background: 'white',
        border: '1px solid rgba(0,0,0,.06)',
        boxShadow: '0 1px 3px rgba(0,0,0,.03)',
        transition: 'all .2s cubic-bezier(.34,1.15,.64,1)',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget
        el.style.borderColor = 'rgba(193,123,47,.22)'
        el.style.boxShadow = '0 12px 28px -12px rgba(0,0,0,.14), 0 2px 6px rgba(0,0,0,.04)'
        el.style.transform = 'translateY(-3px)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget
        el.style.borderColor = 'rgba(0,0,0,.06)'
        el.style.boxShadow = '0 1px 3px rgba(0,0,0,.03)'
        el.style.transform = 'translateY(0)'
      }}
    >
      {/* Top row: image + text */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 12,
            background: 'linear-gradient(145deg,#FAF7F2 0%,#F0EBE2 100%)',
            border: '1px solid rgba(0,0,0,.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          {p.image_url ? (
            <img
              src={p.image_url}
              alt={p.name}
              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 6 }}
            />
          ) : (
            <Package size={22} color="#D4CFC8" />
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {p.brand && (
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 800,
                color: '#9a8f82',
                letterSpacing: '.08em',
                textTransform: 'uppercase',
                marginBottom: 3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {p.brand}
            </div>
          )}
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 800,
              color: '#0D0D0D',
              lineHeight: 1.3,
              letterSpacing: '-0.2px',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {p.name}
          </div>
        </div>
      </div>

      {/* Reason chip */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '4px 10px',
          borderRadius: 100,
          background: reasonMeta.bg,
          border: `1px solid ${reasonMeta.border}`,
          color: reasonMeta.color,
          fontSize: 10.5,
          fontWeight: 700,
          marginBottom: 10,
          maxWidth: '100%',
        }}
      >
        {reasonMeta.icon}
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {alt.reason}
        </span>
      </div>

      {/* Footer: trust + score improvement + CTA */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTop: '1px solid rgba(0,0,0,.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasTrust && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background:
                    trust! >= 75 ? '#1A6B3C' : trust! >= 50 ? '#C17B2F' : '#C43B3B',
                }}
              />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#0D0D0D' }}>
                {trust}
              </span>
              <span style={{ fontSize: 9, fontWeight: 600, color: '#C8C4BE' }}>
                /100
              </span>
            </div>
          )}

          {alt.score_improvement > 0 && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: '#1A6B3C',
                background: 'rgba(26,107,60,.08)',
                padding: '2px 7px',
                borderRadius: 100,
                letterSpacing: '.02em',
              }}
            >
              +{alt.score_improvement}
            </span>
          )}
        </div>

        <ArrowRight size={13} color="#C17B2F" />
      </div>
    </Link>
  )
}

// ── Empty state ────────────────────────────────────────────────────────────

function EmptyState({
  productCategory,
  hasUserHistory,
}: {
  productCategory?: string | null
  hasUserHistory: boolean
}) {
  return (
    <div
      style={{
        padding: '32px 28px',
        borderRadius: 18,
        background: 'linear-gradient(145deg,#FAF7F2 0%,#F0EBE2 100%)',
        border: '1px solid rgba(0,0,0,.06)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 16,
          marginBottom: 22,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'white',
            border: '1px solid rgba(0,0,0,.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 2px 6px rgba(0,0,0,.04)',
          }}
        >
          <Sparkles size={20} color="#C17B2F" />
        </div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0D0D0D', marginBottom: 4 }}>
            We couldn&apos;t find a better alternative in our database
          </div>
          <div style={{ fontSize: 12.5, color: '#6b6059', lineHeight: 1.55 }}>
            {hasUserHistory
              ? "Based on your scan history, none of the products we've seen beat this one on health, ethics, or trust metrics."
              : "Recommendations improve as more people scan products. In the meantime, here are a few ways to explore."}
          </div>
        </div>
      </div>

      {/* Fallback action cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 10,
        }}
      >
        {productCategory && (
          <FallbackCard
            href={`/search?q=${encodeURIComponent(productCategory)}`}
            icon={<Package size={15} color="#2B5BE0" />}
            title={`Browse ${productCategory}`}
            subtitle="Same category"
            accent="#2B5BE0"
          />
        )}
        <FallbackCard
          href="/search"
          icon={<Search size={15} color="#C17B2F" />}
          title="Search products"
          subtitle="By name or brand"
          accent="#C17B2F"
        />
        <FallbackCard
          href="/scan"
          icon={<Scan size={15} color="#1A6B3C" />}
          title="Scan another"
          subtitle="Compare directly"
          accent="#1A6B3C"
        />
      </div>
    </div>
  )
}

function FallbackCard({
  href,
  icon,
  title,
  subtitle,
  accent,
}: {
  href: string
  icon: React.ReactNode
  title: string
  subtitle: string
  accent: string
}) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 14px',
        borderRadius: 12,
        background: 'white',
        border: '1px solid rgba(0,0,0,.06)',
        textDecoration: 'none',
        color: 'inherit',
        transition: 'all .18s',
        boxShadow: '0 1px 2px rgba(0,0,0,.02)',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget
        el.style.borderColor = `${accent}40`
        el.style.transform = 'translateY(-1px)'
        el.style.boxShadow = `0 6px 14px -6px ${accent}30`
      }}
      onMouseLeave={e => {
        const el = e.currentTarget
        el.style.borderColor = 'rgba(0,0,0,.06)'
        el.style.transform = 'translateY(0)'
        el.style.boxShadow = '0 1px 2px rgba(0,0,0,.02)'
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          background: `${accent}12`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 800,
            color: '#0D0D0D',
            letterSpacing: '-0.1px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 10.5, color: '#9a8f82', marginTop: 1 }}>{subtitle}</div>
      </div>
      <ArrowRight size={12} color={accent} />
    </Link>
  )
}

// ── Logic explanation note ─────────────────────────────────────────────────

function RecommendationLogicNote() {
  return (
    <details
      style={{
        marginTop: 18,
        padding: '10px 14px',
        borderRadius: 12,
        background: 'rgba(0,0,0,.025)',
        border: '1px solid rgba(0,0,0,.05)',
        fontSize: 11.5,
        cursor: 'pointer',
      }}
    >
      <summary
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontWeight: 700,
          color: '#6b6059',
          listStyle: 'none',
          outline: 'none',
        }}
      >
        <Info size={12} color="#9a8f82" />
        How are recommendations chosen?
      </summary>
      <div
        style={{
          marginTop: 8,
          paddingTop: 8,
          borderTop: '1px solid rgba(0,0,0,.05)',
          color: '#6b6059',
          lineHeight: 1.6,
        }}
      >
        We rank alternatives by combining four signals:
        <ul style={{ margin: '6px 0 0 16px', padding: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <li>
            <strong style={{ color: '#0D0D0D' }}>Same category</strong> — we only
            suggest products that serve the same purpose.
          </li>
          <li>
            <strong style={{ color: '#0D0D0D' }}>Higher trust score</strong> —
            the alternative must beat the current product on our 0–100 scale.
          </li>
          <li>
            <strong style={{ color: '#0D0D0D' }}>Profile fit</strong> — we
            filter out anything that conflicts with your allergies or diet
            preferences.
          </li>
          <li>
            <strong style={{ color: '#0D0D0D' }}>Data confidence</strong> —
            products with verified origin and nutrition rank above estimated
            ones.
          </li>
        </ul>
      </div>
    </details>
  )
}