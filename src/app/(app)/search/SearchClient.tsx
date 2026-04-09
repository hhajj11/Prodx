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

  const handleProductNavigation = useCallback((id: string) => {
    if (!authChecked) return
    router.push(user ? buildProductPath(id) : buildLoginPath(buildProductPath(id)))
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
        .product-card:hover .card-img-zone img { transform:scale(1.08) translateY(-4px); }
        .card-no-img { display:flex; flex-direction:column; align-items:center; gap:10px; color:#D4CFC8; }

        /* Frosted score pill — top left */
        .score-pill {
          position:absolute; top:13px; left:13px; z-index:3;
          display:flex; align-items:center; gap:6px;
          padding:5px 11px; border-radius:100px;
          background:rgba(255,255,255,.88); backdrop-filter:blur(12px);
          border:1px solid rgba(0,0,0,.08);
          font-size:12px; font-weight:800; color:inherit;
          transition:all .2s;
        }
        .score-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }

        /* Like — top right */
        .like-btn {
          position:absolute; top:13px; right:13px; z-index:3;
          width:34px; height:34px; border-radius:50%;
          background:rgba(255,255,255,.88); backdrop-filter:blur(12px);
          border:1px solid rgba(0,0,0,.08);
          display:flex; align-items:center; justify-content:center;
          cursor:pointer; transition:all .2s;
          box-shadow:0 2px 8px rgba(0,0,0,.07);
        }
        .like-btn:hover { transform:scale(1.15); background:white; }
        .like-btn.liked { background:rgba(229,53,53,.08); border-color:rgba(229,53,53,.22); }
        .like-btn:disabled { opacity:.38; cursor:default; }

        /* Category tag — bottom left */
        .cat-tag {
          position:absolute; bottom:13px; left:13px; z-index:3;
          padding:4px 10px; border-radius:100px;
          background:rgba(13,13,13,.52); backdrop-filter:blur(10px);
          font-size:10px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:white;
        }

        /* Subtle top accent bar (colored by score) */
        .card-accent-bar { height:3px; width:100%; flex-shrink:0; transition:opacity .2s; }

        /* Body */
        .card-body { padding:16px 20px 0; flex:1; display:flex; flex-direction:column; gap:10px; }
        .card-brand { font-size:10px; font-weight:800; color:#C17B2F; letter-spacing:.08em; text-transform:uppercase; }
        .card-name  { font-size:17px; font-weight:800; color:#0D0D0D; line-height:1.2; letter-spacing:-.4px; }

        /* Meta row */
        .card-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
        .card-origin { display:flex; align-items:center; gap:4px; font-size:11px; color:#888; font-weight:500; }
        .card-barcode { font-size:10px; color:#ccc; font-family:monospace; margin-left:auto; }

        /* Score bar */
        .score-bar-wrap { display:flex; flex-direction:column; gap:5px; }
        .score-bar-header { display:flex; justify-content:space-between; align-items:center; }
        .score-bar-track { height:5px; background:rgba(0,0,0,.07); border-radius:3px; overflow:hidden; }
        .score-bar-fill { height:100%; border-radius:3px; transition:width .8s cubic-bezier(.4,0,.2,1); }

        /* Indicators row */
        .card-indicators { display:flex; gap:6px; flex-wrap:wrap; }
        .indicator-chip {
          display:inline-flex; align-items:center; gap:4px;
          padding:4px 9px; border-radius:100px;
          font-size:10px; font-weight:700; letter-spacing:.03em;
        }

        /* Divider */
        .card-hr { height:1px; background:rgba(0,0,0,.06); margin:4px 0 0; }

        /* Footer */
        .card-footer { display:flex; align-items:center; gap:10px; padding:14px 20px; }
        .view-btn {
          flex:1; display:flex; align-items:center; justify-content:center; gap:7px;
          padding:11px 14px; border-radius:13px;
          background:rgba(193,123,47,.08); border:1px solid rgba(193,123,47,.18);
          font-size:12px; font-weight:800; color:#C17B2F;
          transition:all .2s;
        }
        .product-card:hover .view-btn { background:rgba(193,123,47,.15); border-color:rgba(193,123,47,.3); }
        .fav-btn {
          width:38px; height:38px; border-radius:11px; flex-shrink:0;
          background:rgba(0,0,0,.04); border:1.5px solid rgba(0,0,0,.08);
          display:flex; align-items:center; justify-content:center;
          cursor:pointer; transition:all .15s; color:#aaa;
        }
        .fav-btn:hover { background:rgba(229,53,53,.08); border-color:rgba(229,53,53,.18); color:#E53535; }
        .fav-btn.liked { background:rgba(229,53,53,.08); border-color:rgba(229,53,53,.18); color:#E53535; }
        .fav-btn:disabled { opacity:.35; cursor:default; }

        /* ── Skeleton ── */
        @keyframes shimmer { from{transform:translateX(-100%)} to{transform:translateX(100%)} }
        .sk { background:rgba(0,0,0,.06); border-radius:8px; overflow:hidden; position:relative; }
        .sk::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent); animation:shimmer 1.6s infinite; }

        /* ── Empty ── */
        @keyframes floatUp { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        .empty-state { text-align:center; padding:80px 0; }
        .empty-icon { width:100px; height:100px; border-radius:30px; background:rgba(0,0,0,.04); margin:0 auto 24px; display:flex; align-items:center; justify-content:center; animation:floatUp 3s ease-in-out infinite; }
        .empty-code  { font-size:72px; font-weight:900; color:rgba(0,0,0,.06); letter-spacing:-4px; margin-bottom:16px; line-height:1; }
        .empty-title { font-size:24px; font-weight:900; color:#0D0D0D; letter-spacing:-.5px; margin-bottom:10px; }
        .empty-desc  { font-size:15px; color:#888; line-height:1.65; max-width:360px; margin:0 auto 32px; }
        .empty-actions { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; }
        .btn-primary { display:inline-flex; align-items:center; gap:8px; padding:12px 26px; border-radius:100px; background:#0D0D0D; color:white; font-weight:700; font-size:14px; text-decoration:none; transition:all .22s; }
        .btn-primary:hover { transform:translateY(-2px); box-shadow:0 10px 28px rgba(0,0,0,.2); }
        .btn-outline { display:inline-flex; align-items:center; gap:8px; padding:12px 26px; border-radius:100px; border:1.5px solid rgba(0,0,0,.15); background:transparent; color:#555; font-weight:600; font-size:14px; cursor:pointer; font-family:inherit; transition:all .18s; }
        .btn-outline:hover { border-color:#0D0D0D; color:#0D0D0D; }

        /* ── Error ── */
        .err-bar { display:flex; align-items:center; gap:10px; margin:14px 0; padding:14px 18px; border-radius:14px; background:rgba(220,50,50,.05); border:1px solid rgba(220,50,50,.15); font-size:13px; color:#B83232; }

        /* ── Footer bar ── */
        .footer-bar { display:flex; align-items:center; justify-content:space-between; padding:24px 0; margin-top:24px; border-top:1px solid rgba(0,0,0,.07); }
        .footer-text { font-size:13px; color:#aaa; }
        .scan-link-btn { display:inline-flex; align-items:center; gap:7px; padding:10px 20px; border-radius:100px; border:1.5px solid rgba(0,0,0,.12); background:white; color:#555; font-size:13px; font-weight:700; text-decoration:none; transition:all .18s; }
        .scan-link-btn:hover { border-color:#0D0D0D; color:#0D0D0D; }

        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        .spin { animation:spin .7s linear infinite; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
        .fu1 { animation:fadeUp .5s cubic-bezier(.22,1,.36,1) .05s both; }
        .fu2 { animation:fadeUp .5s cubic-bezier(.22,1,.36,1) .15s both; }
        .fu3 { animation:fadeUp .5s cubic-bezier(.22,1,.36,1) .25s both; }
        .fu4 { animation:fadeUp .5s cubic-bezier(.22,1,.36,1) .35s both; }

        @media (max-width:1024px) { .results-grid { grid-template-columns:repeat(2,1fr); } .pre-grid { grid-template-columns:1fr; } }
        @media (max-width:700px)  {
          .results-grid { grid-template-columns:1fr; }
          .hero-top { grid-template-columns:1fr; }
          .stats-row { flex-direction:column; }
          .stat-item { border-right:none; border-bottom:1px solid rgba(0,0,0,.07); }
          .stat-item:last-child { border-bottom:none; }
          .s-input { padding:22px 130px 22px 60px; }
          .footer-bar { flex-direction:column; align-items:flex-start; gap:14px; }
        }
      `}</style>

      <div className="page-bg" style={{ paddingTop: 66 }}>
        <Navbar />

        {/* ── Hero strip ── */}
        <div className="hero-strip">
          <div className="hero-inner">
            <div className="hero-top fu1">
              <div>
                <div className="eyebrow"><Search size={11} /> Product Intelligence Search</div>
                <h1 className="page-title">Find any<br /><em>product</em> instantly.</h1>
                <p className="page-sub">Search by name, brand, or barcode. Get full safety scores, origin data, and counterfeit checks instantly.</p>
              </div>
              <div style={{ display:'flex', gap:10, alignSelf:'flex-start', paddingTop:8 }}>
                <Link href="/scan" style={{ display:'inline-flex', alignItems:'center', gap:7, padding:'10px 18px', borderRadius:'100px', background:'rgba(0,0,0,.06)', color:'#444', fontSize:13, fontWeight:700, textDecoration:'none' }}>
                  <Scan size={14} /> Scan Instead
                </Link>
              </div>
            </div>

            <div className="stats-row fu2">
              {STATS.map(s => (
                <div key={s.label} className="stat-item" style={{ ['--accent' as any]: s.color }}>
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
                      liked={likedItems.has(r.id)} user={user} authChecked={authChecked}
                      onLike={e => handleLike(e, r.id)}
                      onViewDetails={() => handleProductNavigation(r.id)}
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
function ProductCard({ result, index, liked, user, authChecked, onLike, onViewDetails }: {
  result: SearchResult; index: number; liked: boolean
  user: User | null; authChecked: boolean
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

  const scoreBg = !hasScore ? 'rgba(0,0,0,.04)'
    : score >= 75 ? 'rgba(26,107,60,.07)'
    : score >= 50 ? 'rgba(193,123,47,.07)'
    : 'rgba(196,59,59,.07)'

  // Derive indicators from category / name
  const name = result.name?.toLowerCase() ?? ''
  const cat  = result.category?.toLowerCase() ?? ''
  const isFood    = cat.includes('food') || cat.includes('bever') || cat.includes('snack')
  const isBeauty  = cat.includes('care') || cat.includes('skin') || cat.includes('hair')
  const isOrganic = name.includes('organic') || name.includes('bio') || name.includes('natural')
  const isHalal   = name.includes('halal')

  const href = authChecked
    ? (user ? buildProductPath(result.id) : buildLoginPath(buildProductPath(result.id)))
    : '#'

  return (
    <Link href={href} className={`product-card${!authChecked?' card-disabled':''}`}
      style={{ animationDelay:`${index * 0.055}s` }}
      onClick={e => { e.preventDefault(); if (!authChecked) return; onViewDetails() }}>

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
          <div className="score-dot" style={{ background: scoreColor }} />
          {hasScore ? `${score}/100` : 'Unscored'}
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
        <span className="view-btn">View Full Details <ChevronRight size={13} /></span>
        <button className={`fav-btn${liked?' liked':''}`} onClick={onLike} type="button"
          disabled={!authChecked} title={liked?'Remove from favourites':'Save'}>
          <Heart size={15} color={liked?'#E53535':undefined} fill={liked?'#E53535':'none'} />
        </button>
      </div>
    </Link>
  )
}