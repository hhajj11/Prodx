"use client"
// FILE: src/app/page.tsx

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  Search, Scan, Shield, TrendingUp, Award,
  ArrowRight, Globe, CheckCircle, Users, BarChart3, Lock,
  MapPin, Package, AlertTriangle, ChevronDown, ChevronLeft, ChevronRight
} from 'lucide-react'
import Navbar from '@/components/Navbar'

/* ─────────────────────────────────────────
   HeadlineBlur
───────────────────────────────────────── */
const HEADLINE_WORDS = [
  { text: 'Know',   color: '#0D0D0D', break: false },
  { text: 'what',   color: '#0D0D0D', break: true  },
  { text: "you're", color: '#0D0D0D', break: false },
  { text: 'really', color: '#2B5BE0', break: true  },
  { text: 'buying', color: '#0D0D0D', break: false },
]

const HB_FROM = { filter: 'blur(12px)', opacity: 0, y: -44 }
const HB_TO   = [{ filter: 'blur(5px)', opacity: 0.5, y: 6 }, { filter: 'blur(0px)', opacity: 1, y: 0 }]
const HB_TIMES = [0, 0.45, 1]

function HeadlineBlur() {
  const [inView, setInView] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect() } }, { threshold: 0.1 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ fontSize: 'clamp(52px, 6.5vw, 84px)', fontWeight: 900, lineHeight: 1.02, letterSpacing: '-2.5px', margin: '0 0 26px', display: 'block', color: '#0D0D0D' }}>
      {HEADLINE_WORDS.map(({ text, color, break: lb }, wi) => (
        <span key={wi}>
          <motion.span
            initial={HB_FROM}
            animate={inView ? { filter: HB_TO.map(s => s.filter), opacity: HB_TO.map(s => s.opacity), y: HB_TO.map(s => s.y) } : HB_FROM}
            transition={{ duration: 0.76, times: HB_TIMES, delay: (wi * 180) / 1000, ease: 'easeOut' }}
            style={{ display: 'inline-block', color, willChange: 'transform, filter, opacity', marginRight: lb ? 0 : '0.22em' }}
          >{text}</motion.span>
          {lb && <br />}
        </span>
      ))}
    </div>
  )
}

/* ─────────────────────────────────────────
   FEATURES
───────────────────────────────────────── */
const FEATURES = [
  { n: '1', title: 'Instant Barcode Scanning', sub: 'Zero effort. Full intelligence.', desc: 'Point your camera at any product barcode and get complete safety ratings, ingredient breakdowns, counterfeit checks, and origin data — all in under a second.', stat: '< 1s', statLabel: 'per scan', href: '/scan', cta: 'Try the scanner', icon: '📷', accent: '#2B5BE0', tag: 'Core feature' },
  { n: '2', title: 'Counterfeit Detection',    sub: 'Know before you pay.',           desc: 'Our AI cross-references every barcode against manufacturer records, customs filings, and global databases to flag fakes before you spend a single dirham.',      stat: '99%',  statLabel: 'detection rate', href: '/search',  cta: 'See how it works', icon: '🛡', accent: '#1A6B3C', tag: 'AI powered' },
  { n: '3', title: 'Supply Chain Origins',     sub: 'From farm to your hands.',       desc: 'Every product tells a story. We trace the complete journey — factory, logistics hubs, distribution centres — so you know exactly where it came from.',             stat: '50+',  statLabel: 'countries mapped', href: '/origins', cta: 'Explore Origins',  icon: '🌍', accent: '#C17B2F', tag: 'Unique to ProdX' },
]

function GlossySquare({ n, active, accent, onClick }: { n: string; active: boolean; accent: string; onClick: () => void }) {
  return (
    <div onClick={onClick} style={{ position: 'relative', cursor: 'pointer', width: active ? 118 : 90, height: active ? 118 : 90, transition: 'width .5s cubic-bezier(.34,1.56,.64,1), height .5s cubic-bezier(.34,1.56,.64,1), opacity .4s ease, transform .5s cubic-bezier(.34,1.56,.64,1)', opacity: active ? 1 : 0.32, transform: active ? 'translateY(-8px)' : 'translateY(0)', flexShrink: 0 }}>
      <div style={{ position: 'absolute', inset: -18, borderRadius: 38, background: 'radial-gradient(circle, rgba(193,123,47,.5) 0%, transparent 65%)', filter: 'blur(16px)', opacity: active ? 1 : 0, transition: 'opacity .5s', pointerEvents: 'none' }}/>
      <div style={{ width: '100%', height: '100%', borderRadius: active ? 30 : 22, background: active ? 'linear-gradient(148deg, #E8940C 0%, #B96008 30%, #D07810 58%, #E8920C 80%, #C17B2F 100%)' : 'linear-gradient(148deg, #E0D4C0 0%, #C8BC9E 100%)', boxShadow: active ? '0 18px 48px rgba(193,123,47,.55), 0 6px 18px rgba(0,0,0,.2), inset 0 1.5px 0 rgba(255,255,255,.38), inset 0 -2px 0 rgba(0,0,0,.2)' : '0 3px 10px rgba(0,0,0,.1), inset 0 1px 0 rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', transition: 'border-radius .5s, background .4s, box-shadow .4s' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '52%', background: 'linear-gradient(180deg, rgba(255,255,255,.38) 0%, transparent 100%)', borderRadius: 'inherit', pointerEvents: 'none' }}/>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '34%', background: 'linear-gradient(0deg, rgba(0,0,0,.24) 0%, transparent 100%)', pointerEvents: 'none' }}/>
        <span style={{ fontSize: active ? 46 : 34, fontWeight: 900, color: 'white', letterSpacing: '-2px', lineHeight: 1, textShadow: '0 2px 12px rgba(0,0,0,.35)', position: 'relative', zIndex: 1, transition: 'font-size .4s' }}>{n}</span>
      </div>
    </div>
  )
}

function FeaturesSection() {
  const [activeIdx, setActiveIdx] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const goTo = (idx: number) => {
    setActiveIdx(idx)
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => setActiveIdx(a => (a + 1) % FEATURES.length), 4000)
  }

  useEffect(() => {
    timerRef.current = setInterval(() => setActiveIdx(a => (a + 1) % FEATURES.length), 4000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  const feat = FEATURES[activeIdx]

  return (
    <section style={{ background: '#F0EDE8', padding: '80px 28px 72px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(rgba(0,0,0,.032) 1px, transparent 1px)', backgroundSize: '30px 30px' }}/>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(ellipse 60% 50% at 50% 50%, ${feat.accent}10 0%, transparent 65%)`, transition: 'background .7s ease' }}/>
      <div style={{ maxWidth: 660, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 40 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'white', border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 2px 8px rgba(0,0,0,.06)', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', color: '#888' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#C17B2F', display: 'inline-block' }}/> What ProdX does
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 18, marginBottom: 44, height: 130 }}>
          {FEATURES.map((f, i) => <GlossySquare key={f.n} n={f.n} active={i === activeIdx} accent={f.accent} onClick={() => goTo(i)} />)}
        </div>
        <div style={{ position: 'relative', minHeight: 280, textAlign: 'center' }}>
          {FEATURES.map((f, i) => {
            const isActive = i === activeIdx
            const isBefore = i < activeIdx
            return (
              <div key={f.n} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: isActive ? 1 : 0, transform: isActive ? 'translateY(0) scale(1)' : isBefore ? 'translateY(-16px) scale(.98)' : 'translateY(16px) scale(.98)', transition: 'opacity .4s cubic-bezier(.4,0,.2,1), transform .4s cubic-bezier(.4,0,.2,1)', pointerEvents: isActive ? 'auto' : 'none' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 13px', borderRadius: 100, background: 'white', border: '1px solid rgba(0,0,0,.09)', boxShadow: '0 2px 6px rgba(0,0,0,.06)', fontSize: 11, fontWeight: 700, color: f.accent, letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 14 }}>
                  <span>{f.icon}</span> {f.tag}
                </div>
                <h2 style={{ fontSize: 'clamp(26px, 3.2vw, 46px)', fontWeight: 900, letterSpacing: '-2px', color: '#0D0D0D', lineHeight: .97, marginBottom: 8, maxWidth: 540 }}>{f.title}</h2>
                <p style={{ fontSize: 14, fontWeight: 700, color: f.accent, marginBottom: 12 }}>{f.sub}</p>
                <p style={{ fontSize: 15, color: '#666', lineHeight: 1.65, maxWidth: 500, marginBottom: 24 }}>{f.desc}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <div style={{ padding: '10px 18px', borderRadius: 14, background: 'white', border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 4px 14px rgba(0,0,0,.07)', textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: f.accent, letterSpacing: '-1px', lineHeight: 1 }}>{f.stat}</div>
                    <div style={{ fontSize: 10, color: '#aaa', fontWeight: 600, marginTop: 3, textTransform: 'uppercase', letterSpacing: '.05em' }}>{f.statLabel}</div>
                  </div>
                  <Link href={f.href} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 13, textDecoration: 'none', transition: 'all .22s' }}>{f.cta} <ArrowRight size={13}/></Link>
                </div>
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 32 }}>
          <button onClick={() => goTo((activeIdx - 1 + FEATURES.length) % FEATURES.length)} style={{ width: 34, height: 34, borderRadius: '50%', border: '1.5px solid rgba(0,0,0,.12)', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .2s', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}><ChevronLeft size={14} color="#555"/></button>
          <div style={{ display: 'flex', gap: 8 }}>
            {FEATURES.map((_, i) => <button key={i} onClick={() => goTo(i)} style={{ height: 7, borderRadius: 3.5, width: i === activeIdx ? 28 : 7, background: i === activeIdx ? '#C17B2F' : i < activeIdx ? 'rgba(193,123,47,.38)' : 'rgba(0,0,0,.15)', border: 'none', cursor: 'pointer', padding: 0, transition: 'all .4s cubic-bezier(.34,1.56,.64,1)' }}/>)}
          </div>
          <button onClick={() => goTo((activeIdx + 1) % FEATURES.length)} style={{ width: 34, height: 34, borderRadius: '50%', border: '1.5px solid rgba(0,0,0,.12)', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .2s', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}><ChevronRight size={14} color="#555"/></button>
        </div>
        <div style={{ height: 2, background: 'rgba(0,0,0,.07)', borderRadius: 1, marginTop: 18, overflow: 'hidden' }}>
          <div key={activeIdx} style={{ height: '100%', background: feat.accent, borderRadius: 1, animation: 'featureProgress 4s linear forwards' }}/>
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   SUPPLY CHAIN VISUAL
───────────────────────────────────────── */
const CHAIN_DETAILS = [
  { label: 'Olive Oil', emoji: '🫒', color: '#C17B2F', glow: 'rgba(193,123,47,.3)', bg: 'linear-gradient(135deg, #2a1a00 0%, #1a1000 100%)', nodes: [{ city: 'Athens', flag: '🇬🇷', role: 'Harvested', detail: 'Kalamata groves, organic certified' }, { city: 'Rome', flag: '🇮🇹', role: 'Cold-pressed', detail: 'First-press extraction, filtered' }, { city: 'Paris', flag: '🇫🇷', role: 'On your shelf', detail: 'Quality tested, seal intact' }] },
  { label: 'Electronics', emoji: '📱', color: '#2B5BE0', glow: 'rgba(43,91,224,.3)', bg: 'linear-gradient(135deg, #00062a 0%, #000b18 100%)', nodes: [{ city: 'Shanghai', flag: '🇨🇳', role: 'Manufactured', detail: 'TSMC facility, ISO 9001' }, { city: 'Singapore', flag: '🇸🇬', role: 'Hub transit', detail: 'Port of Singapore, customs cleared' }, { city: 'New York', flag: '🇺🇸', role: 'Delivered', detail: 'Retail-ready, warranty active' }] },
  { label: 'Coffee', emoji: '☕', color: '#1A6B3C', glow: 'rgba(26,107,60,.3)', bg: 'linear-gradient(135deg, #001a08 0%, #001205 100%)', nodes: [{ city: 'Nairobi', flag: '🇰🇪', role: 'Grown', detail: 'Single-origin, altitude 1800m' }, { city: 'Amsterdam', flag: '🇳🇱', role: 'Roasted', detail: 'Medium roast, CO₂ flushed bags' }, { city: 'Casablanca', flag: '🇲🇦', role: 'In your cup', detail: 'Freshness seal: 18 months' }] },
  { label: 'Skincare', emoji: '🧴', color: '#7C3AED', glow: 'rgba(124,58,237,.3)', bg: 'linear-gradient(135deg, #0e0020 0%, #080015 100%)', nodes: [{ city: 'Tokyo', flag: '🇯🇵', role: 'Formulated', detail: 'Dermatologist tested, hypoallergenic' }, { city: 'Dubai', flag: '🇦🇪', role: 'Distributed', detail: 'Regional HQ, cold chain maintained' }, { city: 'London', flag: '🇬🇧', role: 'Sold', detail: 'UK CPNP registered, authentic' }] },
]

function SupplyChainVisual() {
  const [activeChain, setActiveChain] = useState(0)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setActiveStep(s => {
        if (s < 2) return s + 1
        setActiveChain(a => (a + 1) % CHAIN_DETAILS.length)
        return 0
      })
    }, 2000)
    return () => clearInterval(t)
  }, [])

  const chain = CHAIN_DETAILS[activeChain]
  const col = chain.color

  return (
    <div style={{ width: '100%', borderRadius: 24, overflow: 'hidden', background: chain.bg, border: `1px solid ${col}22`, boxShadow: `0 0 0 1px rgba(255,255,255,.04), 0 24px 64px rgba(0,0,0,.3), 0 0 80px ${chain.glow}`, transition: 'background 0.8s ease, box-shadow 0.8s ease', position: 'relative' }}>
      <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: `radial-gradient(circle, ${col}28 0%, transparent 65%)`, pointerEvents: 'none', transition: 'background 0.8s ease' }}/>
      <div style={{ padding: '20px 24px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${col}18`, position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: `${col}18`, border: `1px solid ${col}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{chain.emoji}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: 'white', letterSpacing: '-.2px' }}>{chain.label}</div>
            <div style={{ fontSize: 10, fontWeight: 600, color: col, textTransform: 'uppercase', letterSpacing: '.06em' }}>Supply Chain · {activeStep + 1} of 3</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 11px', borderRadius: 100, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,.5)', letterSpacing: '.06em', textTransform: 'uppercase' }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: col, boxShadow: `0 0 8px ${col}` }}/>Live Tracking
        </div>
      </div>
      <div style={{ padding: '24px', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {chain.nodes.map((node, i) => {
            const isReached = i <= activeStep
            const isCurrent = i === activeStep
            return (
              <div key={i} style={{ display: 'flex', gap: 16, position: 'relative' }}>
                {i < chain.nodes.length - 1 && <div style={{ position: 'absolute', left: 19, top: 42, width: 2, height: 52, background: isReached && activeStep > i ? col : 'rgba(255,255,255,.08)', borderRadius: 1, transition: 'background 0.6s ease', zIndex: 0 }}/>}
                <div style={{ position: 'relative', zIndex: 1, flexShrink: 0, paddingTop: 2 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: isReached ? col : 'rgba(255,255,255,.06)', border: `2px solid ${isReached ? col : 'rgba(255,255,255,.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: isCurrent ? `0 0 0 6px ${col}22, 0 0 24px ${col}55` : 'none', transition: 'all 0.5s ease', fontSize: 15 }}>
                    {isReached ? <span style={{ fontSize: 16 }}>{node.flag}</span> : <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'rgba(255,255,255,.2)' }}/>}
                  </div>
                  {isCurrent && <div style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: `1.5px solid ${col}`, opacity: 0, animation: 'pulseRing 1.8s ease-out infinite' }}/>}
                </div>
                <div style={{ flex: 1, paddingBottom: i < chain.nodes.length - 1 ? 32 : 0, opacity: isReached ? 1 : 0.3, transform: isReached ? 'translateX(0)' : 'translateX(-4px)', transition: 'opacity 0.5s ease, transform 0.5s ease' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: 'white', letterSpacing: '-.2px' }}>{node.city}</span>
                    {isCurrent && <span style={{ fontSize: 9, fontWeight: 700, color: col, background: `${col}18`, border: `1px solid ${col}30`, padding: '2px 7px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.06em' }}>Now</span>}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: col, marginBottom: 3 }}>{node.role}</div>
                  {isReached && <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', lineHeight: 1.5 }}>{node.detail}</div>}
                </div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: 20, padding: '12px 16px', background: `${col}10`, border: `1px solid ${col}20`, borderRadius: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: `${col}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>✓</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>ProdX Verified Chain</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,.4)' }}>Cross-referenced with customs & manufacturer records</div>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, color: col }}>99.2% confidence</div>
        </div>
      </div>
      <div style={{ height: 3, background: 'rgba(255,255,255,.05)', position: 'relative' }}>
        <div style={{ height: '100%', borderRadius: 0, background: `linear-gradient(90deg, ${col}88, ${col})`, width: `${((activeStep + 1) / 3) * 100}%`, transition: 'width 0.5s cubic-bezier(.4,0,.2,1)', boxShadow: `0 0 12px ${col}` }}/>
      </div>
    </div>
  )
}

const SC_CHAINS = [
  { product:'Olive Oil',   emoji:'🫒', color:'#C17B2F', bg:'rgba(193,123,47,.08)' },
  { product:'Electronics', emoji:'📱', color:'#2B5BE0', bg:'rgba(43,91,224,.08)' },
  { product:'Skincare',    emoji:'🧴', color:'#7C3AED', bg:'rgba(124,58,237,.08)' },
  { product:'Coffee',      emoji:'☕', color:'#1A6B3C', bg:'rgba(26,107,60,.08)' },
]

function OriginsShowcase() {
  const [active, setActive] = useState(0)
  return (
    <section style={{ padding: '104px 28px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)', overflow: 'hidden' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div className="reveal" style={{ marginBottom: 56, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 14px', borderRadius: 100, background: 'rgba(193,123,47,.08)', border: '1px solid rgba(193,123,47,.2)', fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: '#C17B2F', marginBottom: 18 }}>
            <MapPin size={12} color="#C17B2F"/> New Feature · Origins
          </div>
          <h2 style={{ fontSize: 'clamp(32px,4vw,52px)', fontWeight: 900, letterSpacing: '-2.2px', color: '#0D0D0D', lineHeight: 1.03, marginBottom: 14 }}>Know exactly where your product<br/><span style={{ color: '#C17B2F' }}>comes from</span></h2>
          <p style={{ fontSize: 17, color: '#777', lineHeight: 1.68, maxWidth: 520, margin: '0 auto' }}>Every product tells a story — from the farm or factory where it was made, through distribution, to your hands.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'center' }}>
          <div className="reveal">
            <SupplyChainVisual/>
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              {SC_CHAINS.map((ch, i) => (
                <button key={i} onClick={() => setActive(i)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans,sans-serif', transition: 'all .22s', border: `1.5px solid ${i === active ? ch.color : 'rgba(0,0,0,.1)'}`, background: i === active ? ch.bg : 'transparent', color: i === active ? ch.color : '#666' }}>
                  <span style={{ fontSize: 13 }}>{ch.emoji}</span>{ch.product}
                </button>
              ))}
            </div>
          </div>
          <div className="reveal d2" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{ marginBottom: 4 }}>
              <h3 style={{ fontSize: 'clamp(20px,2.3vw,30px)', fontWeight: 900, letterSpacing: '-1.4px', color: '#0D0D0D', lineHeight: 1.05, marginBottom: 10 }}>Full transparency,<br/>every step of the way.</h3>
              <p style={{ fontSize: 14.5, color: '#888', lineHeight: 1.65 }}>From the farm or factory to your doorstep — ProdX maps the complete journey of over 10,000 products.</p>
            </div>
            {[
              { icon: <Globe size={19}/>, color: '#2B5BE0', bg: 'rgba(43,91,224,.08)', title: 'Factory origin', desc: 'See the exact country and city where your product was made.' },
              { icon: <TrendingUp size={19}/>, color: '#C17B2F', bg: 'rgba(193,123,47,.08)', title: 'Logistics route', desc: 'Trace every hub and checkpoint it passed through before reaching you.' },
              { icon: <Shield size={19}/>, color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', title: 'Authenticity verified', desc: 'AI cross-checks origin claims against barcode data to flag fakes.' },
              { icon: <MapPin size={19}/>, color: '#7C3AED', bg: 'rgba(124,58,237,.08)', title: '50+ countries mapped', desc: 'Comprehensive supply chain data across every major product category.' },
            ].map(({ icon, color, bg, title, desc }) => (
              <div key={title} style={{ display: 'flex', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 13, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0D0D0D', letterSpacing: '-.2px', marginBottom: 3 }}>{title}</div>
                  <div style={{ fontSize: 13, color: '#888', lineHeight: 1.58 }}>{desc}</div>
                </div>
              </div>
            ))}
            <Link href="/origins" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 100, border: '1.5px solid rgba(0,0,0,.12)', background: 'transparent', color: '#0D0D0D', fontWeight: 700, fontSize: 14, textDecoration: 'none', transition: 'all .22s', alignSelf: 'flex-start', marginTop: 4 }}>Explore Origins <ArrowRight size={13}/></Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   HOME PAGE
───────────────────────────────────────── */
export default function HomePage() {
  const [scrollY, setScrollY] = useState(0)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const heroRef = useRef<HTMLDivElement>(null)
  const productRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY)
    const handleMouse = (e: MouseEvent) => setMousePos({ x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 })
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('mousemove', handleMouse)
    return () => { window.removeEventListener('scroll', handleScroll); window.removeEventListener('mousemove', handleMouse) }
  }, [])

  useEffect(() => {
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible') }), { threshold: 0.13 })
    document.querySelectorAll('.reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div className="min-h-screen bg-[#F0EDE8] overflow-x-hidden" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        .pill-btn { display: inline-flex; align-items: center; gap: 8px; padding: 14px 28px; border-radius: 100px; font-weight: 700; font-size: 15px; text-decoration: none; transition: all .25s; cursor: pointer; border: none; }
        .pill-btn-dark { background: #0D0D0D; color: #F0EDE8; }
        .pill-btn-dark:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(0,0,0,.22); background: #1a1a1a; }
        .pill-btn-outline { background: transparent; color: #0D0D0D; border: 2px solid rgba(0,0,0,.25); }
        .pill-btn-outline:hover { border-color: #0D0D0D; background: rgba(0,0,0,.04); }
        .phone-body { width: 248px; height: 500px; background: linear-gradient(160deg, #1e1e1e 0%, #080808 100%); border-radius: 44px; position: relative; box-shadow: 0 0 0 1.5px rgba(255,255,255,.14), 0 0 0 3px rgba(0,0,0,.55), 0 48px 96px rgba(0,0,0,.48), 0 16px 32px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.15); transform-style: preserve-3d; }
        .phone-body::before { content: ''; position: absolute; inset: 0; border-radius: 44px; background: linear-gradient(135deg,rgba(255,255,255,.07) 0%,transparent 50%,rgba(0,0,0,.06) 100%); pointer-events: none; z-index: 20; }
        .phone-screen { position: absolute; top: 13px; left: 11px; right: 11px; bottom: 13px; background: linear-gradient(180deg, #0d1520 0%, #111c2c 100%); border-radius: 32px; overflow: hidden; }
        .phone-notch { width: 84px; height: 28px; background: #080808; border-radius: 0 0 20px 20px; margin: 0 auto; position: relative; z-index: 10; }
        .phone-notch::after { content: ''; position: absolute; top: 8px; left: 50%; transform: translateX(-50%); width: 10px; height: 10px; border-radius: 50%; background: #1a1a1a; }
        .phone-btn-vol { position:absolute; left:-3.5px; top:108px; width:3.5px; height:32px; background:linear-gradient(180deg,#2a2a2a,#1a1a1a); border-radius:2px 0 0 2px; }
        .phone-btn-vol-2 { position:absolute; left:-3.5px; top:150px; width:3.5px; height:32px; background:linear-gradient(180deg,#2a2a2a,#1a1a1a); border-radius:2px 0 0 2px; }
        .phone-btn-power { position:absolute; right:-3.5px; top:128px; width:3.5px; height:52px; background:linear-gradient(180deg,#2a2a2a,#1a1a1a); border-radius:0 2px 2px 0; }
        .screen-shine { position:absolute; top:0; left:0; right:0; height:45%; background:linear-gradient(180deg,rgba(255,255,255,.055) 0%,transparent 100%); border-radius:32px 32px 0 0; pointer-events:none; z-index:15; }
        @keyframes scanLine { 0%{top:8%;opacity:1} 100%{top:88%;opacity:0.3} }
        .scan-beam { position:absolute; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,rgba(74,222,128,.9),rgba(74,222,128,1),rgba(74,222,128,.9),transparent); box-shadow:0 0 14px rgba(74,222,128,.9); animation:scanLine 2.2s ease-in-out infinite alternate; z-index:12; }
        .info-float { position:absolute; background:white; border-radius:16px; padding:13px 16px; box-shadow:0 8px 28px rgba(0,0,0,.11),0 2px 8px rgba(0,0,0,.06); white-space:nowrap; pointer-events:none; border:1px solid rgba(0,0,0,.07); }
        .info-float:nth-child(1){animation:fc1 5s ease-in-out infinite}
        .info-float:nth-child(2){animation:fc2 5.6s ease-in-out infinite}
        .info-float:nth-child(3){animation:fc3 4.8s ease-in-out infinite}
        .info-float:nth-child(4){animation:fc4 6.1s ease-in-out infinite}
        .info-float:nth-child(5){animation:fc5 5.3s ease-in-out infinite}
        @keyframes fc1{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
        @keyframes fc2{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes fc3{0%,100%{transform:translateY(0)}50%{transform:translateY(-11px)}}
        @keyframes fc4{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes fc5{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        @keyframes spinRing { from{stroke-dashoffset:220} to{stroke-dashoffset:0} }
        .score-ring { animation: spinRing 1.4s cubic-bezier(0.4,0,0.2,1) forwards; }
        @keyframes orbitSpin { from{transform:translate(-50%,-50%) rotate(0deg)} to{transform:translate(-50%,-50%) rotate(360deg)} }
        .orbit-ring { animation: orbitSpin 24s linear infinite; }
        @keyframes glowPulse { 0%,100%{opacity:.35;transform:translate(-50%,-50%) scale(1)} 50%{opacity:.60;transform:translate(-50%,-50%) scale(1.07)} }
        .glow-blob { animation: glowPulse 5s ease-in-out infinite; }
        @keyframes pulseRing { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.9);opacity:0} }
        @keyframes featureProgress { from{width:0%} to{width:100%} }
        .stat-pill { background:white; border-radius:22px; padding:32px 28px; border:1px solid rgba(0,0,0,.06); transition:transform .28s,box-shadow .28s; position:relative; overflow:hidden; }
        .stat-pill::after { content:''; position:absolute; bottom:0; left:0; right:0; height:3px; background:var(--pill-accent,#0D0D0D); opacity:0; transition:opacity .28s; }
        .stat-pill:hover { transform:translateY(-5px); box-shadow:0 16px 48px rgba(0,0,0,.09) }
        .stat-pill:hover::after { opacity:1 }
        .tag { display:inline-flex; align-items:center; gap:6px; padding:6px 14px; border-radius:100px; font-size:12px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; background:rgba(0,0,0,.06); color:#666; }
        .cta-dark { background:#0D0D0D; border-radius:40px; padding:88px 64px; position:relative; overflow:hidden; }
        .cta-dark::before { content:''; position:absolute; top:-40%; left:50%; transform:translateX(-50%); width:700px; height:420px; background:radial-gradient(ellipse,rgba(43,91,224,.18) 0%,transparent 70%); pointer-events:none; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
        .fu { animation:fadeUp .68s cubic-bezier(.4,0,.2,1) forwards; opacity:0; }
        .d1{animation-delay:.08s} .d2{animation-delay:.20s} .d3{animation-delay:.34s} .d4{animation-delay:.48s} .d5{animation-delay:.62s}
        .reveal { opacity:0; transform:translateY(38px); transition:opacity .72s cubic-bezier(.4,0,.2,1), transform .72s cubic-bezier(.4,0,.2,1); }
        .reveal.visible { opacity:1; transform:translateY(0); }
        .reveal.d1{transition-delay:.08s} .reveal.d2{transition-delay:.18s} .reveal.d3{transition-delay:.28s} .reveal.d4{transition-delay:.38s}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}
        ::-webkit-scrollbar{width:7px} ::-webkit-scrollbar-track{background:#F0EDE8} ::-webkit-scrollbar-thumb{background:#ccc;border-radius:4px}
      `}</style>

      {/* ── Navbar (auth-aware) ── */}
      <Navbar />

      {/* HERO */}
      <section ref={heroRef} style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: 80, paddingBottom: 48, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(0,0,0,.04) 1px,transparent 1px)', backgroundSize: '38px 38px', pointerEvents: 'none' }}/>
        <div style={{ position: 'absolute', top: '8%', right: '3%', width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle,rgba(43,91,224,.07) 0%,transparent 68%)', pointerEvents: 'none' }}/>
        <div style={{ position: 'absolute', bottom: '8%', left: 0, width: 420, height: 420, borderRadius: '50%', background: 'radial-gradient(circle,rgba(26,107,60,.06) 0%,transparent 68%)', pointerEvents: 'none' }}/>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 28px', width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
          <div>
            <div className="fu d1" style={{ marginBottom: 28 }}>
              <span className="tag"><Globe size={12}/> Trusted in 50+ countries</span>
            </div>
            <HeadlineBlur/>
            <p className="fu d3" style={{ fontSize: 18, color: '#666', lineHeight: 1.68, maxWidth: 420, marginBottom: 38 }}>Scan any product barcode. Get clear safety ratings, ingredient analysis, and better alternatives in seconds.</p>
            <div className="fu d4" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 52 }}>
              <Link href="/scan" className="pill-btn pill-btn-dark"><Scan size={17}/> Scan Product Now <ArrowRight size={15}/></Link>
              <Link href="/search" className="pill-btn pill-btn-outline"><Search size={17}/> Search Products</Link>
            </div>
            <div className="fu d5" style={{ display: 'flex', gap: 32, paddingTop: 28, borderTop: '1px solid rgba(0,0,0,.1)' }}>
              {[['10K+', 'Products'], ['92%', 'Accuracy'], ['4.8★', 'Rating']].map(([n, l]) => (
                <div key={l}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.5px' }}>{n}</div>
                  <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Phone */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', minHeight: 600 }}>
            <div style={{ position: 'absolute', top: '50%', left: '50%', width: 340, height: 340, borderRadius: '50%', border: '1px dashed rgba(0,0,0,.08)', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }}/>
            <div className="orbit-ring" style={{ position: 'absolute', top: '50%', left: '50%', width: 430, height: 430, borderRadius: '50%', border: '1px dashed rgba(193,123,47,.13)', pointerEvents: 'none' }}/>
            <div className="glow-blob" style={{ position: 'absolute', top: '50%', left: '50%', width: 300, height: 360, borderRadius: '50%', background: 'radial-gradient(circle,rgba(193,123,47,.12) 0%,rgba(43,91,224,.06) 55%,transparent 70%)', filter: 'blur(48px)', pointerEvents: 'none', zIndex: 0 }}/>
            <div style={{ position: 'relative', zIndex: 5 }}>
              <div ref={productRef} className="phone-body" style={{ transform: `rotateX(${mousePos.y * -12}deg) rotateY(${mousePos.x * 12}deg) translateY(${scrollY * .15}px)`, transition: 'transform .13s ease-out' }}>
                <div className="phone-screen">
                  <div className="phone-notch"/>
                  <div className="scan-beam"/>
                  <div className="screen-shine"/>
                  <div style={{ padding: '10px 15px', position: 'relative', zIndex: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 8, color: 'rgba(255,255,255,.35)', letterSpacing: '.06em' }}>PRODX SCANNER</span>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end' }}>{[1,2,3].map(b => <div key={b} style={{ width: 3, height: 4+b*2, background: `rgba(255,255,255,${.25+b*.15})`, borderRadius: 1 }}/>)}</div>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,.05)', borderRadius: 10, padding: '8px 10px', marginBottom: 10, border: '1px solid rgba(255,255,255,.07)' }}>
                      <div style={{ color: 'white', fontSize: 11, fontWeight: 700, marginBottom: 2 }}>Dove Body Wash</div>
                      <div style={{ color: 'rgba(255,255,255,.35)', fontSize: 8 }}>Unilever · 0 111 222</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                      <div style={{ position: 'relative', width: 74, height: 74 }}>
                        <svg width="74" height="74" style={{ transform: 'rotate(-90deg)' }}>
                          <circle cx="37" cy="37" r="31" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="5"/>
                          <circle cx="37" cy="37" r="31" fill="none" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" strokeDasharray="195" strokeDashoffset="40" className="score-ring" style={{ filter: 'drop-shadow(0 0 7px rgba(74,222,128,.75))' }}/>
                        </svg>
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                          <span style={{ color: '#4ade80', fontSize: 17, fontWeight: 900 }}>82</span>
                          <span style={{ color: 'rgba(255,255,255,.35)', fontSize: 7, letterSpacing: '.08em' }}>SCORE</span>
                        </div>
                      </div>
                    </div>
                    {[['Safety',88,'#4ade80'],['Origin',72,'#60a5fa'],['Ethics',79,'#a78bfa']].map(([l,v,c]) => (
                      <div key={String(l)} style={{ marginBottom: 7 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 9, color: 'rgba(255,255,255,.45)' }}>{l}</span>
                          <span style={{ fontSize: 9, color: 'rgba(255,255,255,.7)', fontWeight: 700 }}>{v}</span>
                        </div>
                        <div style={{ height: 4, background: 'rgba(255,255,255,.07)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ width: `${v}%`, height: '100%', background: String(c), borderRadius: 2, boxShadow: `0 0 7px ${c}70` }}/>
                        </div>
                      </div>
                    ))}
                    <div style={{ marginTop: 10, padding: '7px 10px', background: 'rgba(74,222,128,.09)', borderRadius: 8, border: '1px solid rgba(74,222,128,.2)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={11} color="#4ade80"/>
                      <span style={{ fontSize: 9, color: '#4ade80', fontWeight: 700 }}>Authentic Product</span>
                    </div>
                  </div>
                </div>
                <div className="phone-btn-vol"/><div className="phone-btn-vol-2"/><div className="phone-btn-power"/>
              </div>
              {/* Float cards */}
              <div className="info-float" style={{ right: 'calc(100% + 18px)', top: 70 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(26,107,60,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Shield size={15} color="#1A6B3C"/></div>
                  <div><div style={{ fontSize: 11, color: '#999', fontWeight: 500 }}>Safety Score</div><div style={{ fontSize: 17, fontWeight: 800, color: '#1A6B3C' }}>88 / 100</div></div>
                </div>
              </div>
              <div className="info-float" style={{ left: 'calc(100% + 18px)', top: 56 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ position: 'relative', width: 40, height: 40, flexShrink: 0 }}>
                    <svg width="40" height="40" style={{ transform: 'rotate(-90deg)' }}><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(0,0,0,.07)" strokeWidth="3"/><circle cx="20" cy="20" r="16" fill="none" stroke="#1A6B3C" strokeWidth="3" strokeLinecap="round" strokeDasharray="100" strokeDashoffset="20" style={{ filter: 'drop-shadow(0 0 3px rgba(26,107,60,.5))' }}/></svg>
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 11, fontWeight: 900, color: '#1A6B3C' }}>82</span></div>
                  </div>
                  <div><div style={{ fontSize: 11, color: '#999', fontWeight: 500 }}>Trust Score</div><div style={{ fontSize: 14, fontWeight: 800, color: '#0D0D0D' }}>Excellent</div></div>
                </div>
              </div>
              <div className="info-float" style={{ left: 'calc(100% + 18px)', top: 160 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(43,91,224,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><MapPin size={15} color="#2B5BE0"/></div>
                  <div><div style={{ fontSize: 11, color: '#999', fontWeight: 500 }}>Made in</div><div style={{ fontSize: 14, fontWeight: 700, color: '#0D0D0D' }}>🇳🇱 Netherlands</div></div>
                </div>
              </div>
              <div className="info-float" style={{ right: 'calc(100% + 18px)', top: 196 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(193,123,47,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><TrendingUp size={15} color="#C17B2F"/></div>
                  <div><div style={{ fontSize: 11, color: '#999', fontWeight: 500 }}>Trust Trend</div><div style={{ fontSize: 14, fontWeight: 700, color: '#C17B2F' }}>↑ +12% this week</div></div>
                </div>
              </div>
              <div className="info-float" style={{ right: 'calc(100% + 18px)', bottom: 160 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#1A6B3C', boxShadow: '0 0 0 3px rgba(26,107,60,.22)', flexShrink: 0 }}/>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#1A6B3C' }}>✓ Authenticated</span>
                </div>
              </div>
              <div className="info-float" style={{ left: 'calc(100% + 18px)', bottom: 148 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(8,145,178,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Package size={15} color="#0891B2"/></div>
                  <div><div style={{ fontSize: 11, color: '#999', fontWeight: 500 }}>Database</div><div style={{ fontSize: 14, fontWeight: 700, color: '#0D0D0D' }}>1,200+ brands</div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: .38 }}>
          <span style={{ fontSize: 11, fontWeight: 500, letterSpacing: '.09em', textTransform: 'uppercase' }}>Scroll</span>
          <ChevronDown size={16} style={{ animation: 'bounce 2s infinite' }}/>
        </div>
      </section>

      <FeaturesSection/>

      {/* STATS */}
      <section style={{ padding: '88px 28px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 20 }}>
            {[{ n:'10K+',l:'Products Analyzed',c:'#0D0D0D',a:'#0D0D0D'},{n:'92%',l:'Accuracy Rate',c:'#2B5BE0',a:'#2B5BE0'},{n:'1.2K',l:'Brands Covered',c:'#0D0D0D',a:'#1A6B3C'},{n:'4.8★',l:'User Rating',c:'#C17B2F',a:'#C17B2F'}].map(({ n, l, c, a }, i) => (
              <div key={l} className={`stat-pill reveal d${i+1}`} style={{ ['--pill-accent' as any]: a }}>
                <div style={{ fontSize: 42, fontWeight: 900, color: c, letterSpacing: '-2px', marginBottom: 6, lineHeight: 1 }}>{n}</div>
                <div style={{ fontSize: 14, color: '#999', fontWeight: 500 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <OriginsShowcase/>

      {/* CTA */}
      <section style={{ padding: '80px 28px 104px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div className="cta-dark reveal">
            <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
              <Award size={52} color="rgba(255,255,255,.7)" style={{ marginBottom: 28 }}/>
              <h2 style={{ fontSize: 'clamp(34px,4.2vw,54px)', fontWeight: 900, letterSpacing: '-2px', color: 'white', lineHeight: 1.05, marginBottom: 18 }}>Ready to shop smarter?</h2>
              <p style={{ fontSize: 18, color: 'rgba(255,255,255,.55)', maxWidth: 480, margin: '0 auto 44px', lineHeight: 1.65 }}>Join thousands of consumers making informed purchasing decisions every day.</p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link href="/auth/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, background: 'white', color: '#0D0D0D', fontWeight: 700, fontSize: 15, textDecoration: 'none', transition: 'all .2s' }}>Create Free Account <ArrowRight size={16}/></Link>
                <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, border: '2px solid rgba(255,255,255,.2)', color: 'white', fontWeight: 600, fontSize: 15, textDecoration: 'none', transition: 'all .2s' }}>Try Without Account</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section style={{ padding: '24px 28px 32px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 28 }}>
          {([[<Lock size={15}/>, 'Secure & Private'],[<CheckCircle size={15}/>, 'Verified Data'],[<Users size={15}/>, '10K+ Users'],[<BarChart3 size={15}/>, 'Real-time Updates']] as [React.ReactNode,string][]).map(([icon,label]) => (
            <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#aaa', fontSize: 14, fontWeight: 500 }}>{icon} {label}</div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: '64px 28px 32px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, marginBottom: 48 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 34, height: 34, background: '#0D0D0D', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: 'white', fontWeight: 800, fontSize: 13 }}>PX</span></div>
                <span style={{ fontWeight: 800, color: '#0D0D0D', fontSize: 16 }}>ProdX</span>
              </div>
              <p style={{ fontSize: 14, color: '#888', lineHeight: 1.65, maxWidth: 240 }}>Clear product intelligence for everyone. Know what you're buying.</p>
            </div>
            {[{ head:'Product',links:[['Barcode Scanner','/scan'],['Product Search','/search'],['My Dashboard','/dashboard']]},{head:'Resources',links:[['Product Database','/search'],['Scan History','/dashboard'],['Favourites','/dashboard']]},{head:'Account',links:[['Sign In','/auth/login'],['Create Account','/auth/register']]}].map(({ head, links }) => (
              <div key={head}>
                <h4 style={{ fontWeight: 800, color: '#0D0D0D', marginBottom: 16, fontSize: 14 }}>{head}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {links.map(([l, h]) => <Link key={l} href={h} style={{ fontSize: 14, color: '#888', textDecoration: 'none', transition: 'color .2s' }}>{l}</Link>)}
                </div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop: 28, borderTop: '1px solid rgba(0,0,0,.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <p style={{ fontSize: 13, color: '#aaa' }}>© {new Date().getFullYear()} ProdX. All rights reserved.</p>
            <p style={{ fontSize: 12, color: '#bbb' }}>Made with clarity for informed consumers</p>
          </div>
        </div>
      </footer>

      <div style={{ padding: '0 28px 36px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '14px 20px', background: '#FFFBEB', border: '1px solid rgba(193,123,47,.25)', borderRadius: 14 }}>
          <p style={{ fontSize: 12, color: '#92400E', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0 }}/>
            <span><strong>Disclaimer:</strong> ProdX provides informational intelligence only. Results are not legal or medical advice. Always verify with official sources.</span>
          </p>
        </div>
      </div>
    </div>
  )
}