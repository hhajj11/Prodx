"use client"
// FILE: src/app/origins/page.tsx — v4
// Fix: useScroll 'container non-static' warning eliminated by switching from
// target-based scroll to window scrollY + manual section offset calculation.

import Navbar from '@/components/Navbar'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useSpring, animate } from 'framer-motion'
import createGlobe from 'cobe'
import {
  ArrowRight, Globe, Shield, MapPin, TrendingUp,
  ChevronDown, Package, Search, Scan, AlertTriangle,
  CheckCircle, BarChart3, Factory, Truck, Store
} from 'lucide-react'

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

const WHITE       = 'rgba(255,255,255,1)'
const INACTIVE_BG = 'rgba(0,0,0,0.065)'
const SHADOW_NONE = '0 0 0 0px rgba(0,0,0,0)'

function ClientOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  return mounted ? <>{children}</> : <>{fallback}</>
}

const CHAINS = [
  {
    id: 0, product: 'Olive Oil', emoji: '🫒', color: '#C17B2F',
    bg: 'rgba(193,123,47,.08)', category: 'Food & Grocery',
    story: 'Pressed in ancient Greek groves, cold-extracted in Italian mills, then distributed across Europe.',
    steps: [
      { city: 'Athens',    country: 'Greece',      flag: '🇬🇷', lat: 37.97,  lng: 23.73,   role: 'Harvested',    desc: 'From sun-ripened olive trees' },
      { city: 'Rome',      country: 'Italy',       flag: '🇮🇹', lat: 41.90,  lng: 12.50,   role: 'Cold-pressed', desc: 'In a certified processing mill' },
      { city: 'Paris',     country: 'France',      flag: '🇫🇷', lat: 48.85,  lng: 2.35,    role: 'On shelf',     desc: 'Ready for you to buy' },
    ],
  },
  {
    id: 1, product: 'Electronics', emoji: '📱', color: '#2B5BE0',
    bg: 'rgba(43,91,224,.08)', category: 'Electronics',
    story: 'Components sourced globally, assembled in Shenzhen, routed through Singapore — delivered to your door.',
    steps: [
      { city: 'Shanghai',  country: 'China',       flag: '🇨🇳', lat: 31.23,  lng: 121.47,  role: 'Manufactured', desc: 'In a Shenzhen assembly plant' },
      { city: 'Singapore', country: 'Singapore',   flag: '🇸🇬', lat: 1.35,   lng: 103.82,  role: 'Shipped',      desc: 'Via global logistics hub' },
      { city: 'New York',  country: 'USA',         flag: '🇺🇸', lat: 40.71,  lng: -74.01,  role: 'Delivered',    desc: 'To your doorstep' },
    ],
  },
  {
    id: 2, product: 'Skincare', emoji: '🧴', color: '#7C3AED',
    bg: 'rgba(124,58,237,.08)', category: 'Beauty & Wellness',
    story: 'Lab-formulated in Tokyo with patented Japanese compounds, distributed through Hong Kong to the world.',
    steps: [
      { city: 'Tokyo',     country: 'Japan',       flag: '🇯🇵', lat: 35.69,  lng: 139.69,  role: 'Formulated',   desc: 'In a certified R&D laboratory' },
      { city: 'Hong Kong', country: 'HK',          flag: '🇭🇰', lat: 22.28,  lng: 114.16,  role: 'Distributed',  desc: 'Regional packaging & logistics' },
      { city: 'London',    country: 'UK',          flag: '🇬🇧', lat: 51.51,  lng: -0.13,   role: 'Sold',         desc: 'At high-street retailers' },
    ],
  },
  {
    id: 3, product: 'Coffee', emoji: '☕', color: '#1A6B3C',
    bg: 'rgba(26,107,60,.08)', category: 'Food & Beverages',
    story: 'Single-origin Kenyan beans, roasted to perfection in Amsterdam, then enjoyed in your morning cup.',
    steps: [
      { city: 'Nairobi',   country: 'Kenya',       flag: '🇰🇪', lat: -1.29,  lng: 36.82,   role: 'Grown',        desc: 'Highland farm, 1,800 m altitude' },
      { city: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', lat: 52.37,  lng: 4.90,    role: 'Roasted',      desc: 'Specialty roastery, light roast' },
      { city: 'Casablanca',country: 'Morocco',     flag: '🇲🇦', lat: 33.59,  lng: -7.62,   role: 'In your cup',  desc: 'Café or home delivery' },
    ],
  },
  {
    id: 4, product: 'Textiles', emoji: '👕', color: '#DC2626',
    bg: 'rgba(220,38,38,.08)', category: 'Fashion',
    story: 'Woven in Dhaka, quality-checked in Dubai, and shipped to wardrobes across South America.',
    steps: [
      { city: 'Dhaka',     country: 'Bangladesh',  flag: '🇧🇩', lat: 23.81,  lng: 90.41,   role: 'Sewn',         desc: 'In a textile mill' },
      { city: 'Dubai',     country: 'UAE',         flag: '🇦🇪', lat: 25.20,  lng: 55.27,   role: 'Cleared',      desc: 'Customs & quality check' },
      { city: 'São Paulo', country: 'Brazil',      flag: '🇧🇷', lat: -23.55, lng: -46.63,  role: 'Worn',         desc: 'In your wardrobe' },
    ],
  },
]

const GLOBE_HERO_SIZE = 880

function AnimatedNumber({ value, suffix = '' }: { value: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useRef(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !inView.current) {
        inView.current = true
        const num = parseFloat(value.replace(/[^0-9.]/g, ''))
        const isFloat = value.includes('.')
        const ctrl = animate(0, num, {
          duration: 1.8, ease: [0.16, 1, 0.3, 1],
          onUpdate(v) { el.textContent = isFloat ? v.toFixed(1) + suffix : Math.round(v) + suffix },
        })
        return () => ctrl.stop()
      }
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [value, suffix])
  return <span ref={ref}>{value}{suffix}</span>
}

function GlobeParticles({ color, size }: { color: string; size: number }) {
  const particles = useRef(
    Array.from({ length: 20 }, (_, i) => ({
      id: i, x: 60 + Math.random() * (size - 120), y: 30 + Math.random() * (size / 2 - 60),
      s: 1 + Math.random() * 2.2, dur: 7 + Math.random() * 10, del: Math.random() * 8,
      dx: (Math.random() - 0.5) * 60, dy: (Math.random() - 0.5) * 40, op: 0.1 + Math.random() * 0.25,
    }))
  )
  return <>
    {particles.current.map(p => (
      <motion.div key={p.id}
        style={{ position: 'absolute', left: p.x, top: p.y, width: p.s, height: p.s, borderRadius: '50%', background: color, pointerEvents: 'none', zIndex: 4 }}
        animate={{ x: [0, p.dx, 0], y: [0, p.dy, 0], opacity: [0, p.op, p.op * 0.4, 0] }}
        transition={{ duration: p.dur, delay: p.del, repeat: Infinity, ease: 'easeInOut' }}
      />
    ))}
  </>
}

function CobeGlobe({ activeChain, size = 600, autoSpin = true, noFadeIn = false }: {
  activeChain: number; size?: number; autoSpin?: boolean; noFadeIn?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const phiRef = useRef(0)
  const isDragging = useRef(false)
  const lastX = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const col = CHAINS[activeChain].color
    const r = parseInt(col.slice(1,3),16)/255, g = parseInt(col.slice(3,5),16)/255, b = parseInt(col.slice(5,7),16)/255
    const markers = CHAINS.flatMap(ch => ch.steps.map(s => ({ location: [s.lat, s.lng] as [number,number], size: ch.id === activeChain ? 0.065 : 0.024 })))
    const dpr = Math.min(window.devicePixelRatio, 2)
    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr, width: size * dpr, height: size * dpr,
      phi: phiRef.current, theta: 0.22, dark: 0, diffuse: 2.1, mapSamples: 20000, mapBrightness: 8.5,
      baseColor: [0.97, 0.95, 0.92], markerColor: [r, g, b], glowColor: [0.95, 0.92, 0.88], markers,
    })
    let rafId: number
    function tick() { if (!isDragging.current && autoSpin) phiRef.current += 0.003; globe.update({ phi: phiRef.current, theta: 0.22 }); rafId = requestAnimationFrame(tick) }
    rafId = requestAnimationFrame(tick)
    if (!noFadeIn) setTimeout(() => { canvas.style.opacity = '1' }, 40)
    return () => { cancelAnimationFrame(rafId); globe.destroy() }
  }, [activeChain, size, autoSpin, noFadeIn])

  return (
    <canvas ref={canvasRef} suppressHydrationWarning
      width={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      height={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      onPointerDown={e => { isDragging.current = true; lastX.current = e.clientX; (e.currentTarget as HTMLCanvasElement).style.cursor = 'grabbing' }}
      onPointerUp={e => { isDragging.current = false; (e.currentTarget as HTMLCanvasElement).style.cursor = 'grab' }}
      onPointerMove={e => { if (!isDragging.current) return; phiRef.current += (e.clientX - lastX.current) * 0.005; lastX.current = e.clientX }}
      style={{ width: size, height: size, cursor: 'grab', opacity: noFadeIn ? 1 : 0, transition: noFadeIn ? 'none' : 'opacity 1.2s ease', borderRadius: '50%', touchAction: 'none', display: 'block', position: 'relative', zIndex: 2 }}
    />
  )
}

/* ══════════════════════════════════════════════
   COMBINED HERO
   ─────────────────────────────────────────────
   KEY FIX: Drop useScroll({ target }) entirely.
   Instead track window scrollY directly and
   compute 0→1 progress from the section's own
   offsetTop / offsetHeight. This eliminates the
   "container has non-static position" warning
   because we never ask Framer Motion to resolve
   a scroll container from the DOM tree.
══════════════════════════════════════════════ */
function CombinedHero({ activeChain }: { activeChain: number }) {
  const sectionRef = useRef<HTMLDivElement>(null)

  // ── Track section position in document ────────────────────────────────
  const [sectionTop,    setSectionTop]    = useState(0)
  const [sectionHeight, setSectionHeight] = useState(1) // avoid /0

  useEffect(() => {
    function measure() {
      const el = sectionRef.current; if (!el) return
      setSectionTop(el.offsetTop)
      setSectionHeight(el.offsetHeight)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // ── Window scroll — no target, no container warning ───────────────────
  const { scrollY } = useScroll()

  // Map raw pixels → 0…1 over the section's scroll range
  const scrollYProgress = useTransform(
    scrollY,
    [sectionTop, sectionTop + sectionHeight],
    [0, 1],
    { clamp: true }
  )

  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.5, restDelta: 0.0005 })

  // ── Motion values (unchanged from before) ─────────────────────────────
  const textOpacity  = useTransform(p, [0, 0.3],     [1, 0])
  const textY        = useTransform(p, [0, 0.3],     [0, -60])
  const textBlur     = useTransform(p, [0, 0.3],     [0, 8])

  const globeX       = useTransform(p, [0, 0.7],     ['0vw',  '28vw'])
  const globeY       = useTransform(p, [0, 0.7],     ['0vh',  '15vh'])
  const globeScale   = useTransform(p, [0, 0.7],     [1,      0.48])
  const globeRotate  = useTransform(p, [0, 0.7],     [0,      8])
  const globeOpacity = useTransform(p, [0, 0.75, 1], [1,      0.6,  0])
  const glowOpacity  = useTransform(p, [0, 0.6,  1], [1,      0.3,  0])

  const featureOpacity = useTransform(p, [0.3, 0.5],  [0, 1])
  const featureY       = useTransform(p, [0.3, 0.55], [40, 0])
  const featureX       = useTransform(p, [0.3, 0.55], [-20, 0])

  const hintOpacity       = useTransform(p, [0, 0.1], [1, 0])
  const bgGradientOpacity = useTransform(p, [0, 0.5], [0, 1])

  const chain = CHAINS[activeChain]

  return (
    <section ref={sectionRef} style={{ height: '200vh', position: 'relative' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', background: '#F0EDE8' }}>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(rgba(0,0,0,.028) 1px, transparent 1px)', backgroundSize: '32px 32px', zIndex: 1 }}/>
        <div style={{ position: 'absolute', top: -140, left: -140, width: 720, height: 720, borderRadius: '50%', background: 'radial-gradient(circle, rgba(193,123,47,.05) 0%, transparent 65%)', pointerEvents: 'none', zIndex: 1 }}/>
        <motion.div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1, background: 'radial-gradient(ellipse 80% 60% at 70% 80%, rgba(193,123,47,.04) 0%, transparent 60%)', opacity: bgGradientOpacity }}/>

        {/* HERO COPY */}
        <motion.div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          paddingTop: 'clamp(100px, 14vh, 140px)', textAlign: 'center',
          zIndex: 6, opacity: textOpacity, y: textY,
          filter: useTransform(textBlur, v => `blur(${v}px)`),
        }}>
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 18px', borderRadius: 100, background: 'rgba(193,123,47,.07)', border: '1px solid rgba(193,123,47,.18)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.09em', textTransform: 'uppercase', color: '#C17B2F', marginBottom: 28, backdropFilter: 'blur(12px)' }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#C17B2F', boxShadow: '0 0 0 2.5px rgba(193,123,47,.25)' }}/> Supply Chain Transparency
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontSize: 'clamp(48px, 7vw, 92px)', fontWeight: 900, letterSpacing: '-4px', color: '#0D0D0D', lineHeight: 0.88, marginBottom: 30 }}>
            Every product<br/>has a{' '}
            <span style={{ background: 'linear-gradient(135deg, #C17B2F 0%, #E09B4A 50%, #C17B2F 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>journey.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontSize: 17, color: '#8a8580', lineHeight: 1.75, maxWidth: 440, margin: '0 auto 44px', letterSpacing: '-0.15px' }}>
            ProdX traces every product from the factory floor to your hands — so you always know what you&apos;re buying and where it came from.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'flex', gap: 11, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 30px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 13.5, textDecoration: 'none', boxShadow: '0 4px 24px rgba(0,0,0,.18)', transition: 'transform .22s, box-shadow .22s' }}
              onMouseEnter={e => { e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow='0 18px 44px rgba(0,0,0,.28)' }}
              onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow='0 4px 24px rgba(0,0,0,.18)' }}>
              <Scan size={14}/> Scan a Product <ArrowRight size={13}/>
            </Link>
            <Link href="/search" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 30px', borderRadius: 100, border: '1.5px solid rgba(0,0,0,.12)', background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(12px)', color: '#0D0D0D', fontWeight: 600, fontSize: 13.5, textDecoration: 'none', transition: 'all .22s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(0,0,0,.28)'; e.currentTarget.style.transform='translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(0,0,0,.12)'; e.currentTarget.style.transform='' }}>
              <Search size={14}/> Search Products
            </Link>
          </motion.div>
        </motion.div>

        {/* FEATURE TEXT */}
        <motion.div style={{ position: 'absolute', top: '50%', left: 'clamp(32px, 5vw, 80px)', transform: 'translateY(-50%)', maxWidth: 400, zIndex: 7, opacity: featureOpacity, y: featureY, x: featureX }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 100, background: hexToRgba(chain.color, 0.05), border: `1px solid ${hexToRgba(chain.color, 0.13)}`, fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: chain.color, marginBottom: 18, transition: 'all .5s' }}>
            <Globe size={10}/> Global Trace
          </div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 38px)', fontWeight: 900, letterSpacing: '-1.8px', color: '#0D0D0D', lineHeight: 1.05, marginBottom: 14 }}>
            Full visibility,<br/><span style={{ color: chain.color, transition: 'color .5s' }}>farm to shelf.</span>
          </h2>
          <p style={{ fontSize: 15, color: '#8a8580', lineHeight: 1.7, marginBottom: 22 }}>
            Every product in our database is traced back to its origin — with verified manufacturing data, customs records, and real-time route mapping.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[{ icon: <Factory size={13}/>, text: 'Verified factory & origin data' }, { icon: <Shield size={13}/>, text: 'Counterfeit detection built-in' }, { icon: <MapPin size={13}/>, text: 'Real-time route tracking' }].map(({ icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#6b6059', fontWeight: 500 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: hexToRgba(chain.color, 0.04), border: `1px solid ${hexToRgba(chain.color, 0.08)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: chain.color, flexShrink: 0, transition: 'all .5s' }}>{icon}</div>
                {text}
              </div>
            ))}
          </div>
        </motion.div>

        {/* GLOBE */}
        <motion.div style={{
          position: 'absolute', bottom: -(GLOBE_HERO_SIZE / 2.2), left: `calc(50% - ${GLOBE_HERO_SIZE / 2}px)`,
          width: GLOBE_HERO_SIZE, height: GLOBE_HERO_SIZE,
          x: globeX, y: globeY, scale: globeScale, rotate: globeRotate, opacity: globeOpacity,
          transformOrigin: 'center center', zIndex: 2,
        }}>
          <motion.div style={{ position: 'absolute', inset: -100, borderRadius: '50%', background: 'rgba(255,252,248,0.86)', filter: 'blur(90px)', opacity: glowOpacity, pointerEvents: 'none' }}/>
          <motion.div style={{ position: 'absolute', inset: -28, borderRadius: '50%', background: 'rgba(255,250,244,0.65)', filter: 'blur(36px)', opacity: glowOpacity, pointerEvents: 'none' }}/>
          <motion.div style={{ position: 'absolute', inset: -3, borderRadius: '50%', boxShadow: `0 0 0 1px ${hexToRgba(chain.color, 0.09)}, 0 0 70px 0 ${hexToRgba(chain.color, 0.06)}`, opacity: glowOpacity, pointerEvents: 'none', zIndex: 3, transition: 'box-shadow 0.6s ease' }}/>
          <ClientOnly>
            <GlobeParticles color={chain.color} size={GLOBE_HERO_SIZE}/>
            <CobeGlobe activeChain={activeChain} size={GLOBE_HERO_SIZE} autoSpin noFadeIn/>
          </ClientOnly>
        </motion.div>

        {/* Scroll hint */}
        <motion.div style={{ position: 'absolute', bottom: '28%', left: '50%', translateX: '-50%', opacity: hintOpacity, zIndex: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, pointerEvents: 'none' }}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: '#bbb', letterSpacing: '.16em', textTransform: 'uppercase' }}>Scroll to explore</span>
          <motion.div animate={{ y: [0, 5, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}><ChevronDown size={14} color="#ccc"/></motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function ChainCards({ chain, step }: { chain: typeof CHAINS[0]; step: number }) {
  const col = chain.color
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginTop: 28 }}>
      {chain.steps.map((s, i) => {
        const reached = i <= step, cur = i === step
        return (
          <motion.div key={`${chain.id}-${i}`}
            animate={{
              borderColor: reached ? hexToRgba(col, 0.33) : 'rgba(0,0,0,.065)',
              backgroundColor: cur ? hexToRgba(col, 0.02) : WHITE,
              boxShadow: cur ? `0 12px 40px ${hexToRgba(col, 0.09)}, 0 2px 8px rgba(0,0,0,.04)` : '0 2px 10px rgba(0,0,0,.04)',
              y: cur ? -2 : 0,
            }}
            transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
            style={{ padding: '20px 22px', borderRadius: 22, border: '1.5px solid rgba(0,0,0,.065)', position: 'relative', overflow: 'hidden' }}>
            {cur && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${col}, transparent)`, opacity: 0.6 }}/>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <motion.div
                animate={{ backgroundColor: reached ? hexToRgba(col, 1) : INACTIVE_BG, boxShadow: cur ? `0 4px 14px ${hexToRgba(col, 0.25)}` : SHADOW_NONE }}
                transition={{ duration: 0.38 }}
                style={{ width: 36, height: 36, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {i < step ? <CheckCircle size={15} color="white"/> : <span style={{ fontSize: 11, fontWeight: 900, color: cur ? 'white' : '#bbb' }}>{i + 1}</span>}
              </motion.div>
              <div>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: reached ? col : '#ccc', letterSpacing: '.08em', textTransform: 'uppercase', lineHeight: 1 }}>{s.role}</div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: reached ? '#0D0D0D' : '#ccc', letterSpacing: '-.2px', lineHeight: 1.25, marginTop: 2 }}>{s.flag} {s.city}</div>
              </div>
              {cur && <div style={{ marginLeft: 'auto', fontSize: 8.5, fontWeight: 700, color: col, padding: '3px 9px', borderRadius: 100, background: hexToRgba(col, 0.06), border: `1px solid ${hexToRgba(col, 0.13)}`, whiteSpace: 'nowrap' }}><span style={{ marginRight: 3, opacity: 0.7 }}>●</span>Now</div>}
            </div>
            <div style={{ fontSize: 12, color: reached ? '#777' : '#ccc', lineHeight: 1.6 }}>{s.country} · {s.desc}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

function Reveal({ children, delay = 0, style = {} }: { children: React.ReactNode; delay?: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (el.getBoundingClientRect().top < window.innerHeight) { setVisible(true); return }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' })
    obs.observe(el); return () => obs.disconnect()
  }, [])
  return <motion.div ref={ref} initial={{ opacity: 0, y: 28 }} animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 28 }} transition={{ duration: 0.62, delay, ease: [0.16, 1, 0.3, 1] }} style={style}>{children}</motion.div>
}

export default function OriginsPage() {
  const [active, setActive] = useState(0)
  const [step,   setStep]   = useState(0)
  const chain = CHAINS[active]

  useEffect(() => {
    const t = setInterval(() => { setStep(s => { if (s < 2) return s + 1; setActive(a => (a + 1) % CHAINS.length); return 0 }) }, 2000)
    return () => clearInterval(t)
  }, [])

  return (
    <div style={{ minHeight: '100vh', position: 'relative', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#0D0D0D', overflowX: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#F0EDE8}::-webkit-scrollbar-thumb{background:#d6d2cc;border-radius:4px}
        .section-divider{height:1px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.06) 20%,rgba(0,0,0,.06) 80%,transparent)}
        @keyframes pulseRing{0%{transform:scale(1);opacity:.6}100%{transform:scale(2.2);opacity:0}}
        .card-hover{transition:transform .3s cubic-bezier(.4,0,.2,1),box-shadow .3s cubic-bezier(.4,0,.2,1)}.card-hover:hover{transform:translateY(-5px)!important;box-shadow:0 22px 56px rgba(0,0,0,.09)!important}
        .chain-tab{transition:all .22s cubic-bezier(.4,0,.2,1)}.chain-tab:hover{transform:translateY(-2px)}
      `}</style>

      <Navbar />
      <CombinedHero activeChain={active}/>

      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: 'white' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 16px', borderRadius: 100, background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.09em', textTransform: 'uppercase', color: '#999', marginBottom: 20 }}>
              <Globe size={10}/>&nbsp;Live global routes
            </div>
            <h2 style={{ fontSize: 'clamp(28px,3.5vw,48px)', fontWeight: 900, letterSpacing: '-2.4px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>Trace any product, anywhere</h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 420, margin: '0 auto', lineHeight: 1.72 }}>Pick a category and watch the supply chain unfold — origin to destination.</p>
          </Reveal>

          <Reveal delay={0.06} style={{ display: 'flex', gap: 9, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 52 }}>
            {CHAINS.map((ch, i) => (
              <button key={i} onClick={() => { setActive(i); setStep(0) }} className="chain-tab"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 22px', borderRadius: 100, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", border: `1.5px solid ${i===active?ch.color:'rgba(0,0,0,.08)'}`, background: i===active?ch.bg:'white', color: i===active?ch.color:'#888', boxShadow: i===active?`0 6px 22px ${hexToRgba(ch.color,0.13)}`:'0 2px 8px rgba(0,0,0,.04)' }}>
                <span style={{ fontSize: 16 }}>{ch.emoji}</span> {ch.product}
              </button>
            ))}
          </Reveal>

          <Reveal delay={0.1} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <div style={{ position: 'relative', width: 440, height: 440 }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 28, repeat: Infinity, ease: 'linear' }} style={{ position: 'absolute', inset: -32, borderRadius: '50%', border: `1px dashed ${hexToRgba(chain.color, 0.13)}`, pointerEvents: 'none' }}/>
                <div style={{ position: 'absolute', inset: -56, borderRadius: '50%', border: '1px dashed rgba(0,0,0,.055)', pointerEvents: 'none' }}/>
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, ${hexToRgba(chain.color, 0.03)} 0%, transparent 60%)`, transition: 'background .8s', pointerEvents: 'none' }}/>
                <ClientOnly><CobeGlobe activeChain={active} size={440} autoSpin/></ClientOnly>
              </div>
            </div>

            <div>
              <AnimatePresence mode="wait">
                <motion.div key={active} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, background: hexToRgba(chain.color, 0.05), border: `1px solid ${hexToRgba(chain.color, 0.13)}`, fontSize: 10.5, fontWeight: 700, color: chain.color, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 20 }}>
                    <span style={{ fontSize: 15 }}>{chain.emoji}</span>{chain.category}
                  </div>
                  <h3 style={{ fontSize: 'clamp(20px,2.2vw,34px)', fontWeight: 900, letterSpacing: '-1.6px', color: '#0D0D0D', lineHeight: 1.04, marginBottom: 13 }}>{chain.product} supply chain</h3>
                  <p style={{ fontSize: 14.5, color: '#999', lineHeight: 1.72, marginBottom: 30 }}>{chain.story}</p>

                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {chain.steps.map((s, i) => {
                      const reached = i <= step, cur = i === step
                      return (
                        <div key={i} style={{ display: 'flex', gap: 16, position: 'relative' }}>
                          {i < chain.steps.length - 1 && (
                            <motion.div
                              animate={{ backgroundColor: reached && step > i ? hexToRgba(chain.color, 1) : 'rgba(0,0,0,.07)' }}
                              transition={{ duration: 0.5 }}
                              style={{ position: 'absolute', left: 19, top: 43, width: 2, height: 44, zIndex: 0 }}/>
                          )}
                          <div style={{ position: 'relative', zIndex: 1, flexShrink: 0, paddingTop: 2 }}>
                            <motion.div
                              animate={{
                                backgroundColor: reached ? hexToRgba(chain.color, 1) : 'rgba(0,0,0,.06)',
                                boxShadow: cur ? `0 0 0 7px ${hexToRgba(chain.color, 0.08)}, 0 4px 18px ${hexToRgba(chain.color, 0.19)}` : SHADOW_NONE,
                                scale: cur ? 1.06 : 1,
                              }}
                              transition={{ duration: 0.4 }}
                              style={{ width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${reached ? chain.color : 'rgba(0,0,0,.08)'}`, fontSize: 16 }}>
                              {reached ? s.flag : <span style={{ fontSize: 11, fontWeight: 900, color: '#ccc' }}>{i + 1}</span>}
                            </motion.div>
                            {cur && <div style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: `1.5px solid ${hexToRgba(chain.color, 0.31)}`, animation: 'pulseRing 1.9s ease-out infinite' }}/>}
                          </div>
                          <div style={{ flex: 1, paddingBottom: i < chain.steps.length - 1 ? 26 : 0, opacity: reached ? 1 : 0.28, transition: 'opacity .4s' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                              <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0D0D0D' }}>{s.city}</span>
                              {cur && <span style={{ fontSize: 9, fontWeight: 700, color: chain.color, background: hexToRgba(chain.color, 0.06), border: `1px solid ${hexToRgba(chain.color, 0.13)}`, padding: '2px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.06em' }}>Now</span>}
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: chain.color, marginBottom: 2, letterSpacing: '.04em', textTransform: 'uppercase' }}>{s.role}</div>
                            <div style={{ fontSize: 12.5, color: '#aaa', lineHeight: 1.58 }}>{s.country} · {s.desc}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div style={{ marginTop: 26, padding: '14px 20px', background: hexToRgba(chain.color, 0.02), border: `1px solid ${hexToRgba(chain.color, 0.08)}`, borderRadius: 18, display: 'flex', alignItems: 'center', gap: 11 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: hexToRgba(chain.color, 0.07), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckCircle size={16} color={chain.color}/></div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0D0D0D' }}>ProdX Verified Chain</div>
                      <div style={{ fontSize: 11, color: '#bbb', marginTop: 1 }}>Cross-referenced with customs & manufacturer data</div>
                    </div>
                    <div style={{ marginLeft: 'auto', fontSize: 16, fontWeight: 900, color: chain.color }}>99.2%</div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>
          <Reveal delay={0.14}><ChainCards chain={chain} step={step}/></Reveal>
        </div>
      </section>

      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <h2 style={{ fontSize: 'clamp(28px,3.5vw,48px)', fontWeight: 900, letterSpacing: '-2.4px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>Why supply chain matters</h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 400, margin: '0 auto', lineHeight: 1.72 }}>Most shoppers have no idea where their products come from. We change that.</p>
          </Reveal>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
            {[
              { icon: <Shield size={20}/>,      color: '#1A6B3C', bg: 'rgba(26,107,60,.08)',  title: 'Detect counterfeits',     desc: 'When a product claims one origin but ships from another — that is a red flag. We catch it.' },
              { icon: <Globe size={20}/>,       color: '#2B5BE0', bg: 'rgba(43,91,224,.08)',  title: 'Verify ethical sourcing',  desc: 'Know whether materials were sourced from certified ethical suppliers.' },
              { icon: <MapPin size={20}/>,      color: '#C17B2F', bg: 'rgba(193,123,47,.08)', title: 'Know what you pay for',   desc: 'Premium products often claim premium origins. We verify those claims.' },
              { icon: <TrendingUp size={20}/>,  color: '#7C3AED', bg: 'rgba(124,58,237,.08)', title: 'Track freshness',          desc: 'For food and skincare, a longer chain often means older stock. We show the real timeline.' },
              { icon: <Package size={20}/>,     color: '#DC2626', bg: 'rgba(220,38,38,.08)',  title: 'Support local makers',    desc: 'Discover products made closer to home — reducing carbon footprint and supporting local economies.' },
              { icon: <CheckCircle size={20}/>, color: '#0891B2', bg: 'rgba(8,145,178,.08)',  title: 'Make informed choices',   desc: "Your purchase affects real people. Knowing the origin helps you decide." },
            ].map(({ icon, color, bg, title, desc }, i) => (
              <Reveal key={title} delay={i * 0.06}>
                <div className="card-hover" style={{ background: 'white', borderRadius: 26, padding: '30px 26px', border: '1px solid rgba(0,0,0,.055)', boxShadow: '0 2px 12px rgba(0,0,0,.04)', height: '100%' }}>
                  <div style={{ width: 50, height: 50, borderRadius: 15, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20, boxShadow: `0 4px 16px ${hexToRgba(color, 0.09)}` }}>{icon}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-.3px', marginBottom: 10, lineHeight: 1.2 }}>{title}</h3>
                  <p style={{ fontSize: 13.5, color: '#999', lineHeight: 1.7 }}>{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: 'white' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <h2 style={{ fontSize: 'clamp(26px,3.2vw,44px)', fontWeight: 900, letterSpacing: '-2px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>How ProdX traces the chain</h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 380, margin: '0 auto', lineHeight: 1.72 }}>Three simple steps behind every verified product journey.</p>
          </Reveal>
          {[
            { n: '01', icon: <Scan size={20}/>,      color: '#2B5BE0', bg: 'rgba(43,91,224,.08)',  title: 'You scan or search',                 desc: 'Point your camera at any barcode — or type in a product name — to start the trace.' },
            { n: '02', icon: <BarChart3 size={20}/>,  color: '#C17B2F', bg: 'rgba(193,123,47,.08)', title: 'We cross-reference global databases', desc: 'We match against manufacturer records, customs filings, and third-party supply chain data.' },
            { n: '03', icon: <MapPin size={20}/>,     color: '#1A6B3C', bg: 'rgba(26,107,60,.08)',  title: 'You get the full picture',            desc: 'Origin, processing, distribution hubs, and a verified authenticity score — all in seconds.' },
          ].map(({ n, icon, color, bg, title, desc }, i) => (
            <Reveal key={n} delay={i * 0.1}>
              <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', padding: '32px 0', borderBottom: i < 2 ? '1px solid rgba(0,0,0,.055)' : 'none' }}>
                <div style={{ width: 56, height: 56, borderRadius: 18, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 4px 16px ${hexToRgba(color, 0.09)}` }}>{icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 9 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#d8d4ce', letterSpacing: '.1em' }}>{n}</span>
                    <h3 style={{ fontSize: 17.5, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-.3px' }}>{title}</h3>
                  </div>
                  <p style={{ fontSize: 14.5, color: '#999', lineHeight: 1.72 }}>{desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <div className="section-divider"/>
      <section style={{ padding: '68px 32px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[{ n:'10',s:'K+',l:'Products traced',c:'#0D0D0D' },{ n:'50',s:'+',l:'Countries mapped',c:'#C17B2F' },{ n:'99',s:'.2%',l:'Verification rate',c:'#1A6B3C' },{ n:'2',s:'s',l:'Per trace',c:'#2B5BE0' }].map(({n,s,l,c},i) => (
            <Reveal key={l} delay={i * 0.07}>
              <div style={{ background: 'white', borderRadius: 24, padding: '32px 26px', border: '1px solid rgba(0,0,0,.05)', boxShadow: '0 2px 12px rgba(0,0,0,.04)', textAlign: 'center' }}>
                <div style={{ fontSize: 42, fontWeight: 900, color: c, letterSpacing: '-2px', marginBottom: 7, lineHeight: 1 }}><AnimatedNumber value={n} suffix={s}/></div>
                <div style={{ fontSize: 12.5, color: '#bbb', fontWeight: 500 }}>{l}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <div className="section-divider"/>
      <section style={{ padding: '84px 32px 112px', background: 'white' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <Reveal>
            <div style={{ background: '#0D0D0D', borderRadius: 36, padding: '80px 64px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: 640, height: 380, background: 'radial-gradient(ellipse,rgba(193,123,47,.14) 0%,transparent 66%)', pointerEvents: 'none' }}/>
              <div style={{ position: 'absolute', bottom: '-24%', right: '-5%', width: 340, height: 340, background: 'radial-gradient(circle,rgba(43,91,224,.10) 0%,transparent 66%)', pointerEvents: 'none' }}/>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 48, marginBottom: 24 }}>🌍</div>
                <h2 style={{ fontSize: 'clamp(28px,3.8vw,50px)', fontWeight: 900, letterSpacing: '-2.4px', color: 'white', lineHeight: 1.02, marginBottom: 18 }}>Start tracing products today</h2>
                <p style={{ fontSize: 17, color: 'rgba(255,255,255,.42)', maxWidth: 400, margin: '0 auto 48px', lineHeight: 1.72 }}>Free to use. No account needed. Create an account to save scans.</p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, background: 'white', color: '#0D0D0D', fontWeight: 700, fontSize: 14.5, textDecoration: 'none', boxShadow: '0 4px 28px rgba(255,255,255,.14)', transition: 'transform .22s' }}
                    onMouseEnter={e => e.currentTarget.style.transform='translateY(-3px)'} onMouseLeave={e => e.currentTarget.style.transform=''}>
                    <Scan size={15}/> Scan Now — Free
                  </Link>
                  <Link href="/auth/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, border: '1.5px solid rgba(255,255,255,.16)', color: 'rgba(255,255,255,.88)', fontWeight: 600, fontSize: 14.5, textDecoration: 'none', transition: 'all .22s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(255,255,255,.44)'; e.currentTarget.style.color='white' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(255,255,255,.16)'; e.currentTarget.style.color='rgba(255,255,255,.88)' }}>
                    Create Free Account <ArrowRight size={14}/>
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer style={{ padding: '28px 32px', borderTop: '1px solid rgba(0,0,0,.055)', textAlign: 'center', background: '#F0EDE8' }}>
        <p style={{ fontSize: 13, color: '#c8c2ba' }}>&copy; {new Date().getFullYear()} ProdX &middot; <Link href="/" style={{ color: '#b4aea6', textDecoration: 'none' }}>Home</Link></p>
      </footer>

      <div style={{ padding: '0 32px 36px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '14px 22px', background: '#FFFBEB', border: '1px solid rgba(193,123,47,.20)', borderRadius: 16 }}>
          <p style={{ fontSize: 11, color: '#92400E', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, lineHeight: 1.6 }}>
            <AlertTriangle size={11} style={{ flexShrink: 0 }}/><span><strong>Disclaimer:</strong> Supply chain data is informational only. Always verify with official sources.</span>
          </p>
        </div>
      </div>
    </div>
  )
}