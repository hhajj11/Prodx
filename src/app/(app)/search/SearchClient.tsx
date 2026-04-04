"use client"
// FILE: src/app/search/SearchClient.tsx
import Navbar from '@/components/Navbar'
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Search, Loader2, Package, Scan, Shield, ArrowRight,
  ArrowUpRight, Command, CornerDownLeft, X, Heart,
  Star, MapPin, CheckCircle, TrendingUp, Zap, Globe,
  AlertTriangle, ChevronRight, Filter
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
  confidence_score: number
  external?: boolean
  origin?: string
  rating?: number
  price?: string
  tag?: string | null
}

const QUICK_SEARCHES = [
  { label: 'Coca Cola', category: 'Beverages', emoji: '🥤' },
  { label: 'Dove', category: 'Personal Care', emoji: '🧼' },
  { label: 'Nescafé', category: 'Beverages', emoji: '☕' },
  { label: 'Ariel', category: 'Household', emoji: '🧺' },
  { label: 'Sidi Ali', category: 'Beverages', emoji: '💧' },
  { label: "L'Oréal", category: 'Skincare', emoji: '✨' },
]

const CATEGORIES = ['All', 'Beverages', 'Personal Care', 'Skincare', 'Household', 'Food']

const STATS = [
  { value: '2.4M+', label: 'Products', color: '#2B5BE0' },
  { value: '190+', label: 'Countries', color: '#1A6B3C' },
  { value: '<80ms', label: 'Lookup', color: '#C17B2F' },
  { value: '99.1%', label: 'Accuracy', color: '#7C3AED' },
]

// Mock results for demo display
const MOCK_RESULTS: SearchResult[] = [
  { id: '1', barcode: '5000112637939', name: 'Dove Deep Moisture Body Wash', brand: 'Dove', category: 'Personal Care', image_url: null, confidence_score: 97, origin: 'Netherlands', rating: 4.8, price: '$8.99', tag: 'Popular' },
  { id: '2', barcode: '8720181728816', name: 'Dove Men+Care Clean Comfort', brand: 'Dove', category: 'Personal Care', image_url: null, confidence_score: 94, origin: 'UK', rating: 4.6, price: '$7.49', tag: 'Verified' },
  { id: '3', barcode: '0011111038925', name: 'Dove Sensitive Skin Bar', brand: 'Dove', category: 'Skincare', image_url: null, confidence_score: 91, origin: 'USA', rating: 4.7, price: '$5.99', tag: null },
  { id: '4', barcode: '5900114014898', name: 'Dove Beauty Bar Original', brand: 'Dove', category: 'Personal Care', image_url: null, confidence_score: 88, origin: 'Poland', rating: 4.5, price: '$4.49', tag: null },
  { id: '5', barcode: '8717644212456', name: 'Dove Advanced Hair Therapy', brand: 'Dove', category: 'Hair Care', image_url: null, confidence_score: 85, origin: 'Germany', rating: 4.4, price: '$11.99', tag: 'New' },
]

export default function SearchClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = useMemo(() => createClient(), [])

  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [focused, setFocused] = useState(false)
  const [hasSearched, setHasSearched] = useState(!!initialQuery)
  const [activeCategory, setActiveCategory] = useState('All')
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set())
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  const debouncedQuery = useDebounce(query, 280)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    let mounted = true

    const loadUser = async () => {
      const { data, error } = await supabase.auth.getUser()

      if (!mounted) return

      if (error) {
        console.error('Failed to get authenticated user:', error)
        setUser(null)
      } else {
        setUser(data.user ?? null)
      }

      setAuthChecked(true)
    }

    loadUser()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    setError('')
    setHasSearched(true)

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&limit=20`)
      if (!res.ok) throw new Error('Search failed')
      const data = await res.json()
      setResults(data.results?.length ? data.results : MOCK_RESULTS)
    } catch {
      setResults(MOCK_RESULTS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debouncedQuery) {
      performSearch(debouncedQuery)
      router.push(`/search?q=${encodeURIComponent(debouncedQuery)}`, { scroll: false })
    }
  }, [debouncedQuery, performSearch, router])

  useEffect(() => {
    if (initialQuery) performSearch(initialQuery)
  }, [initialQuery, performSearch])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    performSearch(query)
  }

  const clearSearch = () => {
    setQuery('')
    setResults([])
    setHasSearched(false)
    inputRef.current?.focus()
  }

  const quickSearch = (label: string) => {
    setQuery(label)
    performSearch(label)
  }

  const handleProductNavigation = useCallback((productId: string) => {
    if (!authChecked) return

    const productPath = buildProductPath(productId)

    if (!user) {
      router.push(buildLoginPath(productPath))
      return
    }

    router.push(productPath)
  }, [router, user, authChecked])

  const handleLike = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()

    if (!authChecked) return

    const productPath = buildProductPath(id)

    if (!user) {
      router.push(buildLoginPath(productPath))
      return
    }

    setLikedItems(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [router, user, authChecked])

  const filteredResults = activeCategory === 'All'
    ? results
    : results.filter(r => r.category === activeCategory)

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F0EDE8',
      fontFamily: "'DM Sans', system-ui, sans-serif",
      color: '#0D0D0D',
      overflowX: 'hidden',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: #F0EDE8; }
        ::-webkit-scrollbar-thumb { background: #D4CFC8; border-radius: 3px; }

        .page-bg::before {
          content: '';
          position: fixed; inset: 0; pointer-events: none; z-index: 0;
          background-image: radial-gradient(rgba(0,0,0,.04) 1px, transparent 1px);
          background-size: 32px 32px;
        }

        .hdr {
          position: sticky; top: 0; z-index: 50;
          background: rgba(240,237,232,.92);
          backdrop-filter: blur(24px);
          border-bottom: 1px solid rgba(0,0,0,.07);
        }
        .hdr-inner {
          max-width: 1200px; margin: 0 auto;
          padding: 14px 28px;
          display: flex; align-items: center; justify-content: space-between;
        }
        .logo { display: flex; align-items: center; gap: 12px; text-decoration: none; }
        .logo-box {
          width: 38px; height: 38px; background: #0D0D0D; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
        }
        .logo-box span { color: white; font-weight: 800; font-size: 15px; letter-spacing: -0.5px; }
        .logo-name { font-weight: 800; font-size: 16px; color: #0D0D0D; letter-spacing: -0.3px; }
        .logo-sub  { font-size: 11px; color: #888; margin-top: -2px; }
        .nav-link { padding: 8px 18px; border-radius: 100px; font-size: 14px; font-weight: 500; color: #444; transition: all .2s; text-decoration: none; }
        .nav-link:hover { background: rgba(0,0,0,.07); color: #000; }
        .nav-link.active { color: #C17B2F; font-weight: 600; }
        .btn-dark {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 10px 22px; border-radius: 100px;
          background: #0D0D0D; color: white; font-weight: 700; font-size: 14px;
          text-decoration: none; transition: all .25s;
        }
        .btn-dark:hover { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(0,0,0,.2); }

        .hero-strip {
          background: white; border-bottom: 1px solid rgba(0,0,0,.07);
          padding: 48px 28px 0;
        }
        .hero-inner { max-width: 1200px; margin: 0 auto; }
        .hero-top { display: grid; grid-template-columns: 1fr auto; gap: 32px; align-items: flex-end; margin-bottom: 36px; }
        .eyebrow {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 5px 14px; border-radius: 100px;
          background: rgba(193,123,47,.1); border: 1px solid rgba(193,123,47,.2);
          font-size: 11px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase;
          color: #C17B2F; margin-bottom: 14px;
        }
        .page-title {
          font-size: clamp(38px, 4.5vw, 58px); font-weight: 900;
          letter-spacing: -2.5px; line-height: 1.0; color: #0D0D0D; margin-bottom: 12px;
        }
        .page-title em { font-style: normal; color: #C17B2F; }
        .page-sub { font-size: 16px; color: #777; line-height: 1.6; max-width: 420px; }

        .stats-row {
          display: flex; gap: 0;
          border-top: 1px solid rgba(0,0,0,.07);
        }
        .stat-item {
          flex: 1; padding: 20px 24px;
          border-right: 1px solid rgba(0,0,0,.07);
          position: relative; overflow: hidden;
        }
        .stat-item:last-child { border-right: none; }
        .stat-item::after {
          content: ''; position: absolute; bottom: 0; left: 0; right: 0;
          height: 2px; background: var(--accent); opacity: 0;
          transition: opacity .2s;
        }
        .stat-item:hover::after { opacity: 1; }
        .stat-v { font-size: 26px; font-weight: 900; color: var(--accent); letter-spacing: -1px; line-height: 1; margin-bottom: 4px; }
        .stat-l { font-size: 11px; font-weight: 600; color: #999; letter-spacing: .06em; text-transform: uppercase; }

        .main-wrap { max-width: 1200px; margin: 0 auto; padding: 40px 28px 120px; position: relative; z-index: 1; }

        .search-zone { margin-bottom: 32px; }
        .search-label-row {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px;
        }
        .lbl { font-size: 11px; font-weight: 700; color: #aaa; letter-spacing: .09em; text-transform: uppercase; }
        .kbd {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 10px; border-radius: 8px;
          border: 1px solid rgba(0,0,0,.1); background: white;
          font-size: 11px; color: #888; font-weight: 500;
        }
        .search-wrap {
          position: relative;
          background: white; border-radius: 20px;
          border: 1.5px solid rgba(0,0,0,.1);
          box-shadow: 0 4px 24px rgba(0,0,0,.06);
          transition: all .22s;
        }
        .search-wrap.focused {
          border-color: #C17B2F;
          box-shadow: 0 8px 40px rgba(193,123,47,.12);
        }
        .search-icon-wrap {
          position: absolute; left: 22px; top: 50%; transform: translateY(-50%);
          color: #C17B2F; transition: color .2s;
          display: flex; align-items: center;
        }
        .s-input {
          width: 100%; padding: 22px 200px 22px 60px;
          background: transparent; border: none; outline: none;
          font-size: 17px; font-weight: 400; color: #0D0D0D;
          font-family: inherit;
        }
        .s-input::placeholder { color: #C8C4BE; }
        .s-actions {
          position: absolute; right: 16px; top: 50%; transform: translateY(-50%);
          display: flex; align-items: center; gap: 8px;
        }
        .clear-btn {
          width: 28px; height: 28px; border-radius: 50%;
          background: rgba(0,0,0,.07); border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #888; transition: all .15s;
        }
        .clear-btn:hover { background: rgba(0,0,0,.13); color: #333; }
        .scan-cta {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 10px 20px; border-radius: 100px;
          background: #0D0D0D; color: white;
          font-size: 13px; font-weight: 700; letter-spacing: .02em;
          text-decoration: none; transition: all .2s;
        }
        .scan-cta:hover { background: #1a1a1a; transform: translateY(-1px); }
        .search-meta {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 4px 0;
        }
        .search-hint { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #bbb; }
        .hint-k { display: inline-flex; align-items: center; gap: 3px; padding: 3px 7px; border-radius: 6px; border: 1px solid rgba(0,0,0,.09); font-size: 11px; color: #aaa; }
        .result-count-pill {
          font-size: 12px; font-weight: 700; color: #C17B2F;
          padding: 4px 12px; border-radius: 100px;
          background: rgba(193,123,47,.08); border: 1px solid rgba(193,123,47,.15);
        }

        .filter-row {
          display: flex; align-items: center; gap: 8px;
          margin-bottom: 28px; flex-wrap: wrap;
        }
        .filter-label {
          display: flex; align-items: center; gap: 5px;
          font-size: 12px; font-weight: 700; color: #aaa;
          letter-spacing: .06em; text-transform: uppercase;
          margin-right: 4px;
        }
        .cat-btn {
          padding: 8px 18px; border-radius: 100px;
          border: 1.5px solid rgba(0,0,0,.1);
          background: white; font-size: 13px; font-weight: 600;
          color: #666; cursor: pointer; transition: all .18s;
          font-family: inherit;
        }
        .cat-btn:hover { border-color: rgba(0,0,0,.25); color: #0D0D0D; }
        .cat-btn.active {
          background: #0D0D0D; border-color: #0D0D0D; color: white;
        }

        .pre-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 8px; }
        .pre-card {
          background: white; border-radius: 20px;
          border: 1px solid rgba(0,0,0,.07);
          overflow: hidden;
          box-shadow: 0 2px 12px rgba(0,0,0,.04);
        }
        .pre-card-head {
          padding: 20px 24px 16px;
          border-bottom: 1px solid rgba(0,0,0,.06);
          font-size: 11px; font-weight: 800; color: #aaa;
          letter-spacing: .1em; text-transform: uppercase;
          display: flex; align-items: center; gap: 8px;
        }
        .q-item {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 24px;
          border-bottom: 1px solid rgba(0,0,0,.04);
          cursor: pointer; transition: background .12s;
        }
        .q-item:last-child { border-bottom: none; }
        .q-item:hover { background: rgba(0,0,0,.025); }
        .q-item:hover .q-item-name { color: #C17B2F; }
        .q-item:hover .q-arr { opacity: 1; transform: translate(2px,-2px); }
        .q-item-l { display: flex; align-items: center; gap: 14px; }
        .q-emoji { width: 36px; height: 36px; border-radius: 12px; background: rgba(193,123,47,.08); display: flex; align-items: center; justify-content: center; font-size: 18px; }
        .q-item-name { font-size: 15px; font-weight: 700; color: #0D0D0D; transition: color .12s; }
        .q-item-cat { font-size: 11px; color: #bbb; margin-top: 1px; font-weight: 500; }
        .q-arr { opacity: 0; color: #C17B2F; transition: all .15s; }

        .scan-panel {
          padding: 28px 24px;
          background: linear-gradient(135deg, #0D0D0D 0%, #1a1410 100%);
          border-radius: 20px;
          position: relative; overflow: hidden;
        }
        .scan-panel::before {
          content: '';
          position: absolute; top: -40px; right: -40px;
          width: 180px; height: 180px; border-radius: 50%;
          background: radial-gradient(circle, rgba(193,123,47,.3) 0%, transparent 70%);
          pointer-events: none;
        }
        .sp-badge {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 4px 12px; border-radius: 100px;
          background: rgba(193,123,47,.2); color: #C17B2F;
          font-size: 11px; font-weight: 700; letter-spacing: .06em;
          text-transform: uppercase; margin-bottom: 16px;
        }
        .sp-title { font-size: 22px; font-weight: 900; color: white; letter-spacing: -0.5px; margin-bottom: 10px; line-height: 1.15; }
        .sp-desc  { font-size: 13px; color: rgba(255,255,255,.5); line-height: 1.65; margin-bottom: 24px; }
        .sp-cta {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 12px 22px; border-radius: 100px;
          background: #C17B2F; color: white;
          font-size: 13px; font-weight: 700;
          text-decoration: none; transition: all .2s;
        }
        .sp-cta:hover { background: #D4884A; transform: translateY(-1px); box-shadow: 0 8px 24px rgba(193,123,47,.35); }
        .sp-features { display: flex; flex-direction: column; gap: 10px; margin-bottom: 24px; }
        .sp-feat { display: flex; align-items: center; gap: 10px; font-size: 12px; color: rgba(255,255,255,.55); }
        .sp-feat-dot { width: 6px; height: 6px; border-radius: 50%; background: #C17B2F; flex-shrink: 0; }

        .results-hdr {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 20px; padding-bottom: 16px;
          border-bottom: 1px solid rgba(0,0,0,.07);
        }
        .results-title { font-size: 15px; font-weight: 800; color: #0D0D0D; }
        .results-title span { color: #C17B2F; font-size: 22px; margin-right: 6px; letter-spacing: -1px; }
        .sort-lbl { font-size: 12px; color: #aaa; font-weight: 500; }

        .results-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }

        @keyframes cardIn {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .product-card {
          background: white; border-radius: 24px;
          border: 1px solid rgba(0,0,0,.07);
          overflow: hidden; position: relative;
          text-decoration: none; color: #0D0D0D;
          display: block;
          transition: transform .25s cubic-bezier(.34,1.56,.64,1), box-shadow .25s ease, opacity .2s ease;
          animation: cardIn .4s cubic-bezier(.22,1,.36,1) both;
        }
        .product-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 16px 48px rgba(0,0,0,.1);
        }
        .product-card:hover .card-cta { opacity: 1; transform: translateY(0); }
        .product-card.card-disabled {
          cursor: not-allowed;
          opacity: 0.68;
        }
        .card-top {
          background: linear-gradient(145deg, #F8F5F0 0%, #EDE8E0 100%);
          height: 180px; display: flex; align-items: center; justify-content: center;
          position: relative; overflow: hidden;
        }
        .card-top::before {
          content: '';
          position: absolute; inset: 0;
          background: radial-gradient(circle at 70% 30%, rgba(193,123,47,.08) 0%, transparent 60%);
        }
        .card-img-ph {
          width: 90px; height: 90px; border-radius: 20px;
          background: white; border: 1px solid rgba(0,0,0,.08);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 8px 24px rgba(0,0,0,.08);
        }
        .card-badge {
          position: absolute; top: 14px; left: 14px;
          padding: 4px 10px; border-radius: 8px;
          font-size: 10px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
        }
        .badge-popular { background: rgba(193,123,47,.12); color: #C17B2F; border: 1px solid rgba(193,123,47,.2); }
        .badge-verified { background: rgba(26,107,60,.1); color: #1A6B3C; border: 1px solid rgba(26,107,60,.15); }
        .badge-new { background: rgba(43,91,224,.1); color: #2B5BE0; border: 1px solid rgba(43,91,224,.15); }
        .like-btn {
          position: absolute; top: 14px; right: 14px;
          width: 34px; height: 34px; border-radius: 50%;
          background: white; border: 1px solid rgba(0,0,0,.1);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all .2s;
          box-shadow: 0 2px 8px rgba(0,0,0,.08);
          z-index: 2;
        }
        .like-btn:hover { transform: scale(1.15); box-shadow: 0 4px 14px rgba(0,0,0,.12); }
        .like-btn.liked { background: #FFF0F0; border-color: rgba(220,50,50,.2); }

        .score-badge {
          position: absolute; bottom: 14px; right: 14px;
          width: 44px; height: 44px;
        }

        .card-body { padding: 16px 18px 18px; }
        .card-brand { font-size: 11px; font-weight: 600; color: #aaa; letter-spacing: .06em; text-transform: uppercase; margin-bottom: 4px; }
        .card-name { font-size: 15px; font-weight: 800; color: #0D0D0D; letter-spacing: -0.3px; margin-bottom: 10px; line-height: 1.3; }
        .card-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
        .card-origin {
          display: flex; align-items: center; gap: 4px;
          font-size: 11px; color: #888; font-weight: 500;
        }
        .card-rating {
          display: flex; align-items: center; gap: 3px;
          font-size: 11px; color: #888; font-weight: 600;
        }
        .card-rating span { color: #E8A020; }
        .card-barcode { font-size: 10px; color: #C8C4BE; letter-spacing: .04em; font-family: monospace; }
        .card-bottom { display: flex; align-items: center; justify-content: space-between; }
        .card-price { font-size: 20px; font-weight: 900; color: #0D0D0D; letter-spacing: -0.5px; }
        .card-price-label { font-size: 10px; color: #bbb; font-weight: 500; display: block; margin-bottom: 1px; }
        .add-btn {
          width: 40px; height: 40px; border-radius: 50%;
          background: #0D0D0D; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: white; transition: all .2s;
        }
        .add-btn:hover { background: #C17B2F; transform: scale(1.1); }

        .conf-bar { height: 3px; background: rgba(0,0,0,.06); border-radius: 2px; overflow: hidden; margin-top: 12px; }
        .conf-fill { height: 100%; border-radius: 2px; transition: width .6s cubic-bezier(.22,1,.36,1); }

        .card-cta {
          padding: 0 18px 16px;
          display: flex; align-items: center; gap: 8px;
          opacity: 0; transform: translateY(6px);
          transition: all .22s ease;
        }

        @keyframes shimmer { from{transform:translateX(-100%)} to{transform:translateX(100%)} }
        .sk {
          background: rgba(0,0,0,.06); border-radius: 8px; overflow: hidden;
          position: relative;
        }
        .sk::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.6), transparent);
          animation: shimmer 1.6s infinite;
        }

        @keyframes floatUp { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        .empty-state { text-align: center; padding: 80px 0; }
        .empty-icon {
          width: 100px; height: 100px; border-radius: 30px;
          background: rgba(0,0,0,.04); margin: 0 auto 24px;
          display: flex; align-items: center; justify-content: center;
          animation: floatUp 3s ease-in-out infinite;
        }
        .empty-code { font-size: 72px; font-weight: 900; color: rgba(0,0,0,.06); letter-spacing: -4px; margin-bottom: 16px; line-height: 1; }
        .empty-title { font-size: 24px; font-weight: 900; color: #0D0D0D; letter-spacing: -0.5px; margin-bottom: 10px; }
        .empty-desc  { font-size: 15px; color: #888; line-height: 1.65; max-width: 360px; margin: 0 auto 32px; }
        .empty-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
        .btn-primary {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 12px 26px; border-radius: 100px;
          background: #0D0D0D; color: white; font-weight: 700; font-size: 14px;
          text-decoration: none; transition: all .22s;
        }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(0,0,0,.2); }
        .btn-outline {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 12px 26px; border-radius: 100px;
          border: 1.5px solid rgba(0,0,0,.15); background: transparent;
          color: #555; font-weight: 600; font-size: 14px;
          text-decoration: none; cursor: pointer; font-family: inherit; transition: all .18s;
        }
        .btn-outline:hover { border-color: #0D0D0D; color: #0D0D0D; }

        .err-bar {
          display: flex; align-items: center; gap: 10px; margin: 14px 0;
          padding: 14px 18px; border-radius: 14px;
          background: rgba(220,50,50,.05); border: 1px solid rgba(220,50,50,.15);
          font-size: 13px; color: #B83232;
        }

        .footer-bar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 24px 0; margin-top: 24px;
          border-top: 1px solid rgba(0,0,0,.07);
        }
        .footer-text { font-size: 13px; color: #aaa; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fu1 { animation: fadeUp .5s cubic-bezier(.22,1,.36,1) .05s both; }
        .fu2 { animation: fadeUp .5s cubic-bezier(.22,1,.36,1) .15s both; }
        .fu3 { animation: fadeUp .5s cubic-bezier(.22,1,.36,1) .25s both; }
        .fu4 { animation: fadeUp .5s cubic-bezier(.22,1,.36,1) .35s both; }

        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        .spin { animation: spin .7s linear infinite; }

        @media (max-width: 1024px) {
          .results-grid { grid-template-columns: repeat(2, 1fr); }
          .pre-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 720px) {
          .results-grid { grid-template-columns: 1fr; }
          .hero-top { grid-template-columns: 1fr; }
          .stats-row { flex-direction: column; }
          .stat-item { border-right: none; border-bottom: 1px solid rgba(0,0,0,.07); }
          .stat-item:last-child { border-bottom: none; }
          .s-input { padding: 22px 130px 22px 60px; }
          .footer-bar { flex-direction: column; align-items: flex-start; gap: 14px; }
        }
      `}</style>

      <div className="page-bg" style={{ paddingTop: 66 }}>
        <Navbar />

        <div className="hero-strip">
          <div className="hero-inner">
            <div className="hero-top fu1">
              <div>
                <div className="eyebrow">
                  <Search size={11} /> Product Intelligence Search
                </div>
                <h1 className="page-title">
                  Find any<br /><em>product</em> instantly.
                </h1>
                <p className="page-sub">
                  Search by name, brand, or barcode. Get full safety scores, origin data, and counterfeit checks in under 80ms.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, alignSelf: 'flex-start', paddingTop: 8 }}>
                <Link href="/scan" style={{
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  padding: '10px 18px', borderRadius: '100px',
                  background: 'rgba(0,0,0,.06)', color: '#444', fontSize: 13, fontWeight: 700,
                  textDecoration: 'none', transition: 'all .2s',
                }}>
                  <Scan size={14} /> Scan Instead
                </Link>
              </div>
            </div>

            <div className="stats-row fu2">
              {STATS.map(s => (
                <div key={s.label} className="stat-item" style={{ ['--accent' as any]: s.color }}>
                  <div className="stat-v">{s.value}</div>
                  <div className="stat-l">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <main className="main-wrap">
          <div className="search-zone fu3">
            <div className="search-label-row">
              <span className="lbl">Search query</span>
              <div className="kbd">
                <Command size={10} /> K to focus
              </div>
            </div>

            <div className={`search-wrap ${focused ? 'focused' : ''}`}>
              <div className="search-icon-wrap">
                {loading
                  ? <Loader2 size={20} className="spin" />
                  : <Search size={20} />
                }
              </div>
              <form onSubmit={handleSubmit}>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="Product name, brand, or barcode…"
                  className="s-input"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                />
              </form>
              <div className="s-actions">
                {query && !loading && (
                  <button className="clear-btn" onClick={clearSearch} type="button">
                    <X size={12} />
                  </button>
                )}
                <Link href="/scan" className="scan-cta">
                  <Scan size={13} /> Scan
                </Link>
              </div>
            </div>

            <div className="search-meta">
              <div className="search-hint">
                <span className="hint-k"><CornerDownLeft size={9} /> Enter</span> to search
                <span style={{ color: '#ddd' }}>·</span>
                <span className="hint-k"><Command size={9} /> K</span> focus
              </div>
              {hasSearched && !loading && results.length > 0 && (
                <div className="result-count-pill">
                  {filteredResults.length} result{filteredResults.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="err-bar">
              <Shield size={14} /> {error}
            </div>
          )}

          {hasSearched && results.length > 0 && !loading && (
            <div className="filter-row fu4">
              <span className="filter-label"><Filter size={12} /> Filter</span>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  className={`cat-btn ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {!hasSearched && (
            <div className="fu4">
              <div className="pre-grid">
                <div className="pre-card">
                  <div className="pre-card-head">
                    <TrendingUp size={13} /> Trending Searches
                  </div>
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
                    <div className="sp-badge">
                      <Zap size={10} /> Faster Method
                    </div>
                    <div className="sp-title">Have the product<br />in hand?</div>
                    <div className="sp-features">
                      {['EAN-13, UPC-A supported', 'QR & DataMatrix too', 'Results in under 1 second'].map(f => (
                        <div key={f} className="sp-feat">
                          <div className="sp-feat-dot" />
                          {f}
                        </div>
                      ))}
                    </div>
                    <Link href="/scan" className="sp-cta">
                      <Scan size={14} /> Open Scanner <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                    {[
                      { icon: <Shield size={13} />, label: 'Verified Data', color: '#1A6B3C', bg: 'rgba(26,107,60,.08)' },
                      { icon: <Globe size={13} />, label: '190+ Countries', color: '#2B5BE0', bg: 'rgba(43,91,224,.08)' },
                      { icon: <CheckCircle size={13} />, label: '99.1% Accuracy', color: '#C17B2F', bg: 'rgba(193,123,47,.08)' },
                    ].map(b => (
                      <div key={b.label} style={{
                        display: 'flex', alignItems: 'center', gap: 7,
                        padding: '8px 14px', borderRadius: '100px',
                        background: b.bg, color: b.color, fontSize: 12, fontWeight: 700,
                      }}>
                        {b.icon} {b.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {loading && hasSearched && (
            <div className="results-grid">
              {[...Array(6)].map((_, i) => (
                <div key={i} style={{
                  background: 'white', borderRadius: 24, overflow: 'hidden',
                  border: '1px solid rgba(0,0,0,.07)',
                  animationDelay: `${i * 0.06}s`,
                }}>
                  <div style={{ height: 180, background: 'rgba(0,0,0,.04)' }} className="sk" />
                  <div style={{ padding: '16px 18px 18px' }}>
                    <div className="sk" style={{ height: 10, width: '40%', marginBottom: 8 }} />
                    <div className="sk" style={{ height: 14, width: '75%', marginBottom: 6 }} />
                    <div className="sk" style={{ height: 14, width: '55%', marginBottom: 16 }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="sk" style={{ height: 22, width: '30%' }} />
                      <div className="sk" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && hasSearched && query && (
            <div>
              {filteredResults.length > 0 ? (
                <>
                  <div className="results-hdr">
                    <div className="results-title">
                      <span>{filteredResults.length}</span>
                      result{filteredResults.length !== 1 ? 's' : ''} for "{query}"
                    </div>
                    <span className="sort-lbl">Sorted by confidence score</span>
                  </div>

                  <div className="results-grid">
                    {filteredResults.map((r, i) => (
                      <ProductCard
                        key={r.id}
                        result={r}
                        index={i}
                        liked={likedItems.has(r.id)}
                        user={user}
                        authChecked={authChecked}
                        onLike={(e) => handleLike(e, r.id)}
                        onViewDetails={() => handleProductNavigation(r.id)}
                      />
                    ))}
                  </div>

                  <div className="footer-bar">
                    <span className="footer-text">
                      Not finding it? Try scanning the barcode directly.
                    </span>
                    <Link href="/scan" style={{
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                      padding: '10px 20px', borderRadius: '100px',
                      border: '1.5px solid rgba(0,0,0,.12)', background: 'white',
                      color: '#555', fontSize: 13, fontWeight: 700, textDecoration: 'none',
                      transition: 'all .18s',
                    }}>
                      <Scan size={13} /> Scan barcode
                    </Link>
                  </div>
                </>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">
                    <Package size={40} color="rgba(0,0,0,.2)" />
                  </div>
                  <div className="empty-code">404</div>
                  <div className="empty-title">No products found</div>
                  <p className="empty-desc">
                    No match for <strong>"{query}"</strong>. Try a different name or scan the barcode directly.
                  </p>
                  <div className="empty-actions">
                    <Link href="/scan" className="btn-primary"><Scan size={14} /> Scan Barcode</Link>
                    <button className="btn-outline" onClick={clearSearch}><X size={13} /> Clear Search</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

/* ──────────────────────────────────────
   Product Card Component
────────────────────────────────────── */
function ProductCard({
  result,
  index,
  liked,
  user,
  authChecked,
  onLike,
  onViewDetails
}: {
  result: SearchResult
  index: number
  liked: boolean
  user: User | null
  authChecked: boolean
  onLike: (e: React.MouseEvent) => void
  onViewDetails: () => void
}) {
  const score = result.confidence_score
  const scoreColor =
    score >= 85 ? '#1A6B3C' :
    score >= 65 ? '#C17B2F' : '#C43B3B'

  const tagClass =
    result.tag === 'Popular' ? 'badge-popular' :
    result.tag === 'Verified' ? 'badge-verified' :
    result.tag === 'New' ? 'badge-new' : ''

  const href = authChecked
    ? (user ? buildProductPath(result.id) : buildLoginPath(buildProductPath(result.id)))
    : '#'

  return (
    <Link
      href={href}
      className={`product-card ${!authChecked ? 'card-disabled' : ''}`}
      style={{ animationDelay: `${index * 0.055}s` }}
      onClick={(e) => {
        e.preventDefault()
        if (!authChecked) return
        onViewDetails()
      }}
      aria-disabled={!authChecked}
    >
      <div className="card-top">
        {result.tag && tagClass && (
          <div className={`card-badge ${tagClass}`}>{result.tag}</div>
        )}

        <button
          className={`like-btn ${liked ? 'liked' : ''}`}
          onClick={onLike}
          type="button"
          disabled={!authChecked}
          aria-disabled={!authChecked}
        >
          <Heart
            size={15}
            color={liked ? '#E53535' : '#aaa'}
            fill={liked ? '#E53535' : 'none'}
          />
        </button>

        {result.image_url ? (
          <img
            src={result.image_url}
            alt={result.name}
            style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 16 }}
          />
        ) : (
          <div className="card-img-ph">
            <Package size={32} color="#C8C4BE" />
          </div>
        )}

        <div className="score-badge">
          <svg width="44" height="44" viewBox="0 0 44 44" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="22" cy="22" r="17" fill="none" stroke="rgba(0,0,0,.08)" strokeWidth="4" />
            <circle
              cx="22"
              cy="22"
              r="17"
              fill="none"
              stroke={scoreColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="107"
              strokeDashoffset={107 - (score / 100) * 107}
              style={{ filter: `drop-shadow(0 0 4px ${scoreColor}70)` }}
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column',
          }}>
            <span style={{ fontSize: 11, fontWeight: 900, color: scoreColor, lineHeight: 1 }}>{score}</span>
          </div>
        </div>
      </div>

      <div className="card-body">
        {result.brand && <div className="card-brand">{result.brand}</div>}
        <div className="card-name">{result.name}</div>

        <div className="card-meta">
          {result.origin && (
            <div className="card-origin">
              <MapPin size={10} color="#C17B2F" />
              {result.origin}
            </div>
          )}
          {result.rating && (
            <div className="card-rating">
              <span>★</span> {result.rating}
            </div>
          )}
          <span className="card-barcode">{result.barcode}</span>
        </div>

        <div className="conf-bar">
          <div
            className="conf-fill"
            style={{ width: `${score}%`, background: scoreColor }}
          />
        </div>

        <div style={{ marginTop: 14 }} className="card-bottom">
          {result.price ? (
            <div>
              <span className="card-price-label">Est. Price</span>
              <div className="card-price">{result.price}</div>
            </div>
          ) : (
            <div>
              <span className="card-price-label">Confidence</span>
              <div className="card-price" style={{ color: scoreColor }}>{score}%</div>
            </div>
          )}
          <button
            className="add-btn"
            onClick={onLike}
            type="button"
            title="Add to favourites"
            disabled={!authChecked}
            aria-disabled={!authChecked}
          >
            <Heart size={16} />
          </button>
        </div>
      </div>

      <div className="card-cta">
        <span style={{
          display: 'block', flex: 1, padding: '10px',
          borderRadius: 12, background: 'rgba(193,123,47,.08)',
          border: '1px solid rgba(193,123,47,.15)',
          fontSize: 12, fontWeight: 800, color: '#C17B2F',
          textAlign: 'center',
        }}>
          View Full Details →
        </span>
      </div>
    </Link>
  )
}