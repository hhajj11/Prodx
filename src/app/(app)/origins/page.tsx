"use client"
// FILE: src/app/origins/page.tsx  — ENHANCED VERSION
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


/* ══════════════════════════════════════════════
   CLIENT-ONLY WRAPPER
   Renders nothing on the server, children only
   after the first client-side paint. Prevents
   all hydration mismatches from components that
   use Math.random(), window, or devicePixelRatio.
══════════════════════════════════════════════ */
function ClientOnly({ children, fallback = null }: {
  children: React.ReactNode
  fallback?: React.ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  return mounted ? <>{children}</> : <>{fallback}</>
}

/* ══════════════════════════════════════════════
   SUPPLY CHAIN DATA
══════════════════════════════════════════════ */
const CHAINS = [
  {
    id: 0, product: 'Olive Oil', emoji: '🫒', color: '#C17B2F',
    bg: 'rgba(193,123,47,.08)', category: 'Food & Grocery',
    story: 'Pressed in ancient Greek groves, cold-extracted in Italian mills, then distributed across Europe.',
    steps: [
      { city: 'Athens',     country: 'Greece',      flag: '🇬🇷', lat:  37.97, lng:  23.73, role: 'Harvested',    desc: 'From sun-ripened olive trees',    icon: <Factory size={14}/> },
      { city: 'Rome',       country: 'Italy',       flag: '🇮🇹', lat:  41.90, lng:  12.50, role: 'Cold-pressed', desc: 'In a certified processing mill', icon: <Truck   size={14}/> },
      { city: 'Paris',      country: 'France',      flag: '🇫🇷', lat:  48.85, lng:   2.35, role: 'On shelf',     desc: 'Ready for you to buy',            icon: <Store   size={14}/> },
    ],
  },
  {
    id: 1, product: 'Electronics', emoji: '📱', color: '#2B5BE0',
    bg: 'rgba(43,91,224,.08)', category: 'Electronics',
    story: 'Components sourced globally, assembled in Shenzhen, routed through Singapore — delivered to your door.',
    steps: [
      { city: 'Shanghai',   country: 'China',       flag: '🇨🇳', lat:  31.23, lng: 121.47, role: 'Manufactured', desc: 'In a Shenzhen assembly plant',   icon: <Factory size={14}/> },
      { city: 'Singapore',  country: 'Singapore',   flag: '🇸🇬', lat:   1.35, lng: 103.82, role: 'Shipped',      desc: 'Via global logistics hub',       icon: <Truck   size={14}/> },
      { city: 'New York',   country: 'USA',         flag: '🇺🇸', lat:  40.71, lng: -74.01, role: 'Delivered',    desc: 'To your doorstep',               icon: <Store   size={14}/> },
    ],
  },
  {
    id: 2, product: 'Skincare', emoji: '🧴', color: '#7C3AED',
    bg: 'rgba(124,58,237,.08)', category: 'Beauty & Wellness',
    story: 'Lab-formulated in Tokyo with patented Japanese compounds, distributed through Hong Kong to the world.',
    steps: [
      { city: 'Tokyo',      country: 'Japan',       flag: '🇯🇵', lat:  35.69, lng: 139.69, role: 'Formulated',   desc: 'In a certified R&D laboratory', icon: <Factory size={14}/> },
      { city: 'Hong Kong',  country: 'HK',          flag: '🇭🇰', lat:  22.28, lng: 114.16, role: 'Distributed',  desc: 'Regional packaging & logistics', icon: <Truck   size={14}/> },
      { city: 'London',     country: 'UK',          flag: '🇬🇧', lat:  51.51, lng:  -0.13, role: 'Sold',         desc: 'At high-street retailers',       icon: <Store   size={14}/> },
    ],
  },
  {
    id: 3, product: 'Coffee', emoji: '☕', color: '#1A6B3C',
    bg: 'rgba(26,107,60,.08)', category: 'Food & Beverages',
    story: 'Single-origin Kenyan beans, roasted to perfection in Amsterdam, then enjoyed in your morning cup.',
    steps: [
      { city: 'Nairobi',    country: 'Kenya',       flag: '🇰🇪', lat:  -1.29, lng:  36.82, role: 'Grown',        desc: 'Highland farm, 1,800 m altitude', icon: <Factory size={14}/> },
      { city: 'Amsterdam',  country: 'Netherlands', flag: '🇳🇱', lat:  52.37, lng:   4.90, role: 'Roasted',      desc: 'Specialty roastery, light roast', icon: <Truck   size={14}/> },
      { city: 'Casablanca', country: 'Morocco',     flag: '🇲🇦', lat:  33.59, lng:  -7.62, role: 'In your cup',  desc: 'Café or home delivery',          icon: <Store   size={14}/> },
    ],
  },
  {
    id: 4, product: 'Textiles', emoji: '👕', color: '#DC2626',
    bg: 'rgba(220,38,38,.08)', category: 'Fashion',
    story: 'Woven in Dhaka, quality-checked in Dubai, and shipped to wardrobes across South America.',
    steps: [
      { city: 'Dhaka',      country: 'Bangladesh',  flag: '🇧🇩', lat:  23.81, lng:  90.41, role: 'Sewn',         desc: 'In a textile mill',              icon: <Factory size={14}/> },
      { city: 'Dubai',      country: 'UAE',         flag: '🇦🇪', lat:  25.20, lng:  55.27, role: 'Cleared',      desc: 'Customs & quality check',        icon: <Truck   size={14}/> },
      { city: 'São Paulo',  country: 'Brazil',      flag: '🇧🇷', lat: -23.55, lng: -46.63, role: 'Worn',         desc: 'In your wardrobe',               icon: <Store   size={14}/> },
    ],
  },
]

const GLOBE_SIZE = 940

/* ══════════════════════════════════════════════
   ANIMATED COUNTER
══════════════════════════════════════════════ */
function AnimatedNumber({ value, suffix = '' }: { value: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !inView.current) {
        inView.current = true
        const num = parseFloat(value.replace(/[^0-9.]/g, ''))
        const isFloat = value.includes('.')
        const from = 0
        const ctrl = animate(from, num, {
          duration: 1.8,
          ease: [0.16, 1, 0.3, 1],
          onUpdate(v) {
            el.textContent = isFloat ? v.toFixed(1) + suffix : Math.round(v) + suffix
          },
        })
        return () => ctrl.stop()
      }
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [value, suffix])

  return <span ref={ref}>{value}{suffix}</span>
}

/* ══════════════════════════════════════════════
   FLOATING PARTICLES
   Wrapped in ClientOnly — Math.random() must
   never run on the server.
══════════════════════════════════════════════ */
function GlobeParticles({ color }: { color: string }) {
  // All random values computed once on mount, stored in ref (stable across re-renders)
  const particles = useRef(
    Array.from({ length: 24 }, (_, i) => ({
      id: i,
      x: 80 + Math.random() * (GLOBE_SIZE - 160),
      y: 40 + Math.random() * (GLOBE_SIZE / 2 - 80),
      size: 1.2 + Math.random() * 2.4,
      duration: 6 + Math.random() * 9,
      delay: Math.random() * 8,
      dx: (Math.random() - 0.5) * 70,
      dy: (Math.random() - 0.5) * 50,
      maxOpacity: 0.12 + Math.random() * 0.28,
    }))
  )

  return (
    <>
      {particles.current.map(p => (
        <motion.div
          key={p.id}
          style={{
            position: 'absolute', left: p.x, top: p.y,
            width: p.size, height: p.size,
            borderRadius: '50%', background: color,
            pointerEvents: 'none', zIndex: 4,
          }}
          animate={{
            x: [0, p.dx, 0],
            y: [0, p.dy, 0],
            opacity: [0, p.maxOpacity, p.maxOpacity * 0.4, 0],
          }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </>
  )
}

/* ══════════════════════════════════════════════
   COBE GLOBE
══════════════════════════════════════════════ */
interface CobeGlobeProps {
  activeChain: number
  size?: number
  autoSpin?: boolean
  noFadeIn?: boolean
}

function CobeGlobe({ activeChain, size = 600, autoSpin = true, noFadeIn = false }: CobeGlobeProps) {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const phiRef     = useRef(0)
  const isDragging = useRef(false)
  const lastX      = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const chain = CHAINS[activeChain]
    const col = chain.color
    const r = parseInt(col.slice(1,3),16)/255
    const g = parseInt(col.slice(3,5),16)/255
    const b = parseInt(col.slice(5,7),16)/255
    const markers = CHAINS.flatMap(ch =>
      ch.steps.map(s => ({
        location: [s.lat, s.lng] as [number,number],
        size: ch.id === activeChain ? 0.065 : 0.024,
      }))
    )
    const dpr = Math.min(window.devicePixelRatio, 2)
    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: size * dpr, height: size * dpr,
      phi: phiRef.current, theta: 0.22,
      dark: 0, diffuse: 2.1,
      mapSamples: 20000, mapBrightness: 8.5,
      baseColor:  [0.97, 0.95, 0.92] as [number,number,number],
      markerColor:[r, g, b]           as [number,number,number],
      glowColor:  [0.95, 0.92, 0.88] as [number,number,number],
      markers,
    })
    let rafId: number
    function animate() {
      if (!isDragging.current && autoSpin) phiRef.current += 0.003
      globe.update({ phi: phiRef.current, theta: 0.22 })
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)
    if (!noFadeIn) setTimeout(() => { canvas.style.opacity = '1' }, 40)
    return () => { cancelAnimationFrame(rafId); globe.destroy() }
  }, [activeChain, size, autoSpin, noFadeIn])

  const onPointerDown = (e: React.PointerEvent) => {
    isDragging.current = true; lastX.current = e.clientX
    ;(e.currentTarget as HTMLCanvasElement).style.cursor = 'grabbing'
  }
  const onPointerUp   = (e: React.PointerEvent) => {
    isDragging.current = false
    ;(e.currentTarget as HTMLCanvasElement).style.cursor = 'grab'
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    phiRef.current += (e.clientX - lastX.current) * 0.005
    lastX.current = e.clientX
  }

  return (
    <canvas
      ref={canvasRef}
      suppressHydrationWarning
      width={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      height={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerMove={onPointerMove}
      style={{
        width: size, height: size,
        cursor: 'grab',
        opacity: noFadeIn ? 1 : 0,
        transition: noFadeIn ? 'none' : 'opacity 1.2s ease',
        borderRadius: '50%',
        touchAction: 'none',
        display: 'block',
        position: 'relative',
        zIndex: 2,
      }}
    />
  )
}

/* ══════════════════════════════════════════════
   COMBINED HERO
   ─────────────────────────────────────────────
   SCROLL MATH (key to no dead space):
   • section height = 160vh  →  60vh of scroll budget
   • sticky container = 100vh (always fills screen)
   • scrollYProgress 0→1 maps across that 60vh
   • ALL transforms use the raw scrollYProgress
     (no spring on the scroll driver — spring lag
      was making the globe appear frozen)
   • Text exits by progress 0→0.4 (first 24vh)
   • Globe drifts 0→1 using viewport units so the
     motion is always proportional to screen size
   ─────────────────────────────────────────────
   Globe positioning:
   • Starts: centered horizontally, bottom half
     peeking up from the lower viewport edge
   • Ends: translated +38vw right, +30vh down,
     scaled to 0.55, faded to 0 — fully off-focus
     so the next section has a clean entry point
══════════════════════════════════════════════ */
function CombinedHero({ activeChain }: { activeChain: number }) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  // Smooth but responsive — stiffness high enough to feel direct,
  // damping prevents overshoot. NO spring on the scroll value itself;
  // we spring the individual transforms so there's no compound lag.
  const smooth = useSpring(scrollYProgress, {
    stiffness: 80,
    damping:   22,
    mass:      0.6,
    restDelta: 0.0005,
  })

  // ── GLOBE transforms (viewport-relative so they work at any screen size)
  // x moves right ~38% of viewport width → clearly off-center by end
  const globeX = useTransform(smooth, [0, 1], ['0vw',  '38vw'])
  // y moves DOWN — globe sinks toward bottom-right
  const globeY = useTransform(smooth, [0, 1], ['0vh',  '28vh'])
  // scale down noticeably so it clearly "moves away"
  const globeScale   = useTransform(smooth, [0, 1], [1,    0.52])
  // subtle tilt gives depth
  const globeRotate  = useTransform(smooth, [0, 1], [0,    10])
  // fade out so next section isn't competing with a ghost globe
  const globeOpacity = useTransform(smooth, [0, 0.72, 1], [1, 0.55, 0])

  // Glow follows globe opacity
  const glowOpacity = useTransform(smooth, [0, 0.6, 1], [1, 0.3, 0])

  // ── TEXT exits in the first 40% of scroll travel (≈ 24vh of scroll)
  const textOpacity = useTransform(smooth, [0, 0.38], [1, 0])
  const textY       = useTransform(smooth, [0, 0.38], [0, -44])
  const textBlur    = useTransform(smooth, [0, 0.38], [0,  6])

  // Scroll hint disappears very quickly
  const hintOpacity = useTransform(smooth, [0, 0.16], [1, 0])

  const chain = CHAINS[activeChain]

  return (
    <section
      ref={sectionRef}
      // 160vh total = 100vh visible + 60vh scroll budget.
      // The sticky pin holds the visual for exactly 60vh of scroll,
      // then releases and the next section slides in naturally.
      // No dead space because every pixel of scroll drives a visible change.
      style={{ height: '160vh', position: 'relative', background: '#F0EDE8' }}
    >
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }}>

        {/* Dot-grid texture */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          backgroundImage: 'radial-gradient(rgba(0,0,0,.028) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          zIndex: 1,
        }}/>

        {/* Top-left atmospheric warm gradient */}
        <div style={{
          position: 'absolute', top: -140, left: -140, width: 720, height: 720,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(193,123,47,.05) 0%, transparent 65%)',
          pointerEvents: 'none', zIndex: 1,
        }}/>

        {/* ── HERO COPY ── */}
        <motion.div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            paddingTop: 120, textAlign: 'center',
            zIndex: 6,
            opacity: textOpacity,
            y: textY,
            filter: useTransform(textBlur, v => `blur(${v}px)`),
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '6px 18px', borderRadius: 100,
              background: 'rgba(193,123,47,.07)',
              border: '1px solid rgba(193,123,47,.18)',
              fontSize: 10.5, fontWeight: 700,
              letterSpacing: '.09em', textTransform: 'uppercase',
              color: '#C17B2F', marginBottom: 26,
              backdropFilter: 'blur(12px)',
            }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#C17B2F', boxShadow: '0 0 0 2.5px rgba(193,123,47,.25)' }}/>
            Supply Chain Transparency
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              fontSize: 'clamp(50px,7vw,96px)',
              fontWeight: 900, letterSpacing: '-4.5px',
              color: '#0D0D0D', lineHeight: 0.9, marginBottom: 28,
            }}
          >
            Every product<br/>has a{' '}
            <span style={{
              background: 'linear-gradient(135deg, #C17B2F 0%, #E09B4A 50%, #C17B2F 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>journey.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            style={{
              fontSize: 17.5, color: '#888', lineHeight: 1.72,
              maxWidth: 460, margin: '0 auto 44px',
              letterSpacing: '-0.1px',
            }}>
            ProdX traces every product from the factory floor to your hands —
            so you always know what you're buying and where it came from.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'flex', gap: 11, justifyContent: 'center', flexWrap: 'wrap' }}
          >
            <Link href="/scan" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '14px 30px', borderRadius: 100,
              background: '#0D0D0D', color: 'white',
              fontWeight: 700, fontSize: 13.5, textDecoration: 'none',
              boxShadow: '0 4px 24px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.08)',
              transition: 'transform .22s cubic-bezier(.4,0,.2,1), box-shadow .22s',
              letterSpacing: '-0.2px',
            }}
              onMouseEnter={e => { e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow='0 18px 44px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.08)' }}
              onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow='0 4px 24px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.08)' }}
            >
              <Scan size={14}/> Scan a Product <ArrowRight size={13}/>
            </Link>
            <Link href="/search" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '14px 30px', borderRadius: 100,
              border: '1.5px solid rgba(0,0,0,.12)',
              background: 'rgba(255,255,255,0.7)',
              backdropFilter: 'blur(12px)',
              color: '#0D0D0D',
              fontWeight: 600, fontSize: 13.5, textDecoration: 'none',
              boxShadow: '0 2px 12px rgba(0,0,0,.06)',
              transition: 'all .22s cubic-bezier(.4,0,.2,1)',
              letterSpacing: '-0.2px',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(0,0,0,.28)'; e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 10px 28px rgba(0,0,0,.1)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(0,0,0,.12)'; e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow='0 2px 12px rgba(0,0,0,.06)' }}
            >
              <Search size={14}/> Search Products
            </Link>
          </motion.div>
        </motion.div>

        {/* ── GLOBE ──────────────────────────────────────────────────────────
            Start position:
              • bottom: -(GLOBE_SIZE/2) → globe equator sits at viewport bottom
              • left: calc(50% - GLOBE_SIZE/2) → horizontally centered
            The motion.div x/y/scale/rotate are all in viewport units or
            fractions, so they are always proportional to the screen.
            At progress=1 the globe is well off to the bottom-right and
            faded to opacity 0 — clean exit before sticky releases.
        ──────────────────────────────────────────────────────────────────── */}
        <motion.div style={{
          position: 'absolute',
          bottom: -(GLOBE_SIZE / 2),
          left: `calc(50% - ${GLOBE_SIZE / 2}px)`,
          width: GLOBE_SIZE, height: GLOBE_SIZE,
          x: globeX,
          y: globeY,
          scale: globeScale,
          rotate: globeRotate,
          opacity: globeOpacity,
          transformOrigin: 'center center',
          zIndex: 2,
        }}>
          {/* Outer atmospheric glow */}
          <motion.div style={{
            position: 'absolute', inset: -110,
            borderRadius: '50%',
            background: 'rgba(255,252,248,0.86)',
            filter: 'blur(100px)',
            opacity: glowOpacity,
            pointerEvents: 'none', zIndex: 0,
          }}/>
          {/* Inner halo */}
          <motion.div style={{
            position: 'absolute', inset: -32,
            borderRadius: '50%',
            background: 'rgba(255,250,244,0.65)',
            filter: 'blur(40px)',
            opacity: glowOpacity,
            pointerEvents: 'none', zIndex: 0,
          }}/>
          {/* Chain-color accent ring */}
          <motion.div style={{
            position: 'absolute', inset: -3,
            borderRadius: '50%',
            boxShadow: `0 0 0 1px ${chain.color}16, 0 0 70px 0 ${chain.color}0e`,
            opacity: glowOpacity,
            pointerEvents: 'none', zIndex: 3,
            transition: 'box-shadow 0.6s ease',
          }}/>

          <ClientOnly>
            <GlobeParticles color={chain.color} />
            <CobeGlobe activeChain={activeChain} size={GLOBE_SIZE} autoSpin noFadeIn />
          </ClientOnly>
        </motion.div>

        {/* Scroll hint */}
        <motion.div style={{
          position: 'absolute', bottom: '29%', left: '50%',
          translateX: '-50%', opacity: hintOpacity, zIndex: 6,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
          pointerEvents: 'none',
        }}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: '#bbb', letterSpacing: '.16em', textTransform: 'uppercase' }}>
            Scroll to explore
          </span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown size={14} color="#ccc"/>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

/* ══════════════════════════════════════════════
   CHAIN STEP CARDS — premium refinement
══════════════════════════════════════════════ */
function ChainCards({ chain, step }: { chain: typeof CHAINS[0]; step: number }) {
  const col = chain.color
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginTop: 28 }}>
      {chain.steps.map((s, i) => {
        const reached = i <= step
        const cur     = i === step
        return (
          <motion.div key={`${chain.id}-${i}`}
            animate={{
              borderColor: reached ? `${col}55` : 'rgba(0,0,0,.065)',
              background:  cur ? `${col}05` : 'white',
              boxShadow:   cur
                ? `0 12px 40px ${col}18, 0 2px 8px rgba(0,0,0,.04)`
                : '0 2px 10px rgba(0,0,0,.04)',
              y: cur ? -2 : 0,
            }}
            transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
            style={{
              padding: '20px 22px', borderRadius: 22,
              border: '1.5px solid rgba(0,0,0,.065)',
              position: 'relative', overflow: 'hidden',
            }}
          >
            {cur && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 2,
                background: `linear-gradient(90deg, transparent, ${col}, transparent)`,
                opacity: 0.6,
              }}/>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <motion.div
                animate={{
                  background: reached ? col : 'rgba(0,0,0,.065)',
                  boxShadow: cur ? `0 4px 14px ${col}40` : 'none',
                }}
                transition={{ duration: 0.38 }}
                style={{ width: 36, height: 36, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
              >
                {i < step
                  ? <CheckCircle size={15} color="white"/>
                  : <span style={{ fontSize: 11, fontWeight: 900, color: cur ? 'white' : '#bbb' }}>{i + 1}</span>
                }
              </motion.div>
              <div>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: reached ? col : '#ccc', letterSpacing: '.08em', textTransform: 'uppercase', lineHeight: 1 }}>{s.role}</div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: reached ? '#0D0D0D' : '#ccc', letterSpacing: '-.2px', lineHeight: 1.25, marginTop: 2 }}>{s.flag} {s.city}</div>
              </div>
              {cur && (
                <div style={{ marginLeft: 'auto', fontSize: 8.5, fontWeight: 700, color: col, padding: '3px 9px', borderRadius: 100, background: `${col}10`, border: `1px solid ${col}20`, whiteSpace: 'nowrap', letterSpacing: '.04em' }}>
                  <span style={{ marginRight: 3, opacity: 0.7 }}>●</span>Now
                </div>
              )}
            </div>
            <div style={{ fontSize: 12, color: reached ? '#777' : '#ccc', lineHeight: 1.6 }}>{s.country} · {s.desc}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

/* ══════════════════════════════════════════════
   REVEAL WRAPPER — scroll-triggered entrance
══════════════════════════════════════════════ */
function Reveal({ children, delay = 0, style = {} }: { children: React.ReactNode; delay?: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Check if already in viewport on mount (avoids elements stuck invisible)
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight) {
      setVisible(true)
      return
    }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect() }
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 28 }}
      transition={{ duration: 0.62, delay, ease: [0.16, 1, 0.3, 1] }}
      style={style}
    >
      {children}
    </motion.div>
  )
}

/* ══════════════════════════════════════════════
   ORIGINS PAGE
══════════════════════════════════════════════ */
export default function OriginsPage() {
  const [active, setActive] = useState(0)
  const [step,   setStep]   = useState(0)
  const chain = CHAINS[active]

  useEffect(() => {
    const t = setInterval(() => {
      setStep(s => {
        if (s < 2) return s + 1
        setActive(a => (a + 1) % CHAINS.length)
        return 0
      })
    }, 2000)
    return () => clearInterval(t)
  }, [])

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F0EDE8',
      fontFamily: "'DM Sans',system-ui,sans-serif",
      color: '#0D0D0D',
      overflowX: 'hidden',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:#F0EDE8}
        ::-webkit-scrollbar-thumb{background:#d6d2cc;border-radius:4px}

        .nav-pill{
          padding:8px 18px;border-radius:100px;
          font-size:13px;font-weight:500;color:#666;
          transition:background .18s,color .18s,transform .18s;
          text-decoration:none;letter-spacing:-.1px;
        }
        .nav-pill:hover{background:rgba(0,0,0,.06);color:#000;transform:translateY(-1px)}

        .section-divider{height:1px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.06) 20%,rgba(0,0,0,.06) 80%,transparent)}

        @keyframes pulseRing{0%{transform:scale(1);opacity:.6}100%{transform:scale(2.2);opacity:0}}

        /* Card hover lift */
        .card-hover{transition:transform .3s cubic-bezier(.4,0,.2,1),box-shadow .3s cubic-bezier(.4,0,.2,1)}
        .card-hover:hover{transform:translateY(-5px)!important;box-shadow:0 22px 56px rgba(0,0,0,.09)!important}

        /* Chain tab hover */
        .chain-tab{transition:all .22s cubic-bezier(.4,0,.2,1)}
        .chain-tab:hover{transform:translateY(-2px)}
      `}</style>

      {/* ── NAV — polished frosted glass ── */}
 <Navbar />

      {/* ── COMBINED HERO ── */}
      <CombinedHero activeChain={active}/>

      {/* ── INTERACTIVE CHAIN EXPLORER ── */}
      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: 'white' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>

          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 16px', borderRadius: 100, background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)', fontSize: 10.5, fontWeight: 700, letterSpacing: '.09em', textTransform: 'uppercase', color: '#999', marginBottom: 20 }}>
              <Globe size={10}/>&nbsp;Live global routes
            </div>
            <h2 style={{ fontSize: 'clamp(28px,3.5vw,48px)', fontWeight: 900, letterSpacing: '-2.4px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>
              Trace any product, anywhere
            </h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 420, margin: '0 auto', lineHeight: 1.72, letterSpacing: '-.1px' }}>
              Pick a category and watch the supply chain unfold — origin to destination.
            </p>
          </Reveal>

          {/* Category tabs */}
          <Reveal delay={0.06} style={{ display: 'flex', gap: 9, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 52 }}>
            {CHAINS.map((ch, i) => (
              <button key={i} onClick={() => { setActive(i); setStep(0) }}
                className="chain-tab"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '9px 22px', borderRadius: 100, fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'DM Sans,sans-serif',
                  border: `1.5px solid ${i===active ? ch.color : 'rgba(0,0,0,.08)'}`,
                  background: i===active ? ch.bg : 'white',
                  color: i===active ? ch.color : '#888',
                  boxShadow: i===active
                    ? `0 6px 22px ${ch.color}20, 0 2px 8px rgba(0,0,0,.04)`
                    : '0 2px 8px rgba(0,0,0,.04)',
                  transform: i===active ? 'translateY(-1px)' : '',
                  letterSpacing: '-0.1px',
                }}>
                <span style={{ fontSize: 16 }}>{ch.emoji}</span> {ch.product}
              </button>
            ))}
          </Reveal>

          <Reveal delay={0.1} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'center' }}>
            {/* Globe panel */}
            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <div style={{ position: 'relative', width: 440, height: 440 }}>
                {/* Orbit rings */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                  style={{
                    position: 'absolute', inset: -32, borderRadius: '50%',
                    border: `1px dashed ${chain.color}20`,
                    pointerEvents: 'none',
                  }}
                />
                <div style={{ position: 'absolute', inset: -56, borderRadius: '50%', border: '1px dashed rgba(0,0,0,.055)', pointerEvents: 'none' }}/>
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, ${chain.color}08 0%, transparent 60%)`, transition: 'background .8s', pointerEvents: 'none' }}/>
                <ClientOnly>
                  <CobeGlobe activeChain={active} size={440} autoSpin/>
                </ClientOnly>
              </div>
            </div>

            {/* Chain detail panel */}
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={active}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, background: `${chain.color}0d`, border: `1px solid ${chain.color}20`, fontSize: 10.5, fontWeight: 700, color: chain.color, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 20 }}>
                    <span style={{ fontSize: 15 }}>{chain.emoji}</span>{chain.category}
                  </div>
                  <h3 style={{ fontSize: 'clamp(20px,2.2vw,34px)', fontWeight: 900, letterSpacing: '-1.6px', color: '#0D0D0D', lineHeight: 1.04, marginBottom: 13 }}>
                    {chain.product} supply chain
                  </h3>
                  <p style={{ fontSize: 14.5, color: '#999', lineHeight: 1.72, marginBottom: 30, letterSpacing: '-0.1px' }}>{chain.story}</p>

                  {/* Step timeline */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {chain.steps.map((s, i) => {
                      const reached = i <= step
                      const cur     = i === step
                      return (
                        <div key={i} style={{ display: 'flex', gap: 16, position: 'relative' }}>
                          {i < chain.steps.length - 1 && (
                            <motion.div
                              animate={{ background: reached && step > i ? chain.color : 'rgba(0,0,0,.07)' }}
                              transition={{ duration: 0.5 }}
                              style={{ position: 'absolute', left: 19, top: 43, width: 2, height: 44, zIndex: 0 }}
                            />
                          )}
                          <div style={{ position: 'relative', zIndex: 1, flexShrink: 0, paddingTop: 2 }}>
                            <motion.div
                              animate={{
                                background: reached ? chain.color : 'rgba(0,0,0,.06)',
                                boxShadow: cur ? `0 0 0 7px ${chain.color}14, 0 4px 18px ${chain.color}30` : 'none',
                                scale: cur ? 1.06 : 1,
                              }}
                              transition={{ duration: 0.4 }}
                              style={{
                                width: 40, height: 40, borderRadius: '50%',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                border: `2px solid ${reached ? chain.color : 'rgba(0,0,0,.08)'}`,
                                transition: 'border-color .38s',
                                fontSize: 16,
                              }}
                            >
                              {reached ? s.flag : <span style={{ fontSize: 11, fontWeight: 900, color: '#ccc' }}>{i + 1}</span>}
                            </motion.div>
                            {cur && (
                              <div style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: `1.5px solid ${chain.color}50`, animation: 'pulseRing 1.9s ease-out infinite' }}/>
                            )}
                          </div>
                          <div style={{ flex: 1, paddingBottom: i < chain.steps.length - 1 ? 26 : 0, opacity: reached ? 1 : 0.28, transition: 'opacity .4s' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                              <span style={{ fontSize: 13.5, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-0.2px' }}>{s.city}</span>
                              {cur && (
                                <span style={{ fontSize: 9, fontWeight: 700, color: chain.color, background: `${chain.color}10`, border: `1px solid ${chain.color}20`, padding: '2px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                                  Now
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: chain.color, marginBottom: 2, letterSpacing: '.04em', textTransform: 'uppercase' }}>{s.role}</div>
                            <div style={{ fontSize: 12.5, color: '#aaa', lineHeight: 1.58 }}>{s.country} · {s.desc}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Verified badge */}
                  <div style={{ marginTop: 26, padding: '14px 20px', background: `${chain.color}06`, border: `1px solid ${chain.color}14`, borderRadius: 18, display: 'flex', alignItems: 'center', gap: 11 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: `${chain.color}12`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle size={16} color={chain.color}/>
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0D0D0D', letterSpacing: '-0.1px' }}>ProdX Verified Chain</div>
                      <div style={{ fontSize: 11, color: '#bbb', marginTop: 1 }}>Cross-referenced with customs & manufacturer data</div>
                    </div>
                    <div style={{ marginLeft: 'auto', fontSize: 16, fontWeight: 900, color: chain.color, letterSpacing: '-0.5px' }}>99.2%</div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>

          <Reveal delay={0.14}>
            <ChainCards chain={chain} step={step}/>
          </Reveal>
        </div>
      </section>

      {/* ── WHY IT MATTERS ── */}
      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <h2 style={{ fontSize: 'clamp(28px,3.5vw,48px)', fontWeight: 900, letterSpacing: '-2.4px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>
              Why supply chain matters
            </h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 400, margin: '0 auto', lineHeight: 1.72, letterSpacing: '-0.1px' }}>
              Most shoppers have no idea where their products come from. We change that.
            </p>
          </Reveal>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
            {[
              { icon: <Shield size={20}/>,      color: '#1A6B3C', bg: 'rgba(26,107,60,.08)',   title: 'Detect counterfeits',    desc: 'When a product claims one origin but ships from another — that is a red flag. We catch it.' },
              { icon: <Globe size={20}/>,       color: '#2B5BE0', bg: 'rgba(43,91,224,.08)',   title: 'Verify ethical sourcing', desc: 'Know whether materials were sourced from certified ethical suppliers.' },
              { icon: <MapPin size={20}/>,      color: '#C17B2F', bg: 'rgba(193,123,47,.08)',  title: 'Know what you pay for',  desc: 'Premium products often claim premium origins. We verify whether those claims hold up.' },
              { icon: <TrendingUp size={20}/>,  color: '#7C3AED', bg: 'rgba(124,58,237,.08)',  title: 'Track freshness',         desc: 'For food and skincare, a longer chain often means older stock. We show the real timeline.' },
              { icon: <Package size={20}/>,     color: '#DC2626', bg: 'rgba(220,38,38,.08)',   title: 'Support local makers',   desc: 'Discover products made closer to home — reducing carbon footprint and supporting local economies.' },
              { icon: <CheckCircle size={20}/>, color: '#0891B2', bg: 'rgba(8,145,178,.08)',   title: 'Make informed choices',  desc: "Your purchase affects real people. Knowing the origin helps you decide if you're comfortable with it." },
            ].map(({ icon, color, bg, title, desc }, i) => (
              <Reveal key={title} delay={i * 0.06}>
                <div
                  className="card-hover"
                  style={{
                    background: 'white', borderRadius: 26, padding: '30px 26px',
                    border: '1px solid rgba(0,0,0,.055)',
                    boxShadow: '0 2px 12px rgba(0,0,0,.04)',
                    cursor: 'default', height: '100%',
                  }}
                >
                  <div style={{ width: 50, height: 50, borderRadius: 15, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20, boxShadow: `0 4px 16px ${color}18` }}>{icon}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-.3px', marginBottom: 10, lineHeight: 1.2 }}>{title}</h3>
                  <p style={{ fontSize: 13.5, color: '#999', lineHeight: 1.7, letterSpacing: '-0.05px' }}>{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW PRODX TRACES ── */}
      <div className="section-divider"/>
      <section style={{ padding: '100px 32px 110px', background: 'white' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <Reveal style={{ textAlign: 'center', marginBottom: 60 }}>
            <h2 style={{ fontSize: 'clamp(26px,3.2vw,44px)', fontWeight: 900, letterSpacing: '-2px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 16 }}>
              How ProdX traces the chain
            </h2>
            <p style={{ fontSize: 16, color: '#999', maxWidth: 380, margin: '0 auto', lineHeight: 1.72, letterSpacing: '-0.1px' }}>
              Three simple steps behind every verified product journey.
            </p>
          </Reveal>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {[
              { n: '01', icon: <Scan size={20}/>,     color: '#2B5BE0', bg: 'rgba(43,91,224,.08)',  title: 'You scan or search',                 desc: 'Point your camera at any barcode — or type in a product name — to start the trace.' },
              { n: '02', icon: <BarChart3 size={20}/>, color: '#C17B2F', bg: 'rgba(193,123,47,.08)', title: 'We cross-reference global databases', desc: 'We match the barcode against manufacturer records, customs filings, and third-party supply chain data.' },
              { n: '03', icon: <MapPin size={20}/>,   color: '#1A6B3C', bg: 'rgba(26,107,60,.08)',  title: 'You get the full picture',            desc: 'Origin country, processing location, distribution hubs, and a verified authenticity score — all in seconds.' },
            ].map(({ n, icon, color, bg, title, desc }, i) => (
              <Reveal key={n} delay={i * 0.1}>
                <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', padding: '32px 0', borderBottom: i<2 ? '1px solid rgba(0,0,0,.055)' : 'none' }}>
                  <div style={{ width: 56, height: 56, borderRadius: 18, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 4px 16px ${color}18` }}>{icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 9 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#d8d4ce', letterSpacing: '.1em' }}>{n}</span>
                      <h3 style={{ fontSize: 17.5, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-.3px' }}>{title}</h3>
                    </div>
                    <p style={{ fontSize: 14.5, color: '#999', lineHeight: 1.72, letterSpacing: '-0.1px' }}>{desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <div className="section-divider"/>
      <section style={{ padding: '68px 32px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[
            { n: '10',  suffix: 'K+', l: 'Products traced',   c: '#0D0D0D' },
            { n: '50',  suffix: '+',  l: 'Countries mapped',  c: '#C17B2F' },
            { n: '99',  suffix: '.2%',l: 'Verification rate', c: '#1A6B3C' },
            { n: '2',   suffix: 's',  l: 'Per trace',         c: '#2B5BE0' },
          ].map(({ n, suffix, l, c }, i) => (
            <Reveal key={l} delay={i * 0.07}>
              <div style={{
                background: 'white', borderRadius: 24, padding: '32px 26px',
                border: '1px solid rgba(0,0,0,.05)',
                boxShadow: '0 2px 12px rgba(0,0,0,.04)',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 42, fontWeight: 900, color: c, letterSpacing: '-2px', marginBottom: 7, lineHeight: 1 }}>
                  <AnimatedNumber value={n} suffix={suffix}/>
                </div>
                <div style={{ fontSize: 12.5, color: '#bbb', fontWeight: 500, letterSpacing: '.02em' }}>{l}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <div className="section-divider"/>
      <section style={{ padding: '84px 32px 112px', background: 'white' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <Reveal>
            <div style={{ background: '#0D0D0D', borderRadius: 36, padding: '80px 64px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
              {/* Atmospheric radial glows */}
              <div style={{ position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: 640, height: 380, background: 'radial-gradient(ellipse,rgba(193,123,47,.14) 0%,transparent 66%)', pointerEvents: 'none' }}/>
              <div style={{ position: 'absolute', bottom: '-24%', right: '-5%', width: 340, height: 340, background: 'radial-gradient(circle,rgba(43,91,224,.10) 0%,transparent 66%)', pointerEvents: 'none' }}/>
              {/* Subtle grain texture */}
              <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '180px', pointerEvents: 'none' }}/>

              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 48, marginBottom: 24 }}>🌍</div>
                <h2 style={{ fontSize: 'clamp(28px,3.8vw,50px)', fontWeight: 900, letterSpacing: '-2.4px', color: 'white', lineHeight: 1.02, marginBottom: 18 }}>
                  Start tracing products today
                </h2>
                <p style={{ fontSize: 17, color: 'rgba(255,255,255,.42)', maxWidth: 400, margin: '0 auto 48px', lineHeight: 1.72, letterSpacing: '-0.1px' }}>
                  Free to use. No account needed to search. Create an account to save scans and build a trusted product library.
                </p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link href="/scan" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '15px 34px', borderRadius: 100,
                    background: 'white', color: '#0D0D0D',
                    fontWeight: 700, fontSize: 14.5, textDecoration: 'none',
                    boxShadow: '0 4px 28px rgba(255,255,255,.14)',
                    letterSpacing: '-0.2px',
                    transition: 'transform .22s cubic-bezier(.4,0,.2,1), box-shadow .22s',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow='0 16px 40px rgba(255,255,255,.22)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow='0 4px 28px rgba(255,255,255,.14)' }}>
                    <Scan size={15}/> Scan Now — Free
                  </Link>
                  <Link href="/auth/register" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '15px 34px', borderRadius: 100,
                    border: '1.5px solid rgba(255,255,255,.16)',
                    color: 'rgba(255,255,255,.88)',
                    fontWeight: 600, fontSize: 14.5, textDecoration: 'none',
                    letterSpacing: '-0.2px',
                    transition: 'border-color .2s, color .2s, transform .22s cubic-bezier(.4,0,.2,1)',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(255,255,255,.44)'; e.currentTarget.style.color='white'; e.currentTarget.style.transform='translateY(-2px)' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(255,255,255,.16)'; e.currentTarget.style.color='rgba(255,255,255,.88)'; e.currentTarget.style.transform='' }}>
                    Create Free Account <ArrowRight size={14}/>
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ padding: '28px 32px', borderTop: '1px solid rgba(0,0,0,.055)', textAlign: 'center', background: '#F0EDE8' }}>
        <p style={{ fontSize: 13, color: '#c8c2ba' }}>© {new Date().getFullYear()} ProdX · <Link href="/" style={{ color: '#b4ae a6', textDecoration: 'none' }}>Home</Link></p>
      </footer>

      {/* ── DISCLAIMER ── */}
      <div style={{ padding: '0 32px 36px', background: '#F0EDE8' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '14px 22px', background: '#FFFBEB', border: '1px solid rgba(193,123,47,.20)', borderRadius: 16 }}>
          <p style={{ fontSize: 11, color: '#92400E', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, lineHeight: 1.6 }}>
            <AlertTriangle size={11} style={{ flexShrink: 0 }}/>
            <span><strong>Disclaimer:</strong> Supply chain data is informational only. ProdX is not responsible for inaccuracies in third-party origin data. Always verify with official sources.</span>
          </p>
        </div>
      </div>
    </div>
  )
}