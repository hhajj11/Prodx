// FILE: src/app/(app)/dashboard/page.tsx
'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/components/providers/auth-provider'
import {
  getScanHistory, getSearchHistory, getFavourites, getUserInsights,
  clearSearchHistory, removeFavourite,
  type ScanHistoryEntry, type SearchHistoryEntry, type FavouriteEntry, type UserInsights,
} from '@/lib/supabase/queries/history'
import { getHealthProfile, getActiveAllergies, getActiveDiets, getActiveGoals, type UserHealthProfile } from '@/lib/supabase/queries/user-profile'
import {
  Package, Search, Heart, TrendingUp, Clock, Trash2, ExternalLink,
  BarChart3, Shield, CheckCircle, User, Settings,
  ChevronRight, Sparkles, ScanLine, X, Activity,
} from 'lucide-react'

type Tab = 'overview' | 'scans' | 'searches' | 'favourites'

export default function DashboardPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('overview')
  const [scans, setScans] = useState<ScanHistoryEntry[]>([])
  const [searches, setSearches] = useState<SearchHistoryEntry[]>([])
  const [favourites, setFavourites] = useState<FavouriteEntry[]>([])
  const [insights, setInsights] = useState<UserInsights | null>(null)
  const [profile, setProfile] = useState<UserHealthProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [s, sr, f, i, p] = await Promise.all([
        getScanHistory(user.id),
        getSearchHistory(user.id),
        getFavourites(user.id),
        getUserInsights(user.id),
        getHealthProfile(user.id),
      ])
      setScans(s)
      setSearches(sr)
      setFavourites(f)
      setInsights(i)
      setProfile(p)
    } catch (err) {
      console.error('[dashboard] load error', err)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { loadData() }, [loadData])

  const handleClearSearches = async () => {
    if (!user || !confirm('Clear all search history?')) return
    await clearSearchHistory(user.id)
    setSearches([])
  }

  const handleRemoveFavourite = async (productId: string) => {
    if (!user) return
    await removeFavourite(user.id, productId)
    setFavourites(prev => prev.filter(f => f.product_id !== productId))
  }

  // ── Gate states ─────────────────────────────────────────────────
  if (!user) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <User size={48} color="#c9c2b8" />
          <h2 style={styles.emptyTitle}>Sign in to access your dashboard</h2>
          <p style={styles.emptyText}>Track your scans, save favourites, and get personalized insights.</p>
          <Link href="/auth/login" style={styles.primaryBtn}>Sign In</Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingWrap}>
          <div style={styles.spinner} />
          <p style={{ color: '#9a8f82', fontSize: 14 }}>Loading your dashboard...</p>
        </div>
        <style>{`@keyframes dspin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  const greetName = user.email?.split('@')[0] ?? 'there'

  return (
    <div style={styles.container}>
      {/* ── Hero header ──────────────────────────────────── */}
      <section style={styles.hero}>
        <div style={styles.heroLabel}>
          <span style={styles.heroLabelDot} /> DASHBOARD
        </div>
        <h1 style={styles.title}>
          Welcome back, <span style={styles.titleAccent}>{greetName}</span>
        </h1>
        <p style={styles.subtitle}>
          Your product intelligence hub — everything you&apos;ve scanned, searched, and saved in one place.
        </p>
        <div style={styles.heroActions}>
          <Link href="/scan" style={styles.scanBtn}>
            <ScanLine size={15} /> Scan a product
          </Link>
          <Link href="/profile/health" style={styles.profileBtn}>
            <Settings size={14} /> Health profile
          </Link>
        </div>
      </section>

      {/* ── KPI strip ────────────────────────────────────── */}
      <section style={styles.kpiGrid}>
        <KpiCard
          icon={<ScanLine size={18} />}
          iconBg="linear-gradient(135deg, #7C3AED, #4F46E5)"
          label="Total scans"
          value={insights?.totalScans ?? 0}
          hint="all-time"
        />
        <KpiCard
          icon={<Heart size={18} />}
          iconBg="linear-gradient(135deg, #E11D48, #be123c)"
          label="Favourites"
          value={insights?.totalFavourites ?? 0}
          hint="saved products"
        />
        <KpiCard
          icon={<Clock size={18} />}
          iconBg="linear-gradient(135deg, #C17B2F, #92400e)"
          label="This week"
          value={insights?.recentScans ?? 0}
          hint="last 7 days"
        />
        <KpiCard
          icon={<Shield size={18} />}
          iconBg="linear-gradient(135deg, #1A6B3C, #14532d)"
          label="Avg trust"
          value={insights?.averageTrustScore ? `${insights.averageTrustScore}` : '—'}
          hint={insights?.averageTrustScore ? 'out of 100' : 'no data yet'}
        />
      </section>

      {/* ── Tabs ─────────────────────────────────────────── */}
      <div style={styles.tabs}>
        {([
          { key: 'overview',   label: 'Overview',    icon: <BarChart3 size={14} /> },
          { key: 'scans',      label: `Scans`,       icon: <ScanLine size={14} />,  count: scans.length },
          { key: 'searches',   label: `Searches`,    icon: <Search size={14} />,    count: searches.length },
          { key: 'favourites', label: `Favourites`,  icon: <Heart size={14} />,     count: favourites.length },
        ] as const).map(t => {
          const active = tab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{ ...styles.tab, ...(active ? styles.tabActive : {}) }}
            >
              {t.icon} {t.label}
              {'count' in t && t.count !== undefined && (
                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '1px 7px',
                  borderRadius: 100,
                  background: active ? 'rgba(0,0,0,.08)' : 'rgba(0,0,0,.05)',
                  color: active ? '#0D0D0D' : '#9a8f82',
                  marginLeft: 2,
                }}>
                  {t.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Tab content ──────────────────────────────────── */}
      {tab === 'overview' && (
        <OverviewTab insights={insights} profile={profile} scans={scans} favourites={favourites} />
      )}
      {tab === 'scans' && (
        <ScansTab scans={scans} />
      )}
      {tab === 'searches' && (
        <SearchesTab searches={searches} onClear={handleClearSearches} />
      )}
      {tab === 'favourites' && (
        <FavouritesTab favourites={favourites} onRemove={handleRemoveFavourite} />
      )}
    </div>
  )
}

// ── Overview Tab ──────────────────────────────────────────────────────────

function OverviewTab({ insights, profile, scans, favourites }: {
  insights: UserInsights | null
  profile: UserHealthProfile | null
  scans: ScanHistoryEntry[]
  favourites: FavouriteEntry[]
}) {
  const hasAnyContent =
    (insights?.patterns.length ?? 0) > 0 ||
    (insights?.topCategories.length ?? 0) > 0 ||
    scans.length > 0 ||
    profile?.health_completed

  if (!hasAnyContent) {
    return (
      <div style={styles.emptyState}>
        <ScanLine size={40} color="#c9c2b8" />
        <h3 style={styles.emptyTitle}>No scans yet</h3>
        <p style={styles.emptyText}>Start scanning products to build your intelligence dashboard</p>
        <Link href="/scan" style={styles.primaryBtn}>Scan a Product</Link>
      </div>
    )
  }

  return (
    <div style={styles.overviewGrid}>
      {/* ── Left column ────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
        {insights && insights.patterns.length > 0 && (
          <section style={styles.card}>
            <header style={styles.cardHeader}>
              <div style={{ ...styles.cardIcon, background: 'rgba(193,123,47,.08)', color: '#C17B2F' }}>
                <Sparkles size={14} />
              </div>
              <div>
                <div style={styles.cardTitle}>Your patterns</div>
                <div style={styles.cardSub}>Insights from your scan history</div>
              </div>
            </header>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {insights.patterns.map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, fontSize: 13.5, color: '#4a4540', lineHeight: 1.55 }}>
                  <Activity size={14} color="#C17B2F" style={{ flexShrink: 0, marginTop: 3 }} />
                  {p}
                </div>
              ))}
            </div>
          </section>
        )}

        {scans.length > 0 && (
          <section style={styles.card}>
            <header style={styles.cardHeader}>
              <div style={{ ...styles.cardIcon, background: 'rgba(0,0,0,.05)', color: '#0D0D0D' }}>
                <Clock size={14} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={styles.cardTitle}>Recent scans</div>
                <div style={styles.cardSub}>Your last {Math.min(scans.length, 5)} products</div>
              </div>
            </header>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {scans.slice(0, 5).map(scan => (
                <ScanRow key={scan.id} scan={scan} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── Right column ───────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
        {profile?.health_completed && (
          <section style={styles.card}>
            <header style={styles.cardHeader}>
              <div style={{ ...styles.cardIcon, background: 'rgba(124,58,237,.08)', color: '#7C3AED' }}>
                <User size={14} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={styles.cardTitle}>Health profile</div>
                <div style={styles.cardSub}>Used for personalized verdicts</div>
              </div>
              <CheckCircle size={14} color="#1A6B3C" />
            </header>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {profile.has_diabetes && <Tag label="Diabetes" color="#b91c1c" />}
              {profile.has_hypertension && <Tag label="Hypertension" color="#b91c1c" />}
              {profile.has_heart_disease && <Tag label="Heart Disease" color="#b91c1c" />}
              {profile.is_pregnant && <Tag label="Pregnant" color="#b45309" />}
              {getActiveAllergies(profile).map(a => <Tag key={a} label={`Allergy: ${a}`} color="#b45309" />)}
              {getActiveDiets(profile).map(d => <Tag key={d} label={d} color="#166534" />)}
              {getActiveGoals(profile).map(g => <Tag key={g} label={g} color="#1d4ed8" />)}
              {profile.age && <Tag label={`Age: ${profile.age}`} color="#6b6059" />}
            </div>
            <Link href="/profile/health" style={styles.cardLink}>
              Edit profile <ChevronRight size={12} />
            </Link>
          </section>
        )}

        {insights && insights.topCategories.length > 0 && (
          <section style={styles.card}>
            <header style={styles.cardHeader}>
              <div style={{ ...styles.cardIcon, background: 'rgba(26,107,60,.08)', color: '#1A6B3C' }}>
                <TrendingUp size={14} />
              </div>
              <div>
                <div style={styles.cardTitle}>Top categories</div>
                <div style={styles.cardSub}>What you scan most</div>
              </div>
            </header>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {insights.topCategories.map((cat, i) => {
                const max = insights.topCategories[0]?.count || 1
                const pct = Math.round((cat.count / max) * 100)
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: '#4a4540', fontWeight: 600 }}>{cat.category}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#9a8f82' }}>{cat.count} scans</span>
                    </div>
                    <div style={{ height: 4, borderRadius: 100, background: 'rgba(0,0,0,.05)', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #1A6B3C, #14532d)',
                        borderRadius: 100,
                        transition: 'width .7s cubic-bezier(.4,0,.2,1)',
                      }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {favourites.length > 0 && (
          <section style={styles.card}>
            <header style={styles.cardHeader}>
              <div style={{ ...styles.cardIcon, background: 'rgba(225,29,72,.08)', color: '#E11D48' }}>
                <Heart size={14} />
              </div>
              <div>
                <div style={styles.cardTitle}>Quick access</div>
                <div style={styles.cardSub}>{favourites.length} saved {favourites.length === 1 ? 'product' : 'products'}</div>
              </div>
            </header>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {favourites.slice(0, 4).map(fav => (
                <Link key={fav.id} href={`/products/${fav.product_id}`} style={styles.miniFav}>
                  <div style={styles.miniFavImg}>
                    {fav.product?.image_url
                      ? <img src={fav.product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 3 }} />
                      : <Package size={14} color="#c9c2b8" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {fav.product?.name ?? 'Unknown'}
                    </div>
                    {fav.product?.brand && (
                      <div style={{ fontSize: 10.5, color: '#9a8f82' }}>{fav.product.brand}</div>
                    )}
                  </div>
                  <ChevronRight size={12} color="#c9c2b8" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

// ── Scans Tab ─────────────────────────────────────────────────────────────

function ScansTab({ scans }: { scans: ScanHistoryEntry[] }) {
  if (scans.length === 0) {
    return (
      <div style={styles.emptyState}>
        <ScanLine size={40} color="#c9c2b8" />
        <h3 style={styles.emptyTitle}>No scan history</h3>
        <Link href="/scan" style={styles.primaryBtn}>Scan a Product</Link>
      </div>
    )
  }

  return (
    <section style={styles.card}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {scans.map(scan => <ScanRow key={scan.id} scan={scan} />)}
      </div>
    </section>
  )
}

// ── Searches Tab ──────────────────────────────────────────────────────────

function SearchesTab({ searches, onClear }: { searches: SearchHistoryEntry[]; onClear: () => void }) {
  if (searches.length === 0) {
    return (
      <div style={styles.emptyState}>
        <Search size={40} color="#c9c2b8" />
        <h3 style={styles.emptyTitle}>No search history</h3>
        <Link href="/search" style={styles.primaryBtn}>Search Products</Link>
      </div>
    )
  }

  return (
    <section style={styles.card}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button onClick={onClear} style={styles.clearBtn}>
          <Trash2 size={12} /> Clear all
        </button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {searches.map(s => (
          <Link
            key={s.id}
            href={`/search?q=${encodeURIComponent(s.query)}`}
            style={styles.searchRow}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
              <Search size={14} color="#9a8f82" />
              <span style={{ fontSize: 13, color: '#4a4540', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.query}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
              <span style={{ fontSize: 11, color: '#c9c2b8' }}>{s.results_count} results</span>
              <span style={{ fontSize: 11, color: '#c9c2b8' }}>{new Date(s.searched_at).toLocaleDateString()}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

// ── Favourites Tab ────────────────────────────────────────────────────────

function FavouritesTab({ favourites, onRemove }: { favourites: FavouriteEntry[]; onRemove: (id: string) => void }) {
  if (favourites.length === 0) {
    return (
      <div style={styles.emptyState}>
        <Heart size={40} color="#c9c2b8" />
        <h3 style={styles.emptyTitle}>No favourites yet</h3>
        <p style={styles.emptyText}>Save products you want to track</p>
        <Link href="/search" style={styles.primaryBtn}>Find Products</Link>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
      {favourites.map(fav => (
        <div key={fav.id} style={styles.favCard}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={styles.favImg}>
              {fav.product?.image_url
                ? <img src={fav.product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }} />
                : <Package size={20} color="#c9c2b8" />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {fav.product?.name ?? 'Unknown'}
              </div>
              {fav.product?.brand && (
                <div style={{ fontSize: 11, color: '#9a8f82', marginTop: 1 }}>{fav.product.brand}</div>
              )}
              {fav.product?.category && (
                <span style={{ display: 'inline-block', marginTop: 6, padding: '1px 8px', borderRadius: 100, background: '#f0ece6', fontSize: 10, color: '#9a8f82', fontWeight: 600 }}>
                  {fav.product.category}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
            <Link href={`/products/${fav.product_id}`} style={styles.favViewBtn}>
              <ExternalLink size={11} /> View
            </Link>
            <button onClick={() => onRemove(fav.product_id)} style={styles.favRemoveBtn}>
              <X size={11} /> Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Shared components ─────────────────────────────────────────────────────

function KpiCard({ icon, iconBg, label, value, hint }: {
  icon: React.ReactNode; iconBg: string; label: string; value: string | number; hint: string
}) {
  return (
    <div style={styles.kpiCard}>
      <div style={{ ...styles.kpiIcon, background: iconBg }}>{icon}</div>
      <div style={styles.kpiLabel}>{label}</div>
      <div style={styles.kpiValue}>{value}</div>
      <div style={styles.kpiHint}>{hint}</div>
    </div>
  )
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      padding: '4px 11px', borderRadius: 100,
      background: `${color}10`, border: `1px solid ${color}25`,
      fontSize: 11, fontWeight: 600, color,
    }}>
      {label}
    </span>
  )
}

function ScanRow({ scan }: { scan: ScanHistoryEntry }) {
  const product = scan.product
  const riskColor = scan.counterfeit_risk === 'low' ? '#1A6B3C' : scan.counterfeit_risk === 'high' ? '#C43B3B' : '#C17B2F'

  return (
    <Link
      href={scan.product_id ? `/products/${scan.product_id}` : '#'}
      style={styles.scanRow}
    >
      <div style={styles.scanImg}>
        {product?.image_url
          ? <img src={product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 3 }} />
          : <Package size={16} color="#c9c2b8" />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {product?.name ?? scan.barcode}
        </div>
        <div style={{ fontSize: 11, color: '#9a8f82' }}>
          {product?.brand ?? 'Unknown brand'} · {new Date(scan.scanned_at).toLocaleDateString()}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {scan.trust_score !== null && (
          <span style={{ fontSize: 11, fontWeight: 700, color: scan.trust_score >= 70 ? '#1A6B3C' : scan.trust_score >= 50 ? '#C17B2F' : '#C43B3B' }}>
            {scan.trust_score}/100
          </span>
        )}
        {scan.counterfeit_risk && (
          <span style={{
            padding: '2px 8px', borderRadius: 100,
            background: `${riskColor}10`, border: `1px solid ${riskColor}25`,
            fontSize: 10, fontWeight: 700, color: riskColor,
          }}>
            {scan.counterfeit_risk}
          </span>
        )}
        <ChevronRight size={14} color="#c9c2b8" />
      </div>
    </Link>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '32px 24px 80px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },

  // Hero
  hero: {
    marginBottom: 32,
  },
  heroLabel: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '5px 12px', borderRadius: 100,
    background: 'rgba(0,0,0,.05)',
    fontSize: 11, fontWeight: 700, color: '#6b6059',
    letterSpacing: '.08em', marginBottom: 16,
  },
  heroLabelDot: {
    width: 6, height: 6, borderRadius: '50%', background: '#1A6B3C',
    boxShadow: '0 0 0 3px rgba(26,107,60,.2)',
  },
  title: {
    fontSize: 38, fontWeight: 900, color: '#0D0D0D',
    letterSpacing: '-1px', margin: 0, lineHeight: 1.1,
  },
  titleAccent: {
    fontFamily: "'Instrument Serif', serif",
    fontStyle: 'italic',
    fontWeight: 400,
    color: '#C17B2F',
  },
  subtitle: {
    fontSize: 15, color: '#6b6059', margin: '10px 0 22px',
    maxWidth: 560, lineHeight: 1.55,
  },
  heroActions: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  scanBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '12px 22px', borderRadius: 100,
    background: '#0D0D0D', border: 'none',
    fontSize: 14, fontWeight: 700, color: '#fff',
    textDecoration: 'none', cursor: 'pointer',
    boxShadow: '0 8px 24px rgba(0,0,0,.12)',
  },
  profileBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '12px 22px', borderRadius: 100,
    background: 'white', border: '1.5px solid rgba(0,0,0,.1)',
    fontSize: 14, fontWeight: 700, color: '#0D0D0D',
    textDecoration: 'none', cursor: 'pointer',
  },

  // KPI strip
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 14,
    marginBottom: 32,
  },
  kpiCard: {
    padding: 22,
    borderRadius: 18,
    background: 'white',
    border: '1px solid rgba(0,0,0,.06)',
    boxShadow: '0 1px 3px rgba(0,0,0,.03)',
  },
  kpiIcon: {
    width: 38, height: 38, borderRadius: 11,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'white', marginBottom: 14,
  },
  kpiLabel: {
    fontSize: 11, fontWeight: 700, color: '#9a8f82',
    textTransform: 'uppercase', letterSpacing: '.08em',
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 34, fontWeight: 900, color: '#0D0D0D',
    letterSpacing: '-1px', lineHeight: 1, marginBottom: 4,
  },
  kpiHint: { fontSize: 12, color: '#9a8f82' },

  // Tabs
  tabs: {
    display: 'flex', gap: 4, marginBottom: 20,
    padding: 5, borderRadius: 14,
    background: 'rgba(0,0,0,.04)',
    border: '1px solid rgba(0,0,0,.05)',
    overflowX: 'auto',
    width: 'fit-content',
    maxWidth: '100%',
  },
  tab: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '9px 16px', borderRadius: 10,
    background: 'transparent', border: 'none',
    fontSize: 13, fontWeight: 600, color: '#6b6059',
    cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
    transition: 'all .15s',
  },
  tabActive: {
    background: 'white',
    color: '#0D0D0D', fontWeight: 700,
    boxShadow: '0 2px 8px rgba(0,0,0,.06)',
  },

  // Overview layout
  overviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
    gap: 16,
  },

  // Card
  card: {
    padding: 24,
    borderRadius: 18,
    background: 'white',
    border: '1px solid rgba(0,0,0,.06)',
    boxShadow: '0 1px 3px rgba(0,0,0,.03)',
  },
  cardHeader: {
    display: 'flex', alignItems: 'flex-start', gap: 12,
    marginBottom: 16,
  },
  cardIcon: {
    width: 32, height: 32, borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  cardTitle: {
    fontSize: 15, fontWeight: 800, color: '#0D0D0D',
    letterSpacing: '-.2px', lineHeight: 1.2,
  },
  cardSub: {
    fontSize: 12, color: '#9a8f82', marginTop: 2,
  },
  cardLink: {
    display: 'inline-flex', alignItems: 'center', gap: 3,
    fontSize: 12, fontWeight: 700, color: '#C17B2F',
    marginTop: 12, textDecoration: 'none',
  },

  // Scan row
  scanRow: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '10px 12px', borderRadius: 12,
    background: '#faf8f5', border: '1px solid #ede8e0',
    textDecoration: 'none', color: 'inherit',
    transition: 'all .15s', cursor: 'pointer',
  },
  scanImg: {
    width: 38, height: 38, borderRadius: 9,
    background: '#f0ece6', border: '1px solid #e8e3db',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, overflow: 'hidden',
  },

  // Mini fav row
  miniFav: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 10px', borderRadius: 10,
    background: '#faf8f5', border: '1px solid #ede8e0',
    textDecoration: 'none', color: 'inherit',
    transition: 'background .15s',
  },
  miniFavImg: {
    width: 32, height: 32, borderRadius: 8,
    background: '#f0ece6', border: '1px solid #e8e3db',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, overflow: 'hidden',
  },

  // Search row
  searchRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 14px', borderRadius: 12,
    background: '#faf8f5', border: '1px solid #ede8e0',
    textDecoration: 'none', color: 'inherit',
    transition: 'all .15s', gap: 10,
  },
  clearBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '7px 13px', borderRadius: 9,
    background: '#fef2f2', border: '1px solid #fecaca',
    fontSize: 11, fontWeight: 700, color: '#b91c1c',
    cursor: 'pointer', fontFamily: 'inherit',
  },

  // Favourite card
  favCard: {
    padding: 16, borderRadius: 16,
    background: 'white', border: '1px solid rgba(0,0,0,.06)',
    boxShadow: '0 1px 3px rgba(0,0,0,.03)',
  },
  favImg: {
    width: 48, height: 48, borderRadius: 11,
    background: '#f0ece6', border: '1px solid #e8e3db',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, overflow: 'hidden',
  },
  favViewBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: '6px 12px', borderRadius: 8,
    background: '#0D0D0D', fontSize: 11, fontWeight: 700, color: '#fff',
    textDecoration: 'none', cursor: 'pointer', border: 'none',
  },
  favRemoveBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: '6px 12px', borderRadius: 8,
    background: '#fef2f2', border: '1px solid #fecaca',
    fontSize: 11, fontWeight: 700, color: '#b91c1c',
    cursor: 'pointer', fontFamily: 'inherit',
  },

  // Empty + loading
  emptyState: {
    display: 'flex', flexDirection: 'column' as const,
    alignItems: 'center', justifyContent: 'center',
    padding: '60px 20px', textAlign: 'center' as const,
    background: 'white', borderRadius: 18,
    border: '1px solid rgba(0,0,0,.06)',
  },
  emptyTitle: { fontSize: 18, fontWeight: 800, color: '#4a4540', margin: '16px 0 6px' },
  emptyText: { fontSize: 13, color: '#9a8f82', margin: '0 0 16px', maxWidth: 300 },
  primaryBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '11px 22px', borderRadius: 100,
    background: '#0D0D0D', fontSize: 13, fontWeight: 700, color: '#fff',
    textDecoration: 'none', cursor: 'pointer',
  },
  loadingWrap: {
    display: 'flex', flexDirection: 'column' as const,
    alignItems: 'center', justifyContent: 'center',
    padding: '80px 20px', gap: 16,
  },
  spinner: {
    width: 36, height: 36, borderRadius: '50%',
    border: '3px solid #ede8e0', borderTopColor: '#C17B2F',
    animation: 'dspin .7s linear infinite',
  },
}