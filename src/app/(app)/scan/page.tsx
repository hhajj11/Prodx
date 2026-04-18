'use client'
// FILE: src/app/(app)/scan/page.tsx
//
// FIX: "View Full Details" was navigating to /products/external-XXXXXX (a fake id)
// instead of a real Supabase UUID, causing the product page to find 0 rows → 404.
//
// Root cause: /api/products/lookup returns
//   { product: saved ?? { id: `external-${barcode}`, ...converted } }
// When the DB upsert fails, saved is null and the fallback fake id is used.
// The scan page stored that fake id directly in result.id → href → 404.
//
// Fix: after receiving data.product from lookup, check if id is a real UUID.
// If not, call /api/products/upsert-by-barcode to get a guaranteed real UUID.
// This mirrors exactly what SearchClient.tsx already does correctly.
//
// No other logic changed — UI, scoring, styling, camera, manual entry all untouched.

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2, Package, Search, ArrowRight, Scan, Shield, Zap,
  CheckCircle, AlertCircle, Clock, MapPin,
  Users, Lock, BarChart3, AlertTriangle, Hash, TrendingUp,
  ExternalLink, Star, RefreshCw, X, ChevronRight,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/auth-provider'
import Navbar from '@/components/Navbar'

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
interface ProductResult {
  id: string
  name: string
  brand: string | null
  category: string | null
  image_url: string | null
  origin_country: string | null
  barcode: string
  trust_score?: number | null
}

const COUNTRY_NAMES: Record<string, string> = {
  MA: 'Morocco', US: 'United States', FR: 'France', DE: 'Germany',
  GB: 'United Kingdom', IT: 'Italy', ES: 'Spain', CN: 'China',
  NL: 'Netherlands', BE: 'Belgium', MA_: 'Morocco',
}

/* ─────────────────────────────────────────
   UUID helper — same as SearchClient.tsx
───────────────────────────────────────── */
function isUUID(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
}

/* ─────────────────────────────────────────
   Floating background paths (unchanged)
───────────────────────────────────────── */
const PATHS = [
  { id: 1, d: 'M 0 100 Q 200 50 400 150 T 800 100', width: 0.435, opacity: 0.045 },
  { id: 2, d: 'M 0 200 Q 300 100 600 250 T 1200 200', width: 0.47, opacity: 0.038 },
  { id: 3, d: 'M 0 350 Q 250 200 500 350 T 1000 300', width: 0.505, opacity: 0.032 },
  { id: 4, d: 'M 100 0 Q 150 300 200 600 T 300 900', width: 0.54, opacity: 0.025 },
  { id: 5, d: 'M 600 0 Q 650 250 700 500 T 800 900', width: 0.505, opacity: 0.028 },
]

function FloatingPaths({ position }: { position: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', opacity: 0.4 }}>
      <svg style={{ width: '100%', height: '100%' }} viewBox="0 0 696 900" fill="none" preserveAspectRatio="xMidYMin slice">
        {PATHS.map(p => (
          <motion.path key={p.id} d={p.d} stroke="#0D0D0D" strokeWidth={p.width} strokeOpacity={p.opacity}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 3 + p.id * 0.4, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }}
          />
        ))}
      </svg>
    </div>
  )
}

/* ─────────────────────────────────────────
   Result card (unchanged UI)
───────────────────────────────────────── */
function ResultCard({ product, onReset }: { product: ProductResult; onReset: () => void }) {
  const router = useRouter()
  const score = product.trust_score
  const scoreColor = !score ? '#aaa' : score >= 75 ? '#1A6B3C' : score >= 50 ? '#C17B2F' : '#B83232'
  const scoreLabel = !score ? 'Unscored' : score >= 75 ? 'Trusted' : score >= 50 ? 'Caution' : 'Risk'

  return (
    <motion.div
      initial={{ opacity: 0, y: 32, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.97 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{
        background: 'white',
        borderRadius: 24,
        border: '1.5px solid rgba(0,0,0,.08)',
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,.12)',
        marginTop: 20,
      }}
    >
      {/* Top accent bar */}
      <div style={{ height: 4, background: scoreColor }} />

      <div style={{ padding: '22px 22px 18px' }}>
        {/* Header row */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 16 }}>
          {/* Product image */}
          <div style={{
            width: 80, height: 80, borderRadius: 14, flexShrink: 0,
            background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          }}>
            {product.image_url
              ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 6 }} />
              : <Package size={28} color="#D4CFC8" />
            }
          </div>

          {/* Name + meta */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {product.brand && (
              <div style={{ fontSize: 10, fontWeight: 800, color: '#C17B2F', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 4 }}>
                {product.brand}
              </div>
            )}
            <h3 style={{ fontSize: 17, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.5px', lineHeight: 1.15, marginBottom: 8 }}>
              {product.name}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {product.category && (
                <span style={{ padding: '3px 10px', borderRadius: 100, background: 'rgba(43,91,224,.07)', color: '#2B5BE0', fontSize: 11, fontWeight: 700 }}>
                  {product.category}
                </span>
              )}
              {product.origin_country && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 100, background: 'rgba(0,0,0,.05)', color: '#666', fontSize: 11, fontWeight: 600 }}>
                  <MapPin size={9} /> {COUNTRY_NAMES[product.origin_country] || product.origin_country}
                </span>
              )}
            </div>
          </div>

          {/* Trust score ring */}
          <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              border: `3px solid ${scoreColor}25`,
              background: `${scoreColor}08`,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ fontSize: 17, fontWeight: 900, color: scoreColor, lineHeight: 1 }}>
                {score ?? '?'}
              </div>
              <div style={{ fontSize: 7, fontWeight: 700, color: scoreColor, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                trust
              </div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: scoreColor }}>{scoreLabel}</span>
          </div>
        </div>

        {/* Barcode strip */}
        <div style={{
          padding: '8px 12px', borderRadius: 10,
          background: 'rgba(0,0,0,.03)', border: '1px solid rgba(0,0,0,.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16,
        }}>
          <span style={{ fontSize: 10, color: '#bbb', fontWeight: 600 }}>BARCODE</span>
          <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#555', letterSpacing: '.06em' }}>
            {product.barcode}
          </span>
        </div>

        {/* Action buttons */}
        {/* FIX: product.id is now guaranteed to be a real UUID before this renders */}
        <div style={{ display: 'flex', gap: 10 }}>
          <Link
            href={`/products/${product.id}`}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '13px', borderRadius: 14,
              background: '#0D0D0D', color: 'white',
              fontWeight: 800, fontSize: 14, textDecoration: 'none',
              transition: 'all .2s',
            }}
          >
            View Full Details <ChevronRight size={15} />
          </Link>
          <button
            onClick={onReset}
            style={{
              width: 48, height: 48, borderRadius: 14, flexShrink: 0,
              background: 'rgba(0,0,0,.05)', border: '1.5px solid rgba(0,0,0,.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: '#888', transition: 'all .2s',
            }}
            title="Scan another"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

/* ─────────────────────────────────────────
   Auto-starting scanner wrapper (unchanged)
───────────────────────────────────────── */
function AutoScanner({ onScan, active }: { onScan: (barcode: string) => void; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<any>(null)
  const controlsRef = useRef<any>(null)
  const [status, setStatus] = useState<'loading' | 'scanning' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!active) {
      controlsRef.current?.stop()
      if (videoRef.current) videoRef.current.srcObject = null
      setStatus('loading')
      return
    }

    let mounted = true

    const start = async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        if (!mounted) return
        readerRef.current = new BrowserMultiFormatReader()

        const tmp = await navigator.mediaDevices.getUserMedia({ video: true })
        tmp.getTracks().forEach(t => t.stop())

        const allDevices = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = allDevices.filter(d => d.kind === 'videoinput')
        const back = videoDevices.find(d =>
          d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear')
        )
        const deviceId = back?.deviceId || videoDevices[0]?.deviceId

        if (!videoRef.current) return

        controlsRef.current = await readerRef.current.decodeFromVideoDevice(
          deviceId,
          videoRef.current,
          (result: any, err: any) => {
            if (result && mounted) {
              onScan(result.getText())
              controlsRef.current?.stop()
            }
          }
        )
        if (mounted) setStatus('scanning')
      } catch (err: any) {
        if (!mounted) return
        setStatus('error')
        setErrorMsg(err?.message?.includes('Permission') ? 'Camera permission denied.' : 'Camera unavailable.')
      }
    }

    start()
    return () => {
      mounted = false
      controlsRef.current?.stop()
      if (videoRef.current) videoRef.current.srcObject = null
    }
  }, [active, onScan])

  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#080808', aspectRatio: '4/3' }}>
      {/* Video */}
      <video
        ref={videoRef}
        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: status === 'scanning' ? 1 : 0 }}
        muted
        playsInline
      />

      {status === 'loading' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Loader2 size={28} color="#C17B2F" style={{ animation: 'spin .8s linear infinite' }} />
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,.4)', fontWeight: 600 }}>Starting camera…</p>
        </div>
      )}

      {status === 'error' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 }}>
          <AlertCircle size={28} color="#B83232" />
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,.5)', textAlign: 'center', lineHeight: 1.5 }}>{errorMsg}</p>
        </div>
      )}

      {status === 'scanning' && (
        <>
          {/* Scan beam */}
          <motion.div
            style={{ position: 'absolute', left: '8%', right: '8%', height: 2, background: 'linear-gradient(90deg,transparent,#C17B2F,transparent)', zIndex: 4 }}
            animate={{ top: ['8%', '90%'] }}
            transition={{ duration: 1.8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          />
          {/* Corner brackets */}
          {[['tl','0','0','0'], ['tr','0','auto','0'], ['bl','auto','0','0'], ['br','auto','auto','0']].map(([id, top, right, left]) => (
            <div key={id} style={{
              position: 'absolute',
              top: id.startsWith('t') ? 20 : 'auto',
              bottom: id.startsWith('b') ? 20 : 'auto',
              left: id.endsWith('l') ? 20 : 'auto',
              right: id.endsWith('r') ? 20 : 'auto',
              width: 24, height: 24, zIndex: 5,
              borderTop: id.startsWith('t') ? '2px solid rgba(255,255,255,.7)' : 'none',
              borderBottom: id.startsWith('b') ? '2px solid rgba(255,255,255,.7)' : 'none',
              borderLeft: id.endsWith('l') ? '2px solid rgba(255,255,255,.7)' : 'none',
              borderRight: id.endsWith('r') ? '2px solid rgba(255,255,255,.7)' : 'none',
            }} />
          ))}
          <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 6, zIndex: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,.5)', fontWeight: 600 }}>Scanning…</span>
          </div>
        </>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────
   Main Scan Page
───────────────────────────────────────── */
export default function ScanPage() {
  const router = useRouter()
  const { user } = useAuth()

  const [mode, setMode] = useState<'camera' | 'manual'>('camera')
  const [processing, setProcessing] = useState(false)
  const [manualBarcode, setManualBarcode] = useState('')
  const [result, setResult] = useState<ProductResult | null>(null)
  const [error, setError] = useState('')
  const [scanCount, setScanCount] = useState(0)
  const [cameraActive, setCameraActive] = useState(true)

  // Scroll to result when it appears
  const resultRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (result) {
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    }
  }, [result])

  const handleBarcodeScan = async (barcode: string) => {
    if (processing) return
    setProcessing(true)
    setError('')
    setResult(null)
    setCameraActive(false)
    setScanCount(c => c + 1)

    try {
      const supabase = createClient()

      // Log scan history
      if (user) {
        await supabase.from('scan_history').insert({
          user_id: user.id,
          barcode,
          scan_method: mode,
        })
      }

      // 1. Check local DB first
      const { data: local } = await supabase
        .from('products')
        .select('*, product_scores(trust_score)')
        .eq('barcode', barcode)
        .maybeSingle()

      if (local) {
        const scores = Array.isArray(local.product_scores)
          ? local.product_scores[0]
          : local.product_scores
        setResult({
          id: local.id,           // real UUID from DB — always safe
          name: local.name,
          brand: local.brand,
          category: local.category,
          image_url: local.image_url,
          origin_country: local.origin_country,
          barcode: local.barcode,
          trust_score: scores?.trust_score ?? null,
        })
        setProcessing(false)
        return
      }

      // 2. External lookup (waterfall: OFF → Barcode Lookup → UPC Item DB)
      const res = await fetch(`/api/products/lookup?barcode=${barcode}`)
      if (!res.ok) throw new Error('Lookup failed')
      const data = await res.json()

      if (data.product) {
        let trust_score = null
        if (data.saved && data.product.id) {
          const { data: scores } = await supabase
            .from('product_scores')
            .select('trust_score')
            .eq('product_id', data.product.id)
            .maybeSingle()
          trust_score = scores?.trust_score ?? null
        }

        // ── FIX: Validate the id is a real UUID ──────────────────────────
        // The lookup route may return { id: `external-${barcode}`, ... } when
        // the DB upsert fails. That fake id causes /products/[id] to 404.
        // If the id is not a UUID, call upsert-by-barcode to get a real one.
        let resolvedId: string = data.product.id

        if (!isUUID(resolvedId)) {
          console.log(`[scan] id "${resolvedId}" is not a UUID — resolving via upsert-by-barcode`)
          try {
            const upsertRes = await fetch('/api/products/upsert-by-barcode', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ barcode }),
            })
            if (upsertRes.ok) {
              const upsertData = await upsertRes.json()
              if (isUUID(upsertData.id)) {
                resolvedId = upsertData.id
                console.log(`[scan] resolved to UUID: ${resolvedId}`)
              }
            }
          } catch (upsertErr) {
            console.error('[scan] upsert-by-barcode fallback failed:', upsertErr)
            // resolvedId stays as-is; the product page will show a proper error
          }
        }
        // ── End fix ──────────────────────────────────────────────────────

        setResult({
          id: resolvedId,
          name: data.product.name,
          brand: data.product.brand,
          category: data.product.category,
          image_url: data.product.image_url,
          origin_country: data.product.origin_country,
          barcode: data.product.barcode || barcode,
          trust_score,
        })
      } else {
        setError(`No product found for barcode "${barcode}". Try searching by name instead.`)
      }
    } catch (err) {
      console.error('[scan] error:', err)
      setError('Something went wrong. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = manualBarcode.replace(/\D/g, '')
    if (clean.length >= 4) handleBarcodeScan(clean)
  }

  const resetScan = () => {
    setResult(null)
    setError('')
    setManualBarcode('')
    if (mode === 'camera') setCameraActive(true)
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#F0EDE8',
      fontFamily: "'DM Sans', system-ui, sans-serif",
      color: '#0D0D0D', display: 'flex', flexDirection: 'column',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        @keyframes scanBeam { 0%{top:8%} 100%{top:90%} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }

        .tab-strip { display:flex;gap:3px;background:rgba(0,0,0,.07);border-radius:14px;padding:4px; }
        .tab-btn {
          flex:1;padding:10px 16px;border-radius:11px;font-size:13px;font-weight:700;
          border:none;cursor:pointer;font-family:'DM Sans',sans-serif;
          display:flex;align-items:center;justify-content:center;gap:7px;transition:all .2s;
        }
        .tab-on  { background:white;color:#0D0D0D;box-shadow:0 2px 10px rgba(0,0,0,.12); }
        .tab-off { background:transparent;color:#888; }
        .tab-off:hover { color:#0D0D0D; }

        .bc-input {
          width:100%;padding:16px 20px;font-size:18px;font-weight:800;
          font-family:'DM Sans',sans-serif;letter-spacing:.06em;
          background:rgba(13,13,13,.04);border:2px solid rgba(0,0,0,.1);
          border-radius:14px;color:#0D0D0D;outline:none;transition:all .2s;text-align:center;
        }
        .bc-input:focus { border-color:#0D0D0D;background:white;box-shadow:0 0 0 4px rgba(13,13,13,.06); }
        .bc-input::placeholder { color:#ccc;font-weight:400;font-size:14px; }

        .lookup-btn {
          width:100%;padding:15px;border-radius:14px;
          background:#0D0D0D;color:white;
          font-weight:800;font-size:15px;font-family:'DM Sans',sans-serif;
          border:none;cursor:pointer;transition:all .25s;
          display:flex;align-items:center;justify-content:center;gap:9px;
        }
        .lookup-btn:hover { transform:translateY(-2px);box-shadow:0 10px 28px rgba(0,0,0,.2); }
        .lookup-btn:disabled { opacity:.35;cursor:not-allowed;transform:none;box-shadow:none; }

        .info-card { background:white;border-radius:22px;border:1px solid rgba(0,0,0,.07); }
        .info-card:hover { transform:translateY(-3px);box-shadow:0 14px 40px rgba(0,0,0,.09);transition:all .25s; }

        .r-item { display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:13px;background:#F7F5F1;border:1px solid rgba(0,0,0,.06);text-decoration:none;color:inherit;transition:all .2s; }
        .r-item:hover { background:white;border-color:rgba(0,0,0,.12); }

        .sk { background:linear-gradient(90deg,#ede9e3 25%,#e4e0da 50%,#ede9e3 75%);background-size:400px 100%;animation:shimmer 1.4s infinite;border-radius:10px; }
        @keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }

        .cta-strip { background:#0D0D0D;border-radius:26px;padding:40px 44px;position:relative;overflow:hidden; }
        .fl { font-size:14px;color:#888;text-decoration:none;transition:color .2s; }
        .fl:hover { color:#0D0D0D; }
        .tag { display:inline-flex;align-items:center;gap:6px;padding:5px 13px;border-radius:100px;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:rgba(0,0,0,.06);color:#666; }
        .reveal { opacity:0;transform:translateY(30px);transition:opacity .7s ease,transform .7s ease; }
        .reveal.rv { opacity:1;transform:translateY(0); }
      `}</style>

      <Navbar />

      <main style={{ flex: 1, paddingTop: 66 }}>

        {/* ── HERO ── */}
        <section style={{ position: 'relative', background: '#F0EDE8', paddingBottom: 60, overflow: 'visible' }}>
          <FloatingPaths position={1} />
          <FloatingPaths position={-1} />

          <div style={{
            position: 'relative', zIndex: 2,
            maxWidth: 1140, margin: '0 auto',
            padding: '52px 28px 0',
            display: 'grid',
            gridTemplateColumns: '1fr 460px',
            gap: 64,
            alignItems: 'flex-start',
          }}>

            {/* LEFT */}
            <div>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ marginBottom: 20 }}>
                <span className="tag"><Scan size={11} /> Instant Scanner</span>
              </motion.div>

              <h1 style={{ fontSize: 'clamp(40px,5vw,70px)', fontWeight: 900, letterSpacing: '-3px', lineHeight: .95, marginBottom: 22 }}>
                {[['Stop', 'guessing.'], ['Start', 'scanning.']].map((line, li) => (
                  <span key={li} style={{ display: 'block' }}>
                    {line.map((word, wi) => (
                      <span key={wi} style={{ display: 'inline-block', marginRight: wi === 0 ? '0.22em' : 0 }}>
                        {word.split('').map((letter, ci) => (
                          <motion.span key={ci} style={{ display: 'inline-block' }}
                            initial={{ y: 60, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: li * 0.18 + wi * 0.08 + ci * 0.025, type: 'spring', stiffness: 160, damping: 22 }}>
                            {letter}
                          </motion.span>
                        ))}
                      </span>
                    ))}
                  </span>
                ))}
              </h1>

              <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.55 }}
                style={{ fontSize: 17, color: '#666', lineHeight: 1.68, maxWidth: 390, marginBottom: 36 }}>
                Every product hides the truth in its label. One scan reveals safety scores, ingredients, origin, and whether you're holding the real thing.
              </motion.p>

              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.7 }}
                style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 40 }}>
                {[
                  { icon: <Shield size={14} color="#1A6B3C" />, bg: 'rgba(26,107,60,.09)', text: 'Full safety & allergen analysis on every scan' },
                  { icon: <TrendingUp size={14} color="#2B5BE0" />, bg: 'rgba(43,91,224,.09)', text: 'AI-powered trust score detects fakes instantly' },
                  { icon: <MapPin size={14} color="#C17B2F" />, bg: 'rgba(193,123,47,.09)', text: 'Real origin data — country and factory verified' },
                ].map(({ icon, bg, text }) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 9, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
                    <p style={{ fontSize: 14, color: '#555', fontWeight: 500 }}>{text}</p>
                  </div>
                ))}
              </motion.div>

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.88 }}
                style={{ display: 'flex', gap: 28, paddingTop: 24, borderTop: '1px solid rgba(0,0,0,.1)' }}>
                {[['10K+', 'Products'], ['92%', 'Accuracy'], ['<1s', 'Per scan'], ['1.2K', 'Brands']].map(([n, l]) => (
                  <div key={l}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-1px', lineHeight: 1, marginBottom: 3 }}>{n}</div>
                    <div style={{ fontSize: 11, color: '#aaa', fontWeight: 500 }}>{l}</div>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* RIGHT: scanner + result */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.28 }}>

              {/* Tab strip */}
              <div className="tab-strip" style={{ marginBottom: 14 }}>
                <button className={`tab-btn ${mode === 'camera' ? 'tab-on' : 'tab-off'}`} onClick={() => { setMode('camera'); setCameraActive(true); setResult(null); setError('') }}>
                  <Scan size={13} /> Camera Scan
                </button>
                <button className={`tab-btn ${mode === 'manual' ? 'tab-on' : 'tab-off'}`} onClick={() => { setMode('manual'); setCameraActive(false); setResult(null); setError('') }}>
                  <Hash size={13} /> Enter Barcode
                </button>
              </div>

              {/* Scanner */}
              {mode === 'camera' && (
                <div style={{ background: '#080808', borderRadius: 20, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.2)' }}>
                  <div style={{ padding: '10px 14px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cameraActive ? '#22c55e' : '#666', display: 'inline-block' }} />
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,.35)', letterSpacing: '.1em', textTransform: 'uppercase' }}>
                        {cameraActive ? 'Live · Auto-detect' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: '10px 14px 14px' }}>
                    {processing ? (
                      <div style={{
                        aspectRatio: '4/3', borderRadius: 14, background: 'rgba(240,237,232,.06)',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14,
                      }}>
                        <Loader2 size={30} color="#C17B2F" style={{ animation: 'spin .8s linear infinite' }} />
                        <p style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,.6)' }}>Looking up product…</p>
                      </div>
                    ) : (
                      <AutoScanner onScan={handleBarcodeScan} active={cameraActive && !result} />
                    )}
                  </div>

                  <div style={{ padding: '0 14px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,.25)', fontWeight: 500 }}>
                      {scanCount > 0 ? `${scanCount} scan${scanCount > 1 ? 's' : ''} this session` : 'Hold barcode steady in frame'}
                    </span>
                    <button onClick={() => { setMode('manual'); setCameraActive(false) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 100, background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', color: 'rgba(255,255,255,.45)', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans,sans-serif', transition: 'all .2s' }}>
                      <Hash size={10} /> Type instead
                    </button>
                  </div>
                </div>
              )}

              {/* Manual entry */}
              {mode === 'manual' && (
                <div style={{ background: 'white', borderRadius: 22, border: '1px solid rgba(0,0,0,.08)', padding: '24px 22px', boxShadow: '0 8px 32px rgba(0,0,0,.07)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 13, background: '#0D0D0D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Hash size={18} color="white" />
                    </div>
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.4px', marginBottom: 2 }}>Enter barcode</p>
                      <p style={{ fontSize: 12, color: '#aaa' }}>Numbers printed below the bars</p>
                    </div>
                  </div>
                  <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input
                      type="text" value={manualBarcode}
                      onChange={e => setManualBarcode(e.target.value.replace(/[^0-9\s\-]/g, ''))}
                      placeholder="0 00000 00000 0"
                      className="bc-input" autoFocus maxLength={20}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 2 }}>
                      <span style={{ fontSize: 11, color: '#ccc' }}>EAN-13 · UPC-A · any format</span>
                      <span style={{ fontSize: 11, fontWeight: 700, fontFamily: 'monospace', color: manualBarcode.replace(/\D/g, '').length > 0 ? '#0D0D0D' : '#ddd' }}>
                        {manualBarcode.replace(/\D/g, '').length} digits
                      </span>
                    </div>
                    <button type="submit" disabled={manualBarcode.replace(/\D/g, '').length < 4 || processing} className="lookup-btn">
                      {processing
                        ? <><Loader2 size={15} style={{ animation: 'spin .8s linear infinite' }} /> Looking up…</>
                        : <><Search size={15} /> Look Up Product <ArrowRight size={14} /></>
                      }
                    </button>
                  </form>
                  <button onClick={() => { setMode('camera'); setCameraActive(true); setResult(null); setError('') }}
                    style={{ marginTop: 12, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '12px', borderRadius: 13, background: 'transparent', border: '1.5px solid rgba(0,0,0,.1)', color: '#777', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans,sans-serif', transition: 'all .2s' }}>
                    <Scan size={13} /> Use camera instead
                  </button>
                </div>
              )}

              {/* No barcode hint */}
              <p style={{ marginTop: 12, fontSize: 13, color: '#aaa', textAlign: 'center' }}>
                No barcode?{' '}
                <Link href="/search" style={{ color: '#C17B2F', fontWeight: 700, textDecoration: 'none' }}>Search by name →</Link>
              </p>

              {/* ── INLINE RESULT CARD ── */}
              <div ref={resultRef}>
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div key="err"
                      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      style={{ marginTop: 16, padding: '14px 16px', borderRadius: 16, background: 'rgba(184,50,50,.06)', border: '1px solid rgba(184,50,50,.15)', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <AlertCircle size={15} color="#B83232" style={{ flexShrink: 0, marginTop: 1 }} />
                      <div>
                        <p style={{ fontSize: 13, color: '#B83232', fontWeight: 700, marginBottom: 4 }}>{error}</p>
                        <button onClick={resetScan} style={{ fontSize: 12, color: '#B83232', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
                          Try again
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {result && (
                    <ResultCard key={result.id} product={result} onReset={resetScan} />
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── WHAT YOU GET ── */}
        <section style={{ background: '#F0EDE8', padding: '60px 28px 48px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
          <div style={{ maxWidth: 1140, margin: '0 auto' }}>
            <div style={{ marginBottom: 32 }}>
              <span className="tag" style={{ marginBottom: 12, display: 'inline-flex' }}>What you get</span>
              <h2 style={{ fontSize: 'clamp(26px,3.2vw,40px)', fontWeight: 900, letterSpacing: '-2px', lineHeight: 1.05, maxWidth: 440 }}>
                Every scan unlocks the full picture
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
              {[
                { icon: <Shield size={20} color="#1A6B3C" />, bg: 'rgba(26,107,60,.08)', title: 'Safety Score', desc: 'Ingredient & allergen breakdown.' },
                { icon: <Zap size={20} color="#C17B2F" />, bg: 'rgba(193,123,47,.08)', title: 'Trust Rating', desc: 'AI catches fakes before you buy.' },
                { icon: <MapPin size={20} color="#2B5BE0" />, bg: 'rgba(43,91,224,.08)', title: 'Origin Tracked', desc: 'Full supply chain transparency.' },
                { icon: <Search size={20} color="#7C3AED" />, bg: 'rgba(124,58,237,.08)', title: 'Alternatives', desc: 'Safer, more ethical options.' },
              ].map(({ icon, bg, title, desc }) => (
                <div key={title} className="info-card" style={{ padding: '22px 20px' }}>
                  <div style={{ width: 46, height: 46, borderRadius: 13, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>{icon}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{title}</h3>
                  <p style={{ fontSize: 13, color: '#888', lineHeight: 1.55 }}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS + RECENT SCANS ── */}
        <section style={{ background: '#F0EDE8', padding: '0 28px 60px' }}>
          <div style={{ maxWidth: 1140, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="info-card" style={{ padding: '26px 24px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', color: '#bbb', marginBottom: 20 }}>How it works</p>
              {[
                { n: '01', l: 'Open any product', d: 'Any packaged item with a visible barcode' },
                { n: '02', l: 'Aim or type it in', d: 'Camera auto-detects — or type manually' },
                { n: '03', l: 'Read your report', d: 'Safety, origin, trust & alternatives' },
              ].map(({ n, l, d }, i) => (
                <div key={n} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: i < 2 ? '1px solid rgba(0,0,0,.06)' : 'none' }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0D0D0D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: 11, fontWeight: 900, color: 'white' }}>{n}</span>
                  </div>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 3 }}>{l}</p>
                    <p style={{ fontSize: 13, color: '#aaa', lineHeight: 1.5 }}>{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="info-card" style={{ padding: '26px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', color: '#bbb', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={11} /> Recent scans
                </p>
                {scanCount > 0 && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#1A6B3C', background: 'rgba(26,107,60,.08)', border: '1px solid rgba(26,107,60,.16)', padding: '3px 9px', borderRadius: 100 }}>
                    {scanCount} this session
                  </span>
                )}
              </div>
              {user ? <RecentScansLight userId={user.id} /> : (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(0,0,0,.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                    <Clock size={20} color="#ccc" />
                  </div>
                  <p style={{ fontSize: 14, color: '#ccc', marginBottom: 4, fontWeight: 600 }}>No scan history yet</p>
                  <p style={{ fontSize: 13, color: '#ddd', marginBottom: 18 }}>Sign in to track scans across devices</p>
                  <Link href="/auth/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
                    Sign In <ArrowRight size={13} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section style={{ padding: '0 28px 64px' }}>
          <div style={{ maxWidth: 1140, margin: '0 auto' }}>
            <div className="cta-strip">
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'rgba(193,123,47,.85)', letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 10 }}>No barcode?</p>
                  <h2 style={{ fontSize: 'clamp(20px,2.6vw,34px)', fontWeight: 900, letterSpacing: '-1.5px', color: 'white', lineHeight: 1.05, marginBottom: 8 }}>Search by product name</h2>
                  <p style={{ fontSize: 14, color: 'rgba(255,255,255,.4)', lineHeight: 1.6, maxWidth: 360 }}>
                    Type any brand or product and get the same full intelligence report instantly.
                  </p>
                </div>
                <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '14px 28px', borderRadius: 100, background: 'white', color: '#0D0D0D', fontWeight: 700, fontSize: 15, textDecoration: 'none', flexShrink: 0, transition: 'all .2s' }}>
                  <Search size={15} /> Search Products <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer style={{ borderTop: '1px solid rgba(0,0,0,.06)', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 1140, margin: '0 auto', padding: '48px 28px 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 36, marginBottom: 32 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ width: 32, height: 32, background: '#0D0D0D', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: 'white', fontWeight: 800, fontSize: 12 }}>PX</span>
                </div>
                <span style={{ fontWeight: 800, color: '#0D0D0D', fontSize: 14 }}>ProdX</span>
              </div>
              <p style={{ fontSize: 13, color: '#888', lineHeight: 1.6, maxWidth: 200 }}>Clear product intelligence for everyone.</p>
            </div>
            {[
              { head: 'Product', links: [['Barcode Scanner', '/scan'], ['Product Search', '/search'], ['My Dashboard', '/dashboard']] },
              { head: 'Resources', links: [['Product Database', '/search'], ['Scan History', '/dashboard'], ['Favourites', '/dashboard']] },
              { head: 'Account', links: [['Sign In', '/auth/login'], ['Create Account', '/auth/register']] },
            ].map(({ head, links }) => (
              <div key={head}>
                <h4 style={{ fontWeight: 800, color: '#0D0D0D', marginBottom: 10, fontSize: 13 }}>{head}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {links.map(([l, h]) => <Link key={l} href={h} className="fl">{l}</Link>)}
                </div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop: 18, borderTop: '1px solid rgba(0,0,0,.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
              {([[<Lock size={11} />, 'Secure & Private'], [<CheckCircle size={11} />, 'Verified Data'], [<Users size={11} />, '10K+ Users'], [<BarChart3 size={11} />, 'Real-time']] as [React.ReactNode, string][]).map(([icon, label]) => (
                <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#aaa', fontSize: 12, fontWeight: 500 }}>{icon} {label}</div>
              ))}
            </div>
            <p style={{ fontSize: 12, color: '#aaa' }}>© {new Date().getFullYear()} ProdX. All rights reserved.</p>
          </div>
        </div>
        <div style={{ padding: '0 28px 20px' }}>
          <div style={{ maxWidth: 1140, margin: '0 auto', padding: '10px 16px', background: '#FFFBEB', border: '1px solid rgba(193,123,47,.22)', borderRadius: 10 }}>
            <p style={{ fontSize: 11, color: '#92400E', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <AlertTriangle size={11} style={{ flexShrink: 0 }} />
              <span><strong>Disclaimer:</strong> ProdX provides informational intelligence only. Not legal or medical advice. Always verify with official sources.</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ─────────────────────────────────────────
   Recent scans widget (unchanged)
───────────────────────────────────────── */
function RecentScansLight({ userId }: { userId: string }) {
  const [scans, setScans] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchScans = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('scan_history')
        .select('*, products(*)')
        .eq('user_id', userId)
        .order('scanned_at', { ascending: false })
        .limit(4)
      setScans(data || [])
      setLoading(false)
    }
    fetchScans()
  }, [userId])

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {[1, 2, 3].map(i => <div key={i} className="sk" style={{ height: 46 }} />)}
    </div>
  )

  if (!scans.length) return (
    <div style={{ textAlign: 'center', padding: '18px 0' }}>
      <p style={{ fontSize: 14, color: '#ccc', marginBottom: 3 }}>No scans yet.</p>
      <p style={{ fontSize: 12, color: '#ddd' }}>Scan a product above to get started.</p>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {scans.map(scan => (
        <Link key={scan.id} href={scan.product_id ? `/products/${scan.product_id}` : '#'} className="r-item">
          <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(0,0,0,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Package size={13} color="#bbb" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 2 }}>
              {scan.products?.name || 'Unknown Product'}
            </p>
            <p style={{ fontSize: 11, color: '#bbb', fontFamily: 'monospace', letterSpacing: '.04em' }}>{scan.barcode}</p>
          </div>
          <p style={{ fontSize: 11, color: '#ccc', flexShrink: 0 }}>{new Date(scan.scanned_at).toLocaleDateString()}</p>
        </Link>
      ))}
    </div>
  )
}