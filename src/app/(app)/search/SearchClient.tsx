"use client"
// FILE: src/app/search/SearchClient.tsx
import Navbar from '@/components/Navbar'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Search, Loader2, Package, Scan, Shield, ArrowRight,
  ArrowUpRight, Command, CornerDownLeft, X, Heart,
  CheckCircle, TrendingUp, Zap, Globe,
  ChevronRight, Filter, MapPin, Activity,
} from 'lucide-react'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'
import { buildLoginPath, buildProductPath } from '@/lib/auth/routes'

interface SearchResult {
  id: string
  barcode: string
  name: string
  brand: string | null
  category: string | null
  image_url: string | null
  confidence_score: number | null
  origin?: string | null
  price?: string | null
  tag?: string | null
  scores?: {
    trust: number | null
    transparency: number | null
    ethical: number | null
    environmental: number | null
  }
}

const QUICK_SEARCHES = [
  { label: 'Coca Cola', category: 'Beverages',     emoji: '🥤' },
  { label: 'Dove',      category: 'Personal Care', emoji: '🧼' },
  { label: 'Nescafé',   category: 'Beverages',     emoji: '☕' },
  { label: 'Ariel',     category: 'Household',     emoji: '🧺' },
  { label: 'Sidi Ali',  category: 'Beverages',     emoji: '💧' },
  { label: "L'Oréal",  category: 'Skincare',       emoji: '✨' },
]

const CATEGORIES = ['All', 'Beverages', 'Personal Care', 'Skincare', 'Household', 'Food']

const STATS = [
  { value: '3.5M+', label: 'Products',  color: '#2B5BE0' },
  { value: '190+',  label: 'Countries', color: '#1A6B3C' },
  { value: '<1s',   label: 'Lookup',    color: '#C17B2F' },
  { value: 'LIVE',  label: 'Data',      color: '#7C3AED', pulse: true },
]

/** True if the string looks like a Supabase UUID. */
function isUUID(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
}

export default function SearchClient() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const inputRef     = useRef<HTMLInputElement>(null)
  const supabase     = useMemo(() => createClient(), [])

  const [query,          setQuery]          = useState(initialQuery)
  const [results,        setResults]        = useState<SearchResult[]>([])
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState('')
  const [focused,        setFocused]        = useState(false)
  const [hasSearched,    setHasSearched]    = useState(!!initialQuery)
  const [activeCategory, setActiveCategory] = useState('All')
  const [likedItems,     setLikedItems]     = useState<Set<string>>(new Set())
  const [user,           setUser]           = useState<User | null>(null)
  const [authChecked,    setAuthChecked]    = useState(false)
  // Track which product ids are currently being resolved (upsert in flight)
  const [navigating,     setNavigating]     = useState<Set<string>>(new Set())

  const debouncedQuery = useDebounce(query, 280)

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); inputRef.current?.focus() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  useEffect(() => {
    let mounted = true
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return
      setUser(data.user ?? null)
      setAuthChecked(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!mounted) return
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })
    return () => { mounted = false; subscription.unsubscribe() }
  }, [supabase])

  useEffect(() => {
    if (!user) { setLikedItems(new Set()); return }
    supabase.from('favourites').select('product_id').eq('user_id', user.id)
      .then(({ data }) => { if (data) setLikedItems(new Set(data.map((f: any) => f.product_id))) })
  }, [user, supabase])

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setError(''); return }
    setLoading(true); setError(''); setHasSearched(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=20`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setResults(data.results ?? [])
    } catch {
      setError('Search failed. Please try again.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debouncedQuery) {
      performSearch(debouncedQuery)
      router.push(`/search?q=${encodeURIComponent(debouncedQuery)}`, { scroll: false })
    } else if (debouncedQuery === '') {
      setResults([]); setHasSearched(false)
    }
  }, [debouncedQuery, performSearch, router])

  useEffect(() => { if (initialQuery) performSearch(initialQuery) }, []) // eslint-disable-line

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); performSearch(query) }
  const clearSearch  = () => { setQuery(''); setResults([]); setHasSearched(false); setError(''); inputRef.current?.focus() }
  const quickSearch  = (label: string) => { setQuery(label); performSearch(label) }

  /**
   * Navigate to a product detail page.
   *
   * Search results from /api/search may return rows where `id` is already a
   * real Supabase UUID (products stored in DB), OR they may return an `id`
   * that is actually a barcode / external id for products that exist only in
   * Open Food Facts and haven't been saved yet.
   *
   * Strategy:
   *  - If `id` looks like a UUID → navigate directly (fast path).
   *  - If `id` looks like a barcode → call upsert-by-barcode first to get a
   *    real UUID, then navigate (safe path).
   *  - If `result.barcode` is available and `id` is not a UUID, use barcode.
   */
  const handleProductNavigation = useCallback(async (result: SearchResult) => {
    if (!authChecked) return
    if (!user) {
      // Not logged in — redirect to login preserving intended destination.
      // Use barcode as fallback identifier for the login redirect; after login
      // the user will land on /products/[id] which now handles barcodes too.
      const dest = isUUID(result.id)
        ? buildProductPath(result.id)
        : buildProductPath(result.barcode ?? result.id)
      router.push(buildLoginPath(dest))
      return
    }

    // ── Fast path: already a UUID ───────────────────────────────────
    if (isUUID(result.id)) {
      router.push(buildProductPath(result.id))
      return
    }

    // ── Safe path: need to upsert by barcode first ──────────────────
    const barcode = result.barcode ?? result.id
    console.log(`[SearchClient] id=${result.id} is not a UUID, resolving via barcode=${barcode}`)

    setNavigating(prev => new Set(prev).add(result.id))

    try {
      const res = await fetch('/api/products/upsert-by-barcode', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ barcode }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        console.error('[SearchClient] upsert-by-barcode failed:', body?.error)
        // Attempt to navigate anyway using barcode — the intelligence route
        // now has a barcode fallback so it may still work.
        router.push(buildProductPath(barcode))
        return
      }

      const { id: resolvedId } = await res.json()
      router.push(buildProductPath(resolvedId ?? barcode))
    } catch (err) {
      console.error('[SearchClient] upsert-by-barcode error:', err)
      router.push(buildProductPath(barcode))
    } finally {
      setNavigating(prev => { const n = new Set(prev); n.delete(result.id); return n })
    }
  }, [router, user, authChecked])

  const handleLike = useCallback(async (e: React.MouseEvent, productId: string) => {
    e.preventDefault(); e.stopPropagation()
    if (!authChecked) return
    if (!user) { router.push(buildLoginPath(buildProductPath(productId))); return }
    const isLiked = likedItems.has(productId)
    setLikedItems(prev => { const n = new Set(prev); isLiked ? n.delete(productId) : n.add(productId); return n })
    if (isLiked) {
      await supabase.from('favourites').delete().eq('user_id', user.id).eq('product_id', productId)
    } else {
      await supabase.from('favourites').insert({ user_id: user.id, product_id: productId })
    }
  }, [router, user, authChecked, likedItems, supabase])

  const filteredResults = activeCategory === 'All'
    ? results
    : results.filter(r => r.category === activeCategory)

  return (
    <div style={{ minHeight: '100vh', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#0D0D0D', overflowX: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');
        *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar { width:5px; }
        ::-webkit-scrollbar-track { background:#F0EDE8; }
        ::-webkit-scrollbar-thumb { background:#D4CFC8; border-radius:3px; }

        .page-bg::before {
          content:''; position:fixed; inset:0; pointer-events:none; z-index:0;
          background-image:radial-gradient(rgba(0,0,0,.04) 1px,transparent 1px);
          background-size:32px 32px;
        }

        /* ── Hero ── */
        .hero-strip { background:white; border-bottom:1px solid rgba(0,0,0,.07); padding:48px 28px 0; }
        .hero-inner  { max-width:1200px; margin:0 auto; }
        .hero-top    { display:grid; grid-template-columns:1fr auto; gap:32px; align-items:flex-end; margin-bottom:36px; }
        .eyebrow {
          display:inline-flex; align-items:center; gap:7px;
          padding:5px 14px; border-radius:100px;
          background:rgba(193,123,47,.1); border:1px solid rgba(193,123,47,.2);
          font-size:11px; font-weight:700; letter-spacing:.07em; text-transform:uppercase;
          color:#C17B2F; margin-bottom:14px;
        }
        .page-title { font-size:clamp(38px,4.5vw,58px); font-weight:900; letter-spacing:-2.5px; line-height:1.0; color:#0D0D0D; margin-bottom:12px; }
        .page-title em { font-style:normal; color:#C17B2F; }
        .page-sub { font-size:16px; color:#777; line-height:1.6; max-width:420px; }

        .stats-row { display:flex; border-top:1px solid rgba(0,0,0,.07); }
        .stat-item {
          flex:1; padding:20px 24px;
          border-right:1px solid rgba(0,0,0,.07);
          position:relative; overflow:hidden; cursor:default;
        }
        .stat-item:last-child { border-right:none; }
        .stat-item::after { content:''; position:absolute; bottom:0; left:0; right:0; height:2px; background:var(--accent); opacity:0; transition:opacity .2s; }
        .stat-item:hover::after { opacity:1; }
        .stat-v { font-size:26px; font-weight:900; color:var(--accent); letter-spacing:-1px; line-height:1; margin-bottom:4px; display:flex; align-items:center; gap:8px; }
        .stat-l { font-size:11px; font-weight:600; color:#999; letter-spacing:.06em; text-transform:uppercase; }
        @keyframes livePulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.85)} }
        .live-dot { width:7px; height:7px; border-radius:50%; background:#7C3AED; display:inline-block; animation:livePulse 1.8s ease-in-out infinite; }

        /* ── Main ── */
        .main-wrap { max-width:1200px; margin:0 auto; padding:40px 28px 120px; position:relative; z-index:1; }

        /* ── Search ── */
        .search-zone { margin-bottom:32px; }
        .search-label-row { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
        .lbl { font-size:11px; font-weight:700; color:#aaa; letter-spacing:.09em; text-transform:uppercase; }
        .kbd { display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:8px; border:1px solid rgba(0,0,0,.1); background:white; font-size:11px; color:#888; font-weight:500; }
        .search-wrap { position:relative; background:white; border-radius:20px; border:1.5px solid rgba(0,0,0,.1); box-shadow:0 4px 24px rgba(0,0,0,.06); transition:all .22s; }
        .search-wrap.focused { border-color:#C17B2F; box-shadow:0 8px 40px rgba(193,123,47,.12); }
        .search-icon-wrap { position:absolute; left:22px; top:50%; transform:translateY(-50%); color:#C17B2F; display:flex; align-items:center; }
        .s-input { width:100%; padding:22px 200px 22px 60px; background:transparent; border:none; outline:none; font-size:17px; font-weight:400; color:#0D0D0D; font-family:inherit; }
        .s-input::placeholder { color:#C8C4BE; }
        .s-actions { position:absolute; right:16px; top:50%; transform:translateY(-50%); display:flex; align-items:center; gap:8px; }
        .clear-btn { width:28px; height:28px; border-radius:50%; background:rgba(0,0,0,.07); border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; color:#888; transition:all .15s; }
        .clear-btn:hover { background:rgba(0,0,0,.13); color:#333; }
        .scan-cta { display:inline-flex; align-items:center; gap:7px; padding:10px 20px; border-radius:100px; background:#0D0D0D; color:white; font-size:13px; font-weight:700; text-decoration:none; transition:all .2s; }
        .scan-cta:hover { background:#1a1a1a; transform:translateY(-1px); }
        .search-meta { display:flex; align-items:center; justify-content:space-between; padding:10px 4px 0; }
        .search-hint { display:flex; align-items:center; gap:10px; font-size:12px; color:#bbb; }
        .hint-k { display:inline-flex; align-items:center; gap:3px; padding:3px 7px; border-radius:6px; border:1px solid rgba(0,0,0,.09); font-size:11px; color:#aaa; }
        .result-count-pill { font-size:12px; font-weight:700; color:#C17B2F; padding:4px 12px; border-radius:100px; background:rgba(193,123,47,.08); border:1px solid rgba(193,123,47,.15); }

        /* ── Filters ── */
        .filter-row { display:flex; align-items:center; gap:8px; margin-bottom:28px; flex-wrap:wrap; }
        .filter-label { display:flex; align-items:center; gap:5px; font-size:12px; font-weight:700; color:#aaa; letter-spacing:.06em; text-transform:uppercase; margin-right:4px; }
        .cat-btn { padding:8px 18px; border-radius:100px; border:1.5px solid rgba(0,0,0,.1); background:white; font-size:13px; font-weight:600; color:#666; cursor:pointer; transition:all .18s; font-family:inherit; }
        .cat-btn:hover { border-color:rgba(0,0,0,.25); color:#0D0D0D; }
        .cat-btn.active { background:#0D0D0D; border-color:#0D0D0D; color:white; }

        /* ── Pre-search ── */
        .pre-grid { display:grid; grid-template-columns:1fr 1fr; gap:28px; margin-top:8px; }
        .pre-card { background:white; border-radius:20px; border:1px solid rgba(0,0,0,.07); overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,.04); }
        .pre-card-head { padding:20px 24px 16px; border-bottom:1px solid rgba(0,0,0,.06); font-size:11px; font-weight:800; color:#aaa; letter-spacing:.1em; text-transform:uppercase; display:flex; align-items:center; gap:8px; }
        .q-item { display:flex; align-items:center; justify-content:space-between; padding:14px 24px; border-bottom:1px solid rgba(0,0,0,.04); cursor:pointer; transition:background .12s; }
        .q-item:last-child { border-bottom:none; }
        .q-item:hover { background:rgba(0,0,0,.025); }
        .q-item:hover .q-item-name { color:#C17B2F; }
        .q-item:hover .q-arr { opacity:1; transform:translate(2px,-2px); }
        .q-item-l { display:flex; align-items:center; gap:14px; }
        .q-emoji { width:36px; height:36px; border-radius:12px; background:rgba(193,123,47,.08); display:flex; align-items:center; justify-content:center; font-size:18px; }
        .q-item-name { font-size:15px; font-weight:700; color:#0D0D0D; transition:color .12s; }
        .q-item-cat { font-size:11px; color:#bbb; margin-top:1px; font-weight:500; }
        .q-arr { opacity:0; color:#C17B2F; transition:all .15s; }
        .scan-panel { padding:28px 24px; background:#0D0D0D; border-radius:20px; position:relative; overflow:hidden; }
        .scan-panel::before { content:''; position:absolute; top:-40px; right:-40px; width:180px; height:180px; border-radius:50%; background:radial-gradient(circle,rgba(193,123,47,.3) 0%,transparent 70%); pointer-events:none; }
        .sp-badge { display:inline-flex; align-items:center; gap:6px; padding:4px 12px; border-radius:100px; background:rgba(193,123,47,.2); color:#C17B2F; font-size:11px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; margin-bottom:16px; }
        .sp-title { font-size:22px; font-weight:900; color:white; letter-spacing:-.5px; margin-bottom:10px; line-height:1.15; }
        .sp-features { display:flex; flex-direction:column; gap:10px; margin-bottom:24px; }
        .sp-feat { display:flex; align-items:center; gap:10px; font-size:12px; color:rgba(255,255,255,.55); }
        .sp-feat-dot { width:6px; height:6px; border-radius:50%; background:#C17B2F; flex-shrink:0; }
        .sp-cta { display:inline-flex; align-items:center; gap:8px; padding:12px 22px; border-radius:100px; background:#C17B2F; color:white; font-size:13px; font-weight:700; text-decoration:none; transition:all .2s; }
        .sp-cta:hover { background:#D4884A; transform:translateY(-1px); box-shadow:0 8px 24px rgba(193,123,47,.35); }

        /* ── Results header ── */
        .results-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:24px; padding-bottom:16px; border-bottom:1px solid rgba(0,0,0,.07); }
        .results-title { font-size:15px; font-weight:800; color:#0D0D0D; }
        .results-title span { color:#C17B2F; font-size:22px; margin-right:6px; letter-spacing:-1px; }
        .sort-lbl { font-size:12px; color:#aaa; font-weight:500; }

        /* ════════════════════════════════════════
           ADVANCED PRODUCT CARD
        ════════════════════════════════════════ */
        .results-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; }

        @keyframes cardIn { from{opacity:0;transform:translateY(22px) scale(.97)} to{opacity:1;transform:none} }

        .product-card {
          background:white; border-radius:26px;
          border:1.5px solid rgba(0,0,0,.07);
          overflow:hidden; text-decoration:none; color:#0D0D0D;
          display:flex; flex-direction:column;
          transition:transform .3s cubic-bezier(.34,1.2,.64,1), box-shadow .3s ease, border-color .2s;
          animation:cardIn .42s cubic-bezier(.22,1,.36,1) both;
          cursor:pointer; position:relative;
        }
        .product-card:hover {
          transform:translateY(-8px);
          box-shadow:0 28px 64px rgba(0,0,0,.13);
          border-color:rgba(0,0,0,.1);
        }
        .product-card.card-disabled { opacity:.65; cursor:not-allowed; }
        .product-card.card-navigating { opacity:.75; cursor:wait; }

        /* Image zone — tall, full-width */
        .card-img-zone {
          position:relative; width:100%; height:220px; flex-shrink:0;
          background:linear-gradient(150deg,#F9F6F1 0%,#EDE8DF 100%);
          display:flex; align-items:center; justify-content:center; overflow:hidden;
        }
        .card-img-zone::after {
          content:''; position:absolute; inset:0;
          background:radial-gradient(ellipse at 65% 25%,rgba(193,123,47,.07) 0%,transparent 65%);
          pointer-events:none;
        }
        .card-img-zone img {
          width:100%; height:100%; object-fit:contain; padding:20px;
          transition:transform .4s cubic-bezier(.34,1.2,.64,1);
        }
        .product-card:hover .card-img-zone img { transform:scale(1.07); }
        .card-no-img { display:flex; flex-direction:column; align-items:center; gap:8px; color:rgba(0,0,0,.18); }

        /* Score pill */
        .score-pill {
          position:absolute; top:12px; left:12px; z-index:2;
          display:inline-flex; align-items:center; gap:5px;
          padding:5px 10px; border-radius:100px;
          font-size:11px; font-weight:800;
          backdrop-filter:blur(8px); box-shadow:0 2px 8px rgba(0,0,0,.12);
        }
        .score-dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; }

        /* Like btn */
        .like-btn {
          position:absolute; top:12px; right:12px; z-index:2;
          width:32px; height:32px; border-radius:50%;
          background:rgba(255,255,255,.9); backdrop-filter:blur(8px);
          border:none; cursor:pointer; display:flex; align-items:center; justify-content:center;
          box-shadow:0 2px 8px rgba(0,0,0,.1); transition:all .2s;
        }
        .like-btn:hover { transform:scale(1.15); }
        .like-btn.liked { background:rgba(229,53,53,.08); }
        .like-btn:disabled { cursor:not-allowed; opacity:.5; }

        /* Category tag */
        .cat-tag {
          position:absolute; bottom:12px; left:12px; z-index:2;
          padding:4px 10px; border-radius:100px;
          background:rgba(255,255,255,.88); backdrop-filter:blur(8px);
          font-size:10px; font-weight:700; color:#555; letter-spacing:.05em;
        }

        /* Card body */
        .card-body { padding:16px 20px 14px; flex:1; display:flex; flex-direction:column; gap:6px; }
        .card-brand { font-size:10px; font-weight:700; color:#C17B2F; letter-spacing:.08em; text-transform:uppercase; }
        .card-name { font-size:15px; font-weight:800; color:#0D0D0D; line-height:1.3; }
        .card-meta { display:flex; align-items:center; justify-content:space-between; }
        .card-origin { display:flex; align-items:center; gap:4px; font-size:11px; color:#999; font-weight:500; }
        .card-barcode { font-size:10px; color:#ccc; font-weight:500; font-variant-numeric:tabular-nums; }

        /* Score bar */
        .score-bar-wrap { margin-top:4px; }
        .score-bar-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; }
        .score-bar-track { height:4px; border-radius:4px; background:rgba(0,0,0,.06); overflow:hidden; }
        .score-bar-fill { height:100%; border-radius:4px; transition:width .6s cubic-bezier(.34,1.2,.64,1); }

        /* Indicator chips */
        .card-indicators { display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; }
        .indicator-chip { padding:3px 9px; border-radius:100px; font-size:10px; font-weight:700; }

        /* Card HR */
        .card-hr { height:1px; background:rgba(0,0,0,.06); margin:0 20px; }

        /* Card footer */
        .card-footer { display:flex; align-items:center; justify-content:space-between; padding:12px 20px 16px; }
        .view-btn {
          display:inline-flex; align-items:center; gap:5px;
          font-size:13px; font-weight:700; color:#0D0D0D;
          padding:8px 16px; border-radius:100px;
          background:rgba(0,0,0,.04); transition:all .18s;
        }
        .product-card:hover .view-btn { background:#0D0D0D; color:white; }
        .fav-btn {
          width:34px; height:34px; border-radius:10px;
          background:rgba(0,0,0,.04); border:none; cursor:pointer;
          display:flex; align-items:center; justify-content:center; color:#aaa;
          transition:all .18s;
        }
        .fav-btn:hover { background:rgba(229,53,53,.08); color:#E53535; }
        .fav-btn.liked { background:rgba(229,53,53,.08); color:#E53535; }
        .fav-btn:disabled { cursor:not-allowed; opacity:.5; }

        /* Accent bar */
        .card-accent-bar { height:3px; width:100%; flex-shrink:0; }

        /* Skeleton */
        @keyframes shimmer { from{background-position:-400px 0} to{background-position:400px 0} }
        .sk {
          background:linear-gradient(90deg,#F0EDE8 25%,#E8E4DC 50%,#F0EDE8 75%);
          background-size:800px 100%; animation:shimmer 1.4s infinite;
          border-radius:6px;
        }

        /* Error bar */
        .err-bar { display:flex; align-items:center; gap:8px; padding:14px 20px; border-radius:16px; background:rgba(196,59,59,.06); border:1px solid rgba(196,59,59,.15); color:#C43B3B; font-size:13px; font-weight:600; margin-bottom:24px; }

        /* Empty state */
        .empty-state { text-align:center; padding:80px 20px; }
        .empty-icon { width:80px; height:80px; border-radius:24px; background:rgba(0,0,0,.04); display:flex; align-items:center; justify-content:center; margin:0 auto 20px; }
        .empty-code { font-size:72px; font-weight:900; letter-spacing:-4px; color:rgba(0,0,0,.06); line-height:1; margin-bottom:8px; }
        .empty-title { font-size:22px; font-weight:900; color:#0D0D0D; margin-bottom:10px; }
        .empty-desc { font-size:15px; color:#999; line-height:1.6; max-width:380px; margin:0 auto 28px; }
        .empty-actions { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; }
        .btn-primary { display:inline-flex; align-items:center; gap:8px; padding:12px 24px; border-radius:100px; background:#0D0D0D; color:white; font-size:14px; font-weight:700; text-decoration:none; transition:all .2s; }
        .btn-primary:hover { background:#1a1a1a; transform:translateY(-1px); }
        .btn-outline { display:inline-flex; align-items:center; gap:8px; padding:12px 24px; border-radius:100px; background:white; border:1.5px solid rgba(0,0,0,.12); color:#555; font-size:14px; font-weight:700; cursor:pointer; font-family:inherit; transition:all .2s; }
        .btn-outline:hover { border-color:rgba(0,0,0,.25); color:#0D0D0D; }

        /* Footer bar */
        .footer-bar { display:flex; align-items:center; justify-content:space-between; margin-top:48px; padding:20px 28px; background:white; border-radius:20px; border:1px solid rgba(0,0,0,.07); }
        .footer-text { font-size:14px; color:#888; font-weight:500; }
        .scan-link-btn { display:inline-flex; align-items:center; gap:7px; padding:10px 20px; border-radius:100px; background:#0D0D0D; color:white; font-size:13px; font-weight:700; text-decoration:none; transition:all .2s; }
        .scan-link-btn:hover { background:#1a1a1a; }

        /* Animations */
        @keyframes fu1 { from{opacity:0;transform:translateY(-12px)} to{opacity:1;transform:none} }
        @keyframes fu2 { from{opacity:0;transform:translateY(-8px)}  to{opacity:1;transform:none} }
        @keyframes fu3 { from{opacity:0;transform:translateY(10px)}  to{opacity:1;transform:none} }
        @keyframes fu4 { from{opacity:0}                             to{opacity:1} }
        .fu1{animation:fu1 .5s .05s both} .fu2{animation:fu2 .5s .1s both}
        .fu3{animation:fu3 .5s .15s both} .fu4{animation:fu4 .5s .2s both}

        /* Spin for loader */
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        .spin{animation:spin .7s linear infinite}

        @media(max-width:900px){
          .results-grid{grid-template-columns:repeat(2,1fr)}
          .pre-grid{grid-template-columns:1fr}
          .hero-top{grid-template-columns:1fr}
          .stats-row{flex-wrap:wrap}
          .stat-item{flex:1 0 50%;border-bottom:1px solid rgba(0,0,0,.07)}
        }
        @media(max-width:560px){
          .results-grid{grid-template-columns:1fr}
          .s-input{padding:18px 160px 18px 50px;font-size:15px}
        }
      `}</style>

      <div className="page-bg">
        <Navbar />

        {/* ── Hero strip ── */}
        <div className="hero-strip fu1">
          <div className="hero-inner">
            <div className="hero-top">
              <div>
                <div className="eyebrow"><Search size={10} /> Product Intelligence</div>
                <h1 className="page-title">Search <em>anything.</em><br />Know everything.</h1>
                <p className="page-sub">Search by name, brand, or barcode. Instant trust scores, origin data, and safety analysis.</p>
              </div>
              <Link href="/scan" style={{ display:'flex', alignItems:'center', gap:10, padding:'14px 24px', borderRadius:16, background:'#0D0D0D', color:'white', textDecoration:'none', fontSize:14, fontWeight:700, whiteSpace:'nowrap', alignSelf:'flex-start' }}>
                <Scan size={16} /> Scan Barcode <ArrowRight size={14} />
              </Link>
            </div>

            {/* Stats row */}
            <div className="stats-row fu2">
              {STATS.map(s => (
                <div key={s.label} className="stat-item" style={{ '--accent': s.color } as React.CSSProperties}>
                  <div className="stat-v">
                    {s.value}
                    {(s as any).pulse && <span className="live-dot" />}
                  </div>
                  <div className="stat-l">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <main className="main-wrap">
          {/* ── Search bar ── */}
          <div className="search-zone fu3">
            <div className="search-label-row">
              <span className="lbl">Search query</span>
              <div className="kbd"><Command size={10} /> K to focus</div>
            </div>
            <div className={`search-wrap${focused ? ' focused' : ''}`}>
              <div className="search-icon-wrap">
                {loading ? <Loader2 size={20} className="spin" /> : <Search size={20} />}
              </div>
              <form onSubmit={handleSubmit}>
                <input ref={inputRef} type="text" value={query}
                  onChange={e => setQuery(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="Product name, brand, or barcode…"
                  className="s-input" autoComplete="off" spellCheck={false}
                />
              </form>
              <div className="s-actions">
                {query && !loading && <button className="clear-btn" onClick={clearSearch} type="button"><X size={12} /></button>}
                <Link href="/scan" className="scan-cta"><Scan size={13} /> Scan</Link>
              </div>
            </div>
            <div className="search-meta">
              <div className="search-hint">
                <span className="hint-k"><CornerDownLeft size={9} /> Enter</span> to search
                <span style={{ color:'#ddd' }}>·</span>
                <span className="hint-k"><Command size={9} /> K</span> focus
              </div>
              {hasSearched && !loading && results.length > 0 && (
                <div className="result-count-pill">{filteredResults.length} result{filteredResults.length!==1?'s':''}</div>
              )}
            </div>
          </div>

          {error && <div className="err-bar"><Shield size={14} /> {error}</div>}

          {/* ── Category filter ── */}
          {hasSearched && results.length > 0 && !loading && (
            <div className="filter-row fu4">
              <span className="filter-label"><Filter size={12} /> Filter</span>
              {CATEGORIES.map(cat => (
                <button key={cat} className={`cat-btn${activeCategory===cat?' active':''}`} onClick={() => setActiveCategory(cat)}>{cat}</button>
              ))}
            </div>
          )}

          {/* ── Pre-search panels ── */}
          {!hasSearched && (
            <div className="fu4">
              <div className="pre-grid">
                <div className="pre-card">
                  <div className="pre-card-head"><TrendingUp size={13} /> Trending Searches</div>
                  {QUICK_SEARCHES.map(item => (
                    <div key={item.label} className="q-item" onClick={() => quickSearch(item.label)}>
                      <div className="q-item-l">
                        <div className="q-emoji">{item.emoji}</div>
                        <div>
                          <div className="q-item-name">{item.label}</div>
                          <div className="q-item-cat">{item.category}</div>
                        </div>
                      </div>
                      <ArrowUpRight size={14} className="q-arr" />
                    </div>
                  ))}
                </div>
                <div>
                  <div className="scan-panel">
                    <div className="sp-badge"><Zap size={10} /> Faster Method</div>
                    <div className="sp-title">Have the product<br />in hand?</div>
                    <div className="sp-features">
                      {['EAN-13, UPC-A supported', 'QR & DataMatrix too', 'Results in under 1 second'].map(f => (
                        <div key={f} className="sp-feat"><div className="sp-feat-dot" />{f}</div>
                      ))}
                    </div>
                    <Link href="/scan" className="sp-cta"><Scan size={14} /> Open Scanner <ArrowRight size={13} /></Link>
                  </div>
                  <div style={{ display:'flex', gap:10, marginTop:16, flexWrap:'wrap' }}>
                    {[
                      { icon:<Shield size={13}/>, label:'Verified Data',  color:'#1A6B3C', bg:'rgba(26,107,60,.08)' },
                      { icon:<Globe size={13}/>,  label:'190+ Countries', color:'#2B5BE0', bg:'rgba(43,91,224,.08)' },
                      { icon:<CheckCircle size={13}/>, label:'Real-time', color:'#C17B2F', bg:'rgba(193,123,47,.08)' },
                    ].map(b => (
                      <div key={b.label} style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 14px', borderRadius:'100px', background:b.bg, color:b.color, fontSize:12, fontWeight:700 }}>
                        {b.icon} {b.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Skeleton ── */}
          {loading && hasSearched && (
            <div className="results-grid">
              {[...Array(6)].map((_, i) => (
                <div key={i} style={{ background:'white', borderRadius:26, overflow:'hidden', border:'1.5px solid rgba(0,0,0,.07)' }}>
                  <div style={{ height:220 }} className="sk" />
                  <div style={{ padding:'16px 20px 20px', display:'flex', flexDirection:'column', gap:10 }}>
                    <div className="sk" style={{ height:10, width:'30%' }} />
                    <div className="sk" style={{ height:18, width:'80%' }} />
                    <div className="sk" style={{ height:12, width:'55%' }} />
                    <div className="sk" style={{ height:5, width:'100%', marginTop:2 }} />
                    <div style={{ display:'flex', gap:6, marginTop:2 }}>
                      <div className="sk" style={{ height:22, width:60, borderRadius:100 }} />
                      <div className="sk" style={{ height:22, width:60, borderRadius:100 }} />
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:4 }}>
                      <div className="sk" style={{ height:38, width:'70%', borderRadius:13 }} />
                      <div className="sk" style={{ width:38, height:38, borderRadius:11 }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Results ── */}
          {!loading && hasSearched && query && (
            filteredResults.length > 0 ? (
              <>
                <div className="results-hdr">
                  <div className="results-title"><span>{filteredResults.length}</span>result{filteredResults.length!==1?'s':''} for "{query}"</div>
                  <span className="sort-lbl">Sorted by relevance</span>
                </div>
                <div className="results-grid">
                  {filteredResults.map((r, i) => (
                    <ProductCard key={r.id} result={r} index={i}
                      liked={likedItems.has(r.id)}
                      user={user}
                      authChecked={authChecked}
                      isNavigating={navigating.has(r.id)}
                      onLike={e => handleLike(e, r.id)}
                      onViewDetails={() => handleProductNavigation(r)}
                    />
                  ))}
                </div>
                <div className="footer-bar">
                  <span className="footer-text">Not finding it? Try scanning the barcode directly.</span>
                  <Link href="/scan" className="scan-link-btn"><Scan size={13} /> Scan barcode</Link>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon"><Package size={40} color="rgba(0,0,0,.2)" /></div>
                <div className="empty-code">404</div>
                <div className="empty-title">No products found</div>
                <p className="empty-desc">No match for <strong>"{query}"</strong>. Try a different name or scan the barcode directly.</p>
                <div className="empty-actions">
                  <Link href="/scan" className="btn-primary"><Scan size={14} /> Scan Barcode</Link>
                  <button className="btn-outline" onClick={clearSearch}><X size={13} /> Clear Search</button>
                </div>
              </div>
            )
          )}
        </main>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════
   ADVANCED PRODUCT CARD
════════════════════════════════════════ */
function ProductCard({ result, index, liked, user, authChecked, isNavigating, onLike, onViewDetails }: {
  result: SearchResult; index: number; liked: boolean
  user: User | null; authChecked: boolean; isNavigating: boolean
  onLike: (e: React.MouseEvent) => void; onViewDetails: () => void
}) {
  const score    = result.confidence_score
  const hasScore = score !== null && score !== undefined

  const scoreColor = !hasScore ? '#bbb'
    : score >= 75 ? '#1A6B3C'
    : score >= 50 ? '#C17B2F'
    : '#C43B3B'

  const scoreLabel = !hasScore ? 'Unscored'
    : score >= 75 ? 'Trusted'
    : score >= 50 ? 'Caution'
    : 'At Risk'

  const name = result.name?.toLowerCase() ?? ''
  const cat  = result.category?.toLowerCase() ?? ''
  const isFood    = cat.includes('food') || cat.includes('bever') || cat.includes('snack')
  const isBeauty  = cat.includes('care') || cat.includes('skin') || cat.includes('hair')
  const isOrganic = name.includes('organic') || name.includes('bio') || name.includes('natural')
  const isHalal   = name.includes('halal')

  const isDisabled = !authChecked || isNavigating

  return (
    <div
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      className={`product-card${!authChecked ? ' card-disabled' : ''}${isNavigating ? ' card-navigating' : ''}`}
      style={{ animationDelay:`${index * 0.055}s` }}
      onClick={() => { if (!isDisabled) onViewDetails() }}
      onKeyDown={e => { if (!isDisabled && (e.key === 'Enter' || e.key === ' ')) onViewDetails() }}
    >
      {/* Accent bar at very top */}
      <div className="card-accent-bar" style={{ background: hasScore ? `linear-gradient(90deg,${scoreColor},${scoreColor}88)` : 'rgba(0,0,0,.06)' }} />

      {/* ── Image zone ── */}
      <div className="card-img-zone">
        {result.image_url
          ? <img src={result.image_url} alt={result.name} />
          : <div className="card-no-img"><Package size={56} /><span style={{ fontSize:11, fontWeight:600 }}>No image</span></div>
        }

        {/* Score pill — top left */}
        <div className="score-pill" style={{ color: scoreColor, background: `rgba(255,255,255,.9)` }}>
          {isNavigating
            ? <><Loader2 size={11} style={{ animation:'spin .7s linear infinite' }} /> Loading…</>
            : <><div className="score-dot" style={{ background: scoreColor }} />{hasScore ? `${score}/100` : 'Unscored'}</>
          }
        </div>

        {/* Like — top right */}
        <button className={`like-btn${liked?' liked':''}`} onClick={onLike} type="button"
          disabled={!authChecked} aria-label={liked?'Remove':'Favourite'}>
          <Heart size={14} color={liked?'#E53535':'#aaa'} fill={liked?'#E53535':'none'} />
        </button>

        {/* Category pill — bottom left */}
        {result.category && <div className="cat-tag">{result.category}</div>}
      </div>

      {/* ── Body ── */}
      <div className="card-body">
        {result.brand && <div className="card-brand">{result.brand}</div>}
        <div className="card-name">{result.name}</div>

        <div className="card-meta">
          {result.origin && (
            <div className="card-origin"><MapPin size={10} color="#C17B2F" />{result.origin}</div>
          )}
          <span className="card-barcode">{result.barcode}</span>
        </div>

        {/* Score bar */}
        <div className="score-bar-wrap">
          <div className="score-bar-header">
            <span style={{ fontSize:10, fontWeight:700, color:'#bbb' }}>Trust score</span>
            <span style={{ fontSize:11, fontWeight:800, color:scoreColor, display:'flex', alignItems:'center', gap:4 }}>
              <Activity size={10} /> {scoreLabel}
            </span>
          </div>
          <div className="score-bar-track">
            <div className="score-bar-fill" style={{ width:`${hasScore ? score : 0}%`, background:`linear-gradient(90deg,${scoreColor}cc,${scoreColor})` }} />
          </div>
        </div>

        {/* Indicator chips */}
        {(isFood || isBeauty || isOrganic || isHalal) && (
          <div className="card-indicators">
            {isOrganic && (
              <span className="indicator-chip" style={{ background:'rgba(26,107,60,.08)', color:'#1A6B3C' }}>🌿 Natural</span>
            )}
            {isHalal && (
              <span className="indicator-chip" style={{ background:'rgba(26,107,60,.08)', color:'#1A6B3C' }}>☪️ Halal</span>
            )}
            {isFood && !isOrganic && (
              <span className="indicator-chip" style={{ background:'rgba(43,91,224,.07)', color:'#2B5BE0' }}>🍽 Food</span>
            )}
            {isBeauty && (
              <span className="indicator-chip" style={{ background:'rgba(193,123,47,.08)', color:'#C17B2F' }}>✨ Beauty</span>
            )}
          </div>
        )}
      </div>

      {/* ── Divider ── */}
      <div className="card-hr" />

      {/* ── Footer ── */}
      <div className="card-footer">
        <span className="view-btn">
          {isNavigating ? <><Loader2 size={13} style={{ animation:'spin .7s linear infinite' }} /> Opening…</> : <>View Full Details <ChevronRight size={13} /></>}
        </span>
        <button className={`fav-btn${liked?' liked':''}`} onClick={onLike} type="button"
          disabled={!authChecked} title={liked?'Remove from favourites':'Save'}>
          <Heart size={15} color={liked?'#E53535':undefined} fill={liked?'#E53535':'none'} />
        </button>
      </div>
    </div>
  )
}