// FILE: src/components/product/alternatives-section.tsx
import Link from 'next/link'
import { ArrowRight, Package } from 'lucide-react'

interface Alternative {
  id: string; reason: string; score_improvement: number
  alternative_product: { id: string; name: string; brand: string|null; image_url: string|null; barcode: string }
}

export function AlternativesSection({ alternatives }: { alternatives: Alternative[] }) {
  if (!alternatives?.length) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
      {alternatives.map(alt => (
        <Link key={alt.id} href={`/products/${alt.alternative_product.id}`}
          style={{ display: 'block', textDecoration: 'none', padding: '14px 16px', borderRadius: 14, background: '#faf8f5', border: '1px solid #e8e3db', transition: 'all .15s', color: 'inherit' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#c9c2b8'; e.currentTarget.style.background = '#fff' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#e8e3db'; e.currentTarget.style.background = '#faf8f5' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ width: 48, height: 48, borderRadius: 10, background: '#f0ece6', border: '1px solid #e8e3db', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
              {alt.alternative_product.image_url
                ? <img src={alt.alternative_product.image_url} alt={alt.alternative_product.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}/>
                : <Package size={18} color="#c9c2b8"/>
              }
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1a1a', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alt.alternative_product.name}</div>
              {alt.alternative_product.brand && <div style={{ fontSize: 11, color: '#9a8f82', marginBottom: 5 }}>{alt.alternative_product.brand}</div>}
              {alt.score_improvement > 0 && <span style={{ padding: '2px 8px', borderRadius: 100, background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: 10, fontWeight: 700, color: '#15803d' }}>+{alt.score_improvement} score</span>}
            </div>
            <ArrowRight size={13} color="#c9c2b8" style={{ flexShrink: 0, marginTop: 2 }}/>
          </div>
          {alt.reason && <div style={{ fontSize: 11, color: '#9a8f82', marginTop: 8, lineHeight: 1.5 }}>{alt.reason}</div>}
        </Link>
      ))}
    </div>
  )
}