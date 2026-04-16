"use client"
// FILE: src/app/page.tsx
// ─────────────────────────────────────────────────────────
// MERGED: v2 personalization-first page, but with the
// ORIGINAL hero left-column text (headline, subcopy, CTAs,
// stats) restored to match the screenshot/short version.
// Everything else — animated phone, rotating cards, all
// other sections — stays from v2.
// ─────────────────────────────────────────────────────────

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import createGlobe from 'cobe'
import {
  Search, Scan, Shield, TrendingUp,
  ArrowRight, Globe, CheckCircle, Users, Lock,
  MapPin, Package, AlertTriangle, ChevronDown, ChevronLeft, ChevronRight,
  Factory, Brain, Zap, Sparkles, Database, FileCheck, Cpu,
  User, Leaf, Fingerprint, Target, X,
} from 'lucide-react'
import Navbar from '@/components/Navbar'

/* ─────────────────────────────────────────
   UTILITIES
───────────────────────────────────────── */
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function ClientOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  return mounted ? <>{children}</> : <>{fallback}</>
}

/* ─────────────────────────────────────────
   HeadlineBlur — ORIGINAL "Know what you're really buying"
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
   ANIMATED PHONE — scan→verdict sequence (v2)
───────────────────────────────────────── */
type PhonePhase = 'scanning' | 'analyzing' | 'verdict'

function AnimatedPhone({ mousePos, scrollY }: { mousePos: { x: number; y: number }; scrollY: number }) {
  const [phase, setPhase] = useState<PhonePhase>('scanning')

  useEffect(() => {
    const seq: PhonePhase[] = ['scanning', 'analyzing', 'verdict']
    let i = 0
    const t = setInterval(() => {
      i = (i + 1) % seq.length
      setPhase(seq[i])
    }, 2800)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="phone-body" style={{ transform: `rotateX(${mousePos.y * -12}deg) rotateY(${mousePos.x * 12}deg) translateY(${scrollY * .15}px)`, transition: 'transform .13s ease-out' }}>
      <div className="phone-screen">
        <div className="phone-notch"/>
        {phase === 'scanning' && <div className="scan-beam"/>}
        <div className="screen-shine"/>
        <div style={{ padding: '10px 15px', position: 'relative', zIndex: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 8, color: 'rgba(255,255,255,.42)', letterSpacing: '.06em', fontWeight: 700 }}>
              {phase === 'scanning' && 'PRODX · SCANNING'}
              {phase === 'analyzing' && 'PRODX · ANALYZING FOR YOU'}
              {phase === 'verdict' && 'PRODX · YOUR VERDICT'}
            </span>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <div className="analyzing-dot" style={{ width: 5, height: 5, borderRadius: '50%', background: phase === 'verdict' ? '#4ade80' : '#60a5fa' }}/>
              <span style={{ fontSize: 7, color: phase === 'verdict' ? 'rgba(74,222,128,.9)' : 'rgba(96,165,250,.9)', fontWeight: 800, letterSpacing: '.05em' }}>LIVE</span>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,.05)', borderRadius: 10, padding: '8px 10px', marginBottom: 8, border: '1px solid rgba(255,255,255,.07)' }}>
            <div style={{ color: 'white', fontSize: 11, fontWeight: 700, marginBottom: 1 }}>Dove Body Wash</div>
            <div style={{ color: 'rgba(255,255,255,.35)', fontSize: 8 }}>Unilever · 0 111 222</div>
          </div>

          <AnimatePresence mode="wait">
            {phase === 'scanning' && (
              <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} style={{ paddingTop: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 70, height: 70, borderRadius: 16, background: 'rgba(96,165,250,.08)', border: '1.5px dashed rgba(96,165,250,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <Scan size={28} color="#60a5fa" style={{ animation: 'scanPulse 1.4s ease-in-out infinite' }}/>
                  </div>
                  <div style={{ fontSize: 10, color: 'rgba(96,165,250,.85)', fontWeight: 700, letterSpacing: '.05em' }}>READING BARCODE…</div>
                  <div style={{ width: '80%', height: 2, background: 'rgba(255,255,255,.06)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: '60%', height: '100%', background: '#60a5fa', borderRadius: 2, animation: 'scanProgress 1.4s ease-in-out infinite' }}/>
                  </div>
                </div>
              </motion.div>
            )}

            {phase === 'analyzing' && (
              <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} style={{ paddingTop: 6 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { label: 'Allergens', icon: <AlertTriangle size={10}/>, c: '#DC2626' },
                    { label: 'Lifestyle', icon: <Leaf size={10}/>, c: '#4ade80' },
                    { label: 'Your goals', icon: <Target size={10}/>, c: '#60a5fa' },
                    { label: 'Ingredients', icon: <Cpu size={10}/>, c: '#a78bfa' },
                  ].map((item, i) => (
                    <motion.div key={item.label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.12, duration: 0.3 }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.06)', borderRadius: 8 }}
                    >
                      <div style={{ width: 18, height: 18, borderRadius: 5, background: hexToRgba(item.c, 0.14), color: item.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{item.icon}</div>
                      <span style={{ fontSize: 9, fontWeight: 700, color: 'rgba(255,255,255,.75)', flex: 1 }}>{item.label}</span>
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.12 + 0.25, type: 'spring', stiffness: 300 }}>
                        <CheckCircle size={11} color="#4ade80"/>
                      </motion.div>
                    </motion.div>
                  ))}
                  <div style={{ textAlign: 'center', marginTop: 4, fontSize: 8, color: 'rgba(96,165,250,.85)', fontWeight: 700, letterSpacing: '.04em' }}>
                    CROSS-REFERENCING YOUR PROFILE…
                  </div>
                </div>
              </motion.div>
            )}

            {phase === 'verdict' && (
              <motion.div key="verdict" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                <motion.div
                  initial={{ scale: 0.85 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                  className="personal-verdict"
                  style={{ padding: '10px 13px', borderRadius: 11, background: 'rgba(74,222,128,.1)', border: '1.5px solid rgba(74,222,128,.38)', display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 0 3px rgba(74,222,128,.22)', flexShrink: 0 }}/>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 900, color: '#4ade80', letterSpacing: '-.1px' }}>✓ Safe for you</div>
                    <div style={{ fontSize: 8, color: 'rgba(74,222,128,.7)', marginTop: 1 }}>Matches vegan & halal profile</div>
                  </div>
                </motion.div>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
                  <div style={{ position: 'relative', width: 64, height: 64 }}>
                    <svg width="64" height="64" style={{ transform: 'rotate(-90deg)' }}>
                      <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="5"/>
                      <circle cx="32" cy="32" r="26" fill="none" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" strokeDasharray="163" strokeDashoffset="33" className="score-ring" style={{ filter: 'drop-shadow(0 0 7px rgba(74,222,128,.75))' }}/>
                    </svg>
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                      <span style={{ color: '#4ade80', fontSize: 15, fontWeight: 900 }}>82</span>
                      <span style={{ color: 'rgba(255,255,255,.38)', fontSize: 6, letterSpacing: '.08em', fontWeight: 700 }}>YOUR SCORE</span>
                    </div>
                  </div>
                </div>
                {[['Safety', 88, '#4ade80'], ['For You', 95, '#60a5fa'], ['Ethics', 79, '#a78bfa']].map(([l, v, c], idx) => (
                  <motion.div key={String(l)}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + idx * 0.08, duration: 0.3 }}
                    style={{ marginBottom: 5 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: 8, color: 'rgba(255,255,255,.5)' }}>{l}</span>
                      <span style={{ fontSize: 8, color: 'rgba(255,255,255,.75)', fontWeight: 700 }}>{v}</span>
                    </div>
                    <div style={{ height: 3, background: 'rgba(255,255,255,.07)', borderRadius: 2, overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${v}%` }}
                        transition={{ delay: 0.3 + idx * 0.08, duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                        style={{ height: '100%', background: String(c), borderRadius: 2, boxShadow: `0 0 7px ${c}70` }}
                      />
                    </div>
                  </motion.div>
                ))}
                <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(43,91,224,.12)', borderRadius: 8, border: '1px solid rgba(43,91,224,.3)' }}>
                  <div style={{ fontSize: 8, color: '#60a5fa', fontWeight: 800, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <User size={8}/> Personalized for Hamza
                  </div>
                  <div style={{ fontSize: 7.5, color: 'rgba(255,255,255,.42)', lineHeight: 1.4 }}>Vegan ✓ · Halal ✓ · No allergens ✓</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="phone-btn-vol"/><div className="phone-btn-vol-2"/><div className="phone-btn-power"/>
    </div>
  )
}

/* ─────────────────────────────────────────
   ROTATING FLOAT CARDS (around phone)
───────────────────────────────────────── */
const FLOAT_STATES = [
  [
    { side: 'right', top: 50, color: '#DC2626', icon: <AlertTriangle size={15}/>, title: 'AVOID', text: 'Contains peanuts' },
    { side: 'left',  top: 44, color: '#1A6B3C', icon: <Leaf size={15}/>,         title: 'LIFESTYLE MATCH', text: '✓ Vegan-friendly' },
    { side: 'left',  top: 165, color: '#2B5BE0', icon: <Brain size={15}/>,       title: 'AI DECISION', text: 'Safe for you' },
    { side: 'right', top: 185, color: '#C17B2F', icon: <Target size={15}/>,      title: 'GOAL FIT', text: 'Keto compatible' },
    { side: 'right', bottom: 140, color: '#1A6B3C', icon: null,                 title: null, text: 'Verified in 0.8s', dot: true },
    { side: 'left',  bottom: 130, color: '#7C3AED', icon: <Sparkles size={15}/>, title: 'BETTER MATCH', text: '2 alternatives' },
  ],
  [
    { side: 'right', top: 50, color: '#1A6B3C', icon: <CheckCircle size={15}/>, title: 'PERFECT', text: '100% your profile' },
    { side: 'left',  top: 44, color: '#C17B2F', icon: <AlertTriangle size={15}/>, title: 'HEADS UP', text: 'High sugar content' },
    { side: 'left',  top: 165, color: '#7C3AED', icon: <Fingerprint size={15}/>, title: 'PERSONAL', text: 'Analyzed for you' },
    { side: 'right', top: 185, color: '#2B5BE0', icon: <Shield size={15}/>,     title: 'AUTHENTIC', text: 'Verified real' },
    { side: 'right', bottom: 140, color: '#DC2626', icon: null, title: null, text: 'Not for dairy-free', dot: true },
    { side: 'left',  bottom: 130, color: '#1A6B3C', icon: <Leaf size={15}/>,    title: 'HALAL', text: 'Certified ✓' },
  ],
]

function RotatingFloatCards() {
  const [stateIdx, setStateIdx] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setStateIdx(s => (s + 1) % FLOAT_STATES.length), 5600)
    return () => clearInterval(t)
  }, [])

  return (
    <>
      {FLOAT_STATES[stateIdx].map((c, i) => {
        const style: React.CSSProperties = {
          ...(c.side === 'right' ? { right: 'calc(100% + 18px)' } : { left: 'calc(100% + 18px)' }),
          ...(c.top !== undefined ? { top: c.top } : {}),
          ...(c.bottom !== undefined ? { bottom: c.bottom } : {}),
        }
        return (
          <motion.div
            key={`${stateIdx}-${i}`}
            className="info-float"
            initial={{ opacity: 0, scale: 0.85, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5, delay: i * 0.08, ease: [0.34, 1.15, 0.64, 1] }}
            style={style}
          >
            {c.dot ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 9, height: 9, borderRadius: '50%', background: c.color, boxShadow: `0 0 0 3px ${hexToRgba(c.color, 0.22)}`, flexShrink: 0 }}/>
                <span style={{ fontSize: 12, fontWeight: 700, color: c.color }}>{c.text}</span>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: hexToRgba(c.color, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: c.color }}>{c.icon}</div>
                <div>
                  <div style={{ fontSize: 10, color: c.color, fontWeight: 800, letterSpacing: '.06em' }}>{c.title}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0D0D0D' }}>{c.text}</div>
                </div>
              </div>
            )}
          </motion.div>
        )
      })}
    </>
  )
}

/* ─────────────────────────────────────────
   HOW IT WORKS — 3-step flow
───────────────────────────────────────── */
const HOW_STEPS = [
  { icon: <Scan size={22}/>,        emoji: '📷', title: 'Scan',           desc: 'Point your camera at any barcode',                       color: '#2B5BE0' },
  { icon: <Fingerprint size={22}/>, emoji: '🧬', title: 'Analyze for you', desc: 'We cross-check your profile, allergies & preferences',   color: '#C17B2F' },
  { icon: <CheckCircle size={22}/>, emoji: '✅', title: 'Your verdict',    desc: 'Get a personalized decision — safe, caution, or avoid',  color: '#1A6B3C' },
]

function HowItWorksStrip() {
  return (
    <section style={{ padding: '60px 28px 72px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(0,0,0,.022) 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }}/>
      <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(43,91,224,.08)', border: '1px solid rgba(43,91,224,.18)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#2B5BE0', marginBottom: 16 }}>
            <Zap size={12}/> How it works
          </div>
          <h2 style={{ fontSize: 'clamp(28px, 3.4vw, 42px)', fontWeight: 900, letterSpacing: '-1.6px', color: '#0D0D0D', lineHeight: 1.08, marginBottom: 10 }}>
            Three steps. Personalized for you.
          </h2>
          <p style={{ fontSize: 15, color: '#888', maxWidth: 440, margin: '0 auto' }}>Results adapt to your profile — not a generic database.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0, position: 'relative', alignItems: 'stretch' }}>
          {HOW_STEPS.map((s, i) => (
            <div key={s.title} className={`reveal d${i+1} hiw-col`} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0 18px' }}>
              {i < HOW_STEPS.length - 1 && (
                <div style={{ position: 'absolute', top: 38, left: 'calc(50% + 48px)', right: 'calc(-50% + 48px)', height: 2, display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                  <div className="hiw-arrow-line" style={{ flex: 1, height: 2, background: `linear-gradient(90deg, ${hexToRgba(s.color, 0.4)} 0%, ${hexToRgba(HOW_STEPS[i+1].color, 0.4)} 100%)`, borderRadius: 2 }}/>
                  <ArrowRight size={16} style={{ color: hexToRgba(HOW_STEPS[i+1].color, 0.7), marginLeft: -4, flexShrink: 0 }}/>
                </div>
              )}
              <div className="hiw-icon" style={{
                width: 76, height: 76, borderRadius: 22,
                background: `linear-gradient(155deg, ${hexToRgba(s.color, 0.12)} 0%, ${hexToRgba(s.color, 0.04)} 100%)`,
                border: `1.5px solid ${hexToRgba(s.color, 0.2)}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 22, color: s.color, position: 'relative',
                boxShadow: `0 14px 36px -12px ${hexToRgba(s.color, 0.35)}, inset 0 1px 0 rgba(255,255,255,.8)`,
                transition: 'transform .4s cubic-bezier(.34,1.56,.64,1)',
              }}>
                <span style={{ position: 'absolute', top: -8, right: -8, fontSize: 24, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,.15))' }}>{s.emoji}</span>
                {s.icon}
                <div style={{ position: 'absolute', top: 8, left: 10, fontSize: 9, fontWeight: 900, color: hexToRgba(s.color, 0.5), letterSpacing: '.1em' }}>0{i+1}</div>
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.5px', marginBottom: 6 }}>{s.title}</h3>
              <p style={{ fontSize: 14, color: '#888', lineHeight: 1.55, maxWidth: 220 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   BUILT FOR YOU — PERSONALIZATION SECTION
───────────────────────────────────────── */
const PERSONAL_PILLARS = [
  {
    icon: <AlertTriangle size={22}/>,
    emoji: '🚨',
    title: 'Allergy detection',
    benefit: 'We flag ingredients risky for YOU',
    desc: 'Set your allergies once. Every scan checks automatically — peanuts, gluten, dairy, shellfish, and 200+ more.',
    color: '#DC2626',
    bg: 'rgba(220,38,38,.07)',
    example: '"Contains peanuts — avoid based on your profile"',
    stat: '200+', statLabel: 'allergens tracked',
  },
  {
    icon: <Leaf size={22}/>,
    emoji: '🌱',
    title: 'Lifestyle matching',
    benefit: 'Vegan? Halal? Keto? We adapt',
    desc: 'Your dietary preferences, religious requirements, and lifestyle choices are checked against every ingredient.',
    color: '#1A6B3C',
    bg: 'rgba(26,107,60,.07)',
    example: '"✓ Certified Halal — matches your preferences"',
    stat: '40+', statLabel: 'lifestyle filters',
  },
  {
    icon: <Sparkles size={22}/>,
    emoji: '✨',
    title: 'Smart alternatives',
    benefit: 'We suggest better options for you',
    desc: 'When a product isn\'t right for you, we instantly recommend alternatives that match your exact profile.',
    color: '#7C3AED',
    bg: 'rgba(124,58,237,.07)',
    example: '"Try Brand X — 3 better matches found"',
    stat: '3x', statLabel: 'more relevant',
  },
]

function BuiltForYouSection() {
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <section style={{ padding: '96px 28px 104px', background: 'linear-gradient(180deg, #F7F4EF 0%, #F0EDE8 100%)', borderTop: '1px solid rgba(0,0,0,.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 800, height: 400, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(43,91,224,.04) 0%, transparent 65%)', pointerEvents: 'none' }}/>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(0,0,0,.025) 1px, transparent 1px)', backgroundSize: '30px 30px', pointerEvents: 'none' }}/>

      <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 60 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(43,91,224,.08)', border: '1px solid rgba(43,91,224,.18)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#2B5BE0', marginBottom: 18 }}>
            <User size={12}/> Personalized for you
          </div>
          <h2 style={{ fontSize: 'clamp(32px, 4.2vw, 52px)', fontWeight: 900, letterSpacing: '-2.2px', color: '#0D0D0D', lineHeight: 1.04, marginBottom: 16 }}>
            Not generic.{' '}
            <span style={{ background: 'linear-gradient(135deg, #2B5BE0 0%, #7C3AED 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Built for you.</span>
          </h2>
          <p style={{ fontSize: 17, color: '#888', maxWidth: 520, margin: '0 auto', lineHeight: 1.7 }}>
            Every result is personalized to your profile. The same product can be <strong style={{ color: '#1A6B3C' }}>perfect</strong> for one person and <strong style={{ color: '#DC2626' }}>dangerous</strong> for another.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 56 }}>
          {PERSONAL_PILLARS.map((p, i) => (
            <motion.div
              key={p.title}
              className={`reveal d${i+1}`}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              whileHover={{ y: -6 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              style={{
                position: 'relative', padding: '38px 30px 32px', borderRadius: 24,
                background: 'white',
                border: `1.5px solid ${hovered === i ? hexToRgba(p.color, 0.3) : 'rgba(0,0,0,.07)'}`,
                boxShadow: hovered === i ? `0 24px 60px -20px ${hexToRgba(p.color, 0.22)}, 0 2px 8px rgba(0,0,0,.06)` : '0 2px 8px rgba(0,0,0,.04)',
                transition: 'border-color .35s, box-shadow .35s',
                overflow: 'hidden', cursor: 'default',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${p.color} 0%, ${hexToRgba(p.color, 0.3)} 100%)` }}/>
              <div style={{
                position: 'absolute', top: -50, right: -50, width: 200, height: 200, borderRadius: '50%',
                background: `radial-gradient(circle, ${hexToRgba(p.color, 0.08)} 0%, transparent 70%)`,
                opacity: hovered === i ? 1 : 0, transition: 'opacity .5s', pointerEvents: 'none',
              }}/>
              <div style={{ position: 'absolute', top: 18, right: 22, fontSize: 11, fontWeight: 900, color: hexToRgba(p.color, 0.35), letterSpacing: '.1em' }}>0{i+1}</div>

              <motion.div
                animate={{ rotate: hovered === i ? -3 : 0, scale: hovered === i ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                style={{
                  width: 62, height: 62, borderRadius: 18,
                  background: `linear-gradient(145deg, ${p.bg} 0%, ${hexToRgba(p.color, 0.02)} 100%)`,
                  border: `1px solid ${hexToRgba(p.color, 0.18)}`,
                  color: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 22, position: 'relative',
                  boxShadow: `0 8px 20px -8px ${hexToRgba(p.color, 0.28)}, inset 0 1px 0 rgba(255,255,255,.9)`,
                }}
              >
                <span style={{ position: 'absolute', top: -8, right: -8, fontSize: 22, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,.12))' }}>{p.emoji}</span>
                {p.icon}
              </motion.div>

              <h3 style={{ fontSize: 18, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.4px', marginBottom: 6, position: 'relative' }}>{p.title}</h3>
              <p style={{ fontSize: 13.5, fontWeight: 700, color: p.color, marginBottom: 12, letterSpacing: '-.1px', position: 'relative' }}>→ {p.benefit}</p>
              <p style={{ fontSize: 13, color: '#888', lineHeight: 1.65, marginBottom: 20, position: 'relative' }}>{p.desc}</p>

              <div style={{ padding: '10px 14px', background: hexToRgba(p.color, 0.05), border: `1px solid ${hexToRgba(p.color, 0.12)}`, borderRadius: 12, position: 'relative' }}>
                <p style={{ fontSize: 11.5, color: hexToRgba(p.color, 0.9), fontStyle: 'italic', margin: 0, lineHeight: 1.5 }}>{p.example}</p>
              </div>

              <div style={{ marginTop: 18, display: 'flex', alignItems: 'baseline', gap: 5, position: 'relative' }}>
                <span style={{ fontSize: 26, fontWeight: 900, color: p.color, letterSpacing: '-1px' }}>{p.stat}</span>
                <span style={{ fontSize: 12, color: '#aaa', fontWeight: 600 }}>{p.statLabel}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <ProfileMattersBlock/>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   PROFILE MATTERS — contrast visualization
───────────────────────────────────────── */
function ProfileMattersBlock() {
  const [showPersonal, setShowPersonal] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setShowPersonal(p => !p), 3200)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="reveal" style={{
      borderRadius: 28, overflow: 'hidden',
      border: '1px solid rgba(0,0,0,.08)',
      boxShadow: '0 4px 24px rgba(0,0,0,.07)',
    }}>
      <div style={{ padding: '24px 32px', background: '#0D0D0D', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 400px 100px at 50% 0%, rgba(43,91,224,.2), transparent 70%)', pointerEvents: 'none' }}/>
        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.4)', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 4 }}>Live comparison</div>
          <h3 style={{ fontSize: 20, fontWeight: 900, color: 'white', letterSpacing: '-0.8px' }}>Your profile changes everything</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px', borderRadius: 100, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', position: 'relative' }}>
          <motion.div
            animate={{ backgroundColor: showPersonal ? '#4ade80' : '#888', boxShadow: showPersonal ? '0 0 0 3px rgba(74,222,128,.25)' : '0 0 0 0px rgba(0,0,0,0)' }}
            transition={{ duration: 0.4 }}
            style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0 }}
          />
          <span style={{ fontSize: 12, fontWeight: 700, color: showPersonal ? '#4ade80' : '#888', transition: 'color .4s' }}>{showPersonal ? 'With your profile' : 'Without profile'}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#F7F4EF' }}>
        <motion.div
          animate={{ opacity: showPersonal ? 0.4 : 1 }}
          transition={{ duration: 0.6 }}
          style={{ padding: '32px 28px', borderRight: '1px solid rgba(0,0,0,.07)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <div style={{ padding: '4px 12px', borderRadius: 100, background: 'rgba(0,0,0,.06)', fontSize: 11, fontWeight: 700, color: '#666' }}>Generic result</div>
          </div>
          <div style={{ padding: '16px 18px', background: 'white', borderRadius: 16, border: '1px solid rgba(0,0,0,.07)', marginBottom: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#0D0D0D', marginBottom: 4 }}>Protein Bar — Gold Standard</div>
            <div style={{ fontSize: 12, color: '#aaa', marginBottom: 12 }}>Muscle Pharma · Barcode 0 999 111</div>
            <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(26,107,60,.08)', border: '1px solid rgba(26,107,60,.2)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={14} color="#1A6B3C"/>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#1A6B3C' }}>Product is safe</span>
            </div>
          </div>
          <p style={{ fontSize: 12, color: '#bbb', lineHeight: 1.6 }}>A generic result tells you the product passed general checks — but says nothing about you.</p>
        </motion.div>

        <motion.div
          animate={{
            opacity: showPersonal ? 1 : 0.4,
            backgroundColor: showPersonal ? 'rgba(220,38,38,.02)' : 'rgba(247,244,239,0)',
          }}
          transition={{ duration: 0.6 }}
          style={{ padding: '32px 28px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <div style={{ padding: '4px 12px', borderRadius: 100, background: 'rgba(43,91,224,.08)', border: '1px solid rgba(43,91,224,.2)', fontSize: 11, fontWeight: 700, color: '#2B5BE0', display: 'flex', alignItems: 'center', gap: 5 }}>
              <User size={10}/> Personalized for Hamza
            </div>
          </div>
          <motion.div
            animate={{
              borderColor: showPersonal ? 'rgba(220,38,38,.3)' : 'rgba(0,0,0,.07)',
              boxShadow: showPersonal ? '0 8px 28px rgba(220,38,38,.14)' : '0 0 0 rgba(0,0,0,0)',
            }}
            transition={{ duration: 0.6 }}
            style={{ padding: '16px 18px', background: 'white', borderRadius: 16, borderWidth: '1.5px', borderStyle: 'solid', marginBottom: 14 }}
          >
            <div style={{ fontSize: 14, fontWeight: 800, color: '#0D0D0D', marginBottom: 4 }}>Protein Bar — Gold Standard</div>
            <div style={{ fontSize: 12, color: '#aaa', marginBottom: 12 }}>Muscle Pharma · Barcode 0 999 111</div>
            <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(220,38,38,.08)', border: '1px solid rgba(220,38,38,.25)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <X size={14} color="#DC2626"/>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#DC2626' }}>Not safe for YOU</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {['Contains lactose — you have dairy intolerance', 'Contains soy — flagged in your allergens'].map(r => (
                <div key={r} style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                  <AlertTriangle size={11} color="#DC2626" style={{ marginTop: 1, flexShrink: 0 }}/>
                  <span style={{ fontSize: 11, color: '#DC2626', lineHeight: 1.4 }}>{r}</span>
                </div>
              ))}
            </div>
          </motion.div>
          <p style={{ fontSize: 12, color: '#888', lineHeight: 1.6 }}>Your profile reveals risks the generic result would have missed. <strong style={{ color: '#0D0D0D' }}>This protects you.</strong></p>
        </motion.div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────
   WHY THIS MATTERS
───────────────────────────────────────── */
function WhyMattersStrip() {
  return (
    <section style={{ padding: '72px 28px', background: 'linear-gradient(180deg, #0D0D0D 0%, #1a1a1a 100%)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: 900, height: 500, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(43,91,224,.15) 0%, transparent 65%)', pointerEvents: 'none' }}/>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,.025) 1px, transparent 1px)', backgroundSize: '30px 30px', pointerEvents: 'none' }}/>
      <div className="reveal" style={{ maxWidth: 820, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.55)', marginBottom: 22 }}>
          <AlertTriangle size={12}/> Why it matters
        </div>
        <h2 style={{ fontSize: 'clamp(30px, 4.2vw, 52px)', fontWeight: 900, letterSpacing: '-2px', color: 'white', lineHeight: 1.08, marginBottom: 18 }}>
          Most scanners tell you what&apos;s inside.<br/>
          <span style={{ background: 'linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>We tell you if it&apos;s right for you.</span>
        </h2>
        <p style={{ fontSize: 17, color: 'rgba(255,255,255,.55)', lineHeight: 1.7, maxWidth: 580, margin: '0 auto' }}>
          ProdX goes beyond ingredient lists. It knows your allergies, preferences, and lifestyle — and gives you a personalized verdict in under a second.
        </p>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   FEATURES — personalization angle
───────────────────────────────────────── */
const FEATURES = [
  {
    n: '1', title: 'Instant Personalized Scan',
    benefit: 'Scan any product — get YOUR verdict',
    example: 'Point your camera at a barcode. In under a second: is it safe for your allergies? Does it match your diet?',
    personal: 'Results change based on your profile',
    stat: '< 1s', statLabel: 'per scan',
    href: '/scan', cta: 'Try the scanner',
    icon: '📷', accent: '#2B5BE0', tag: 'Core feature',
  },
  {
    n: '2', title: 'Real & Right for You',
    benefit: 'Authentic product, wrong for your diet? We tell you both.',
    example: 'Our AI cross-references barcodes with manufacturer data AND your personal profile to give one clear verdict.',
    personal: 'Personalized authenticity score',
    stat: '99%', statLabel: 'detection rate',
    href: '/search', cta: 'See how it works',
    icon: '🛡', accent: '#1A6B3C', tag: 'AI powered',
  },
  {
    n: '3', title: 'Supply Chain Origins',
    benefit: 'See where YOUR product really came from',
    example: 'Every step — factory, shipping hub, retailer — mapped on a live globe. Filtered by your ethical preferences.',
    personal: 'Filtered by your values',
    stat: '50+', statLabel: 'countries mapped',
    href: '#origins', cta: 'Explore Origins',
    icon: '🌍', accent: '#C17B2F', tag: 'Unique to ProdX',
  },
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
    timerRef.current = setInterval(() => setActiveIdx(a => (a + 1) % FEATURES.length), 4500)
  }

  useEffect(() => {
    timerRef.current = setInterval(() => setActiveIdx(a => (a + 1) % FEATURES.length), 4500)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  const feat = FEATURES[activeIdx]

  return (
    <section style={{ background: '#F0EDE8', padding: '88px 28px 80px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(rgba(0,0,0,.032) 1px, transparent 1px)', backgroundSize: '30px 30px' }}/>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(ellipse 60% 50% at 50% 50%, ${feat.accent}10 0%, transparent 65%)`, transition: 'background .7s ease' }}/>
      <div style={{ maxWidth: 720, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <div className="reveal" style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'white', border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 2px 8px rgba(0,0,0,.06)', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', color: '#888' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#C17B2F', display: 'inline-block' }}/> What ProdX does for you
          </div>
        </div>
        <h2 className="reveal d1" style={{ textAlign: 'center', fontSize: 'clamp(28px, 3.4vw, 42px)', fontWeight: 900, letterSpacing: '-1.6px', color: '#0D0D0D', lineHeight: 1.08, margin: '0 auto 36px', maxWidth: 560 }}>
          Everything personalized,{' '}
          <span style={{ color: '#C17B2F' }}>in one scan.</span>
        </h2>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 18, marginBottom: 44, height: 130 }}>
          {FEATURES.map((f, i) => <GlossySquare key={f.n} n={f.n} active={i === activeIdx} accent={f.accent} onClick={() => goTo(i)} />)}
        </div>
        <div style={{ position: 'relative', minHeight: 360, textAlign: 'center' }}>
          {FEATURES.map((f, i) => {
            const isActive = i === activeIdx
            const isBefore = i < activeIdx
            return (
              <div key={f.n} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: isActive ? 1 : 0, transform: isActive ? 'translateY(0) scale(1)' : isBefore ? 'translateY(-16px) scale(.98)' : 'translateY(16px) scale(.98)', transition: 'opacity .4s cubic-bezier(.4,0,.2,1), transform .4s cubic-bezier(.4,0,.2,1)', pointerEvents: isActive ? 'auto' : 'none' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 13px', borderRadius: 100, background: 'white', border: '1px solid rgba(0,0,0,.09)', boxShadow: '0 2px 6px rgba(0,0,0,.06)', fontSize: 11, fontWeight: 700, color: f.accent, letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 14 }}>
                  <span>{f.icon}</span> {f.tag}
                </div>
                <h2 style={{ fontSize: 'clamp(26px, 3.2vw, 44px)', fontWeight: 900, letterSpacing: '-1.8px', color: '#0D0D0D', lineHeight: .99, marginBottom: 10, maxWidth: 560 }}>{f.title}</h2>
                <p style={{ fontSize: 17, fontWeight: 700, color: f.accent, marginBottom: 14, letterSpacing: '-.2px' }}>→ {f.benefit}</p>
                <div style={{ padding: '12px 22px', background: 'rgba(255,255,255,.6)', border: '1px solid rgba(0,0,0,.06)', borderRadius: 14, maxWidth: 520, marginBottom: 16 }}>
                  <p style={{ fontSize: 13, color: '#666', lineHeight: 1.6, fontStyle: 'italic' }}>&ldquo;{f.example}&rdquo;</p>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 100, background: hexToRgba(f.accent, 0.07), border: `1px solid ${hexToRgba(f.accent, 0.18)}`, fontSize: 12, fontWeight: 700, color: f.accent, marginBottom: 20 }}>
                  <User size={11}/> {f.personal}
                </div>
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
          <div key={activeIdx} style={{ height: '100%', background: feat.accent, borderRadius: 1, animation: 'featureProgress 4.5s linear forwards' }}/>
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   ONBOARDING HOOK
───────────────────────────────────────── */
const PROFILE_STEPS = [
  { icon: <AlertTriangle size={18}/>, color: '#DC2626', bg: 'rgba(220,38,38,.08)', label: 'Allergies', desc: 'peanuts, dairy, gluten…' },
  { icon: <Leaf size={18}/>,          color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', label: 'Diet',      desc: 'vegan, halal, keto…' },
  { icon: <Target size={18}/>,        color: '#2B5BE0', bg: 'rgba(43,91,224,.08)', label: 'Goals',     desc: 'fitness, health, eco…' },
]

function OnboardingHookSection() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setStep(s => (s + 1) % PROFILE_STEPS.length), 1800)
    return () => clearInterval(t)
  }, [])

  return (
    <section style={{ padding: '80px 28px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(43,91,224,.03) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }}/>
      <div style={{ maxWidth: 960, margin: '0 auto', position: 'relative' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
          <div className="reveal">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(43,91,224,.08)', border: '1px solid rgba(43,91,224,.18)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#2B5BE0', marginBottom: 22 }}>
              <User size={12}/> Build your profile
            </div>
            <h2 style={{ fontSize: 'clamp(28px, 3.4vw, 42px)', fontWeight: 900, letterSpacing: '-1.8px', color: '#0D0D0D', lineHeight: 1.05, marginBottom: 16 }}>
              Create your profile<br/>in <span style={{ color: '#2B5BE0' }}>30 seconds.</span>
            </h2>
            <p style={{ fontSize: 16, color: '#777', lineHeight: 1.7, marginBottom: 32 }}>
              Tell us your allergies, dietary preferences, and health goals — and every scan becomes a personalized verdict made for you.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
              {PROFILE_STEPS.map((s, i) => (
                <motion.div key={s.label}
                  animate={{
                    backgroundColor: i === step ? s.bg : 'rgba(0,0,0,.02)',
                    borderColor: i === step ? hexToRgba(s.color, 0.28) : 'rgba(0,0,0,.06)',
                    boxShadow: i === step ? `0 4px 20px ${hexToRgba(s.color, 0.14)}` : '0 0 0 rgba(0,0,0,0)',
                  }}
                  transition={{ duration: 0.4 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderRadius: 16,
                    borderWidth: '1.5px', borderStyle: 'solid',
                  }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: i === step ? hexToRgba(s.color, 0.12) : 'rgba(0,0,0,.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: i === step ? s.color : '#ccc', transition: 'all .4s', flexShrink: 0 }}>
                    {s.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: i === step ? '#0D0D0D' : '#bbb', transition: 'color .4s' }}>{s.label}</div>
                    <div style={{ fontSize: 12, color: i === step ? '#888' : '#ddd', transition: 'color .4s' }}>{s.desc}</div>
                  </div>
                  {i < step && <CheckCircle size={16} color="#1A6B3C" style={{ marginLeft: 'auto', flexShrink: 0 }}/>}
                  {i === step && <div style={{ marginLeft: 'auto', width: 8, height: 8, borderRadius: '50%', background: s.color, boxShadow: `0 0 0 3px ${hexToRgba(s.color, 0.2)}`, flexShrink: 0, animation: 'dotPulse 2s ease-in-out infinite' }}/>}
                </motion.div>
              ))}
            </div>
            <Link href="/auth/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 30px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 14, textDecoration: 'none', boxShadow: '0 8px 28px rgba(0,0,0,.14)', transition: 'all .22s' }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={e => (e.currentTarget.style.transform = '')}>
              <User size={15}/> Create your free profile <ArrowRight size={14}/>
            </Link>
          </div>

          <div className="reveal d2" style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              style={{ width: 320, background: 'white', borderRadius: 28, border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 24px 64px rgba(0,0,0,.1)', overflow: 'hidden' }}
            >
              <div style={{ padding: '22px 22px 18px', background: 'linear-gradient(135deg, #0D0D0D 0%, #1a1a1a 100%)', position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, #2B5BE0 0%, #7C3AED 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 900, color: 'white' }}>H</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>Hamza Al-Rashid</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,.45)' }}>ProdX Personal Profile</div>
                  </div>
                  <div style={{ marginLeft: 'auto', padding: '4px 10px', borderRadius: 100, background: 'rgba(74,222,128,.12)', border: '1px solid rgba(74,222,128,.3)', fontSize: 10, fontWeight: 700, color: '#4ade80' }}>Active</div>
                </div>
                <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                  {[{ l: '4', s: 'allergens' }, { l: '2', s: 'diets' }, { l: '3', s: 'goals' }].map(({ l, s }) => (
                    <div key={s} style={{ flex: 1, textAlign: 'center', padding: '8px 0', background: 'rgba(255,255,255,.06)', borderRadius: 10, border: '1px solid rgba(255,255,255,.08)' }}>
                      <div style={{ fontSize: 16, fontWeight: 900, color: 'white' }}>{l}</div>
                      <div style={{ fontSize: 9, color: 'rgba(255,255,255,.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em' }}>{s}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ padding: '18px 18px 20px' }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#aaa', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 8 }}>Allergens</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {['🥜 Peanuts', '🥛 Dairy', '🌾 Gluten', '🦐 Shellfish'].map(tag => (
                      <div key={tag} style={{ padding: '4px 10px', borderRadius: 100, background: 'rgba(220,38,38,.07)', border: '1px solid rgba(220,38,38,.18)', fontSize: 11, fontWeight: 700, color: '#DC2626' }}>{tag}</div>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#aaa', letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 8 }}>Lifestyle</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {['🌙 Halal', '🌱 Vegan-friendly'].map(tag => (
                      <div key={tag} style={{ padding: '4px 10px', borderRadius: 100, background: 'rgba(26,107,60,.07)', border: '1px solid rgba(26,107,60,.18)', fontSize: 11, fontWeight: 700, color: '#1A6B3C' }}>{tag}</div>
                    ))}
                  </div>
                </div>
                <div style={{ padding: '12px 14px', background: 'rgba(43,91,224,.04)', border: '1px solid rgba(43,91,224,.14)', borderRadius: 14 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#2B5BE0', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2B5BE0', boxShadow: '0 0 0 3px rgba(43,91,224,.2)', animation: 'dotPulse 2s ease-in-out infinite' }}/>
                    Analyzing for you…
                  </div>
                  <div style={{ fontSize: 12, color: '#555', lineHeight: 1.5 }}>Checking 4 allergens · 2 lifestyle rules · 3 goals</div>
                </div>
              </div>
            </motion.div>

            <div style={{ position: 'absolute', right: -18, bottom: 100, animation: 'fc3 4.8s ease-in-out infinite' }}>
              <div style={{ padding: '12px 16px', background: 'white', borderRadius: 16, boxShadow: '0 8px 28px rgba(0,0,0,.1)', border: '1.5px solid rgba(26,107,60,.25)', whiteSpace: 'nowrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#1A6B3C', boxShadow: '0 0 0 3px rgba(26,107,60,.2)', flexShrink: 0 }}/>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#1A6B3C' }}>Perfect for you ✓</div>
                    <div style={{ fontSize: 10, color: '#aaa' }}>Matches all your preferences</div>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ position: 'absolute', left: -22, top: 80, animation: 'fc1 5s ease-in-out infinite' }}>
              <div style={{ padding: '10px 14px', background: 'white', borderRadius: 14, boxShadow: '0 8px 28px rgba(0,0,0,.1)', border: '1.5px solid rgba(220,38,38,.25)', whiteSpace: 'nowrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <AlertTriangle size={13} color="#DC2626"/>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#DC2626' }}>Avoid — contains dairy</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────
   TRUST LAYER
───────────────────────────────────────── */
const TRUST_PILLARS = [
  { icon: <Database size={20}/>, title: 'Verified data sources',   desc: 'Manufacturer records, customs filings, and certified global databases — nothing is guessed.', color: '#2B5BE0' },
  { icon: <Cpu size={20}/>,      title: 'AI personalization engine', desc: 'Our models analyze your profile against every ingredient, origin, and certification in real-time.', color: '#C17B2F' },
  { icon: <FileCheck size={20}/>,title: 'Strict safety standards',  desc: 'Every product scored against WHO, FDA, and EU standards — then filtered for YOUR profile.',         color: '#1A6B3C' },
]

function TrustLayerSection() {
  return (
    <section style={{ padding: '100px 28px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '10%', right: '-10%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(43,91,224,.04) 0%, transparent 70%)', pointerEvents: 'none' }}/>
      <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(26,107,60,.08)', border: '1px solid rgba(26,107,60,.18)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#1A6B3C', marginBottom: 18 }}>
            <Shield size={12}/> Trusted process
          </div>
          <h2 style={{ fontSize: 'clamp(30px, 3.8vw, 48px)', fontWeight: 900, letterSpacing: '-2px', color: '#0D0D0D', lineHeight: 1.05, marginBottom: 14 }}>
            How we analyze every product — for you
          </h2>
          <p style={{ fontSize: 16, color: '#888', maxWidth: 520, margin: '0 auto', lineHeight: 1.65 }}>
            Built on verified data, powered by AI personalization, checked against strict safety rules and your unique profile.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {TRUST_PILLARS.map((p, i) => (
            <div key={p.title} className={`reveal d${i+1} trust-card`} style={{
              position: 'relative', padding: '36px 30px 32px', borderRadius: 22,
              background: 'linear-gradient(155deg, #FFFFFF 0%, #FBF9F5 100%)',
              border: '1px solid rgba(0,0,0,.06)',
              boxShadow: '0 1px 2px rgba(0,0,0,.02), 0 10px 30px -14px rgba(0,0,0,.08)',
              overflow: 'hidden', transition: 'transform .35s cubic-bezier(.34,1.15,.64,1), box-shadow .35s ease',
            }}>
              <div aria-hidden style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${p.color} 0%, ${hexToRgba(p.color, 0.3)} 100%)` }}/>
              <div style={{ fontSize: 11, fontWeight: 900, color: hexToRgba(p.color, 0.5), letterSpacing: '.1em', marginBottom: 18 }}>STEP 0{i+1}</div>
              <div style={{ width: 52, height: 52, borderRadius: 15, background: `linear-gradient(145deg, ${hexToRgba(p.color, 0.1)} 0%, ${hexToRgba(p.color, 0.02)} 100%)`, border: `1px solid ${hexToRgba(p.color, 0.15)}`, color: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20, boxShadow: `inset 0 1px 0 rgba(255,255,255,.9)` }}>{p.icon}</div>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-0.4px', marginBottom: 10 }}>{p.title}</h3>
              <p style={{ fontSize: 13.5, color: '#888', lineHeight: 1.65 }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ══════════════════════════════════════════════
   ORIGINS SECTION
══════════════════════════════════════════════ */
const CHAINS = [
  { id: 0, product: 'Olive Oil', emoji: '🫒', color: '#C17B2F', bg: 'rgba(193,123,47,.08)', category: 'Food & Grocery', story: 'Pressed in ancient Greek groves, cold-extracted in Italian mills, then distributed across Europe.', steps: [{ city: 'Athens', country: 'Greece', flag: '🇬🇷', lat: 37.97, lng: 23.73, role: 'Harvested', desc: 'From sun-ripened olive trees' }, { city: 'Rome', country: 'Italy', flag: '🇮🇹', lat: 41.90, lng: 12.50, role: 'Cold-pressed', desc: 'In a certified processing mill' }, { city: 'Paris', country: 'France', flag: '🇫🇷', lat: 48.85, lng: 2.35, role: 'On shelf', desc: 'Ready for you to buy' }] },
  { id: 1, product: 'Electronics', emoji: '📱', color: '#2B5BE0', bg: 'rgba(43,91,224,.08)', category: 'Electronics', story: 'Components sourced globally, assembled in Shenzhen, routed through Singapore — delivered to your door.', steps: [{ city: 'Shanghai', country: 'China', flag: '🇨🇳', lat: 31.23, lng: 121.47, role: 'Manufactured', desc: 'In a Shenzhen assembly plant' }, { city: 'Singapore', country: 'Singapore', flag: '🇸🇬', lat: 1.35, lng: 103.82, role: 'Shipped', desc: 'Via global logistics hub' }, { city: 'New York', country: 'USA', flag: '🇺🇸', lat: 40.71, lng: -74.01, role: 'Delivered', desc: 'To your doorstep' }] },
  { id: 2, product: 'Coffee', emoji: '☕', color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', category: 'Food & Beverages', story: 'Single-origin Kenyan beans, roasted to perfection in Amsterdam, then enjoyed in your morning cup.', steps: [{ city: 'Nairobi', country: 'Kenya', flag: '🇰🇪', lat: -1.29, lng: 36.82, role: 'Grown', desc: 'Highland farm, 1,800 m altitude' }, { city: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', lat: 52.37, lng: 4.90, role: 'Roasted', desc: 'Specialty roastery, light roast' }, { city: 'Casablanca', country: 'Morocco', flag: '🇲🇦', lat: 33.59, lng: -7.62, role: 'In your cup', desc: 'Café or home delivery' }] },
  { id: 3, product: 'Skincare', emoji: '🧴', color: '#7C3AED', bg: 'rgba(124,58,237,.08)', category: 'Beauty & Wellness', story: 'Lab-formulated in Tokyo with patented Japanese compounds, distributed through Hong Kong to the world.', steps: [{ city: 'Tokyo', country: 'Japan', flag: '🇯🇵', lat: 35.69, lng: 139.69, role: 'Formulated', desc: 'In a certified R&D laboratory' }, { city: 'Hong Kong', country: 'HK', flag: '🇭🇰', lat: 22.28, lng: 114.16, role: 'Distributed', desc: 'Regional packaging & logistics' }, { city: 'London', country: 'UK', flag: '🇬🇧', lat: 51.51, lng: -0.13, role: 'Sold', desc: 'At high-street retailers' }] },
]

function CobeGlobe({ activeChain, size = 480 }: { activeChain: number; size?: number }) {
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
    const globe = createGlobe(canvas, { devicePixelRatio: dpr, width: size * dpr, height: size * dpr, phi: phiRef.current, theta: 0.22, dark: 0, diffuse: 2.1, mapSamples: 20000, mapBrightness: 8.5, baseColor: [0.97, 0.95, 0.92], markerColor: [r, g, b], glowColor: [0.95, 0.92, 0.88], markers })
    let rafId: number
    function tick() { if (!isDragging.current) phiRef.current += 0.003; globe.update({ phi: phiRef.current, theta: 0.22 }); rafId = requestAnimationFrame(tick) }
    rafId = requestAnimationFrame(tick)
    setTimeout(() => { canvas.style.opacity = '1' }, 40)
    return () => { cancelAnimationFrame(rafId); globe.destroy() }
  }, [activeChain, size])
  return (
    <canvas ref={canvasRef} suppressHydrationWarning
      width={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      height={size * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio ?? 1, 2) : 1)}
      onPointerDown={e => { isDragging.current = true; lastX.current = e.clientX; (e.currentTarget as HTMLCanvasElement).style.cursor = 'grabbing' }}
      onPointerUp={e => { isDragging.current = false; (e.currentTarget as HTMLCanvasElement).style.cursor = 'grab' }}
      onPointerMove={e => { if (!isDragging.current) return; phiRef.current += (e.clientX - lastX.current) * 0.005; lastX.current = e.clientX }}
      style={{ width: size, height: size, cursor: 'grab', opacity: 0, transition: 'opacity 1.2s ease', borderRadius: '50%', touchAction: 'none', display: 'block', position: 'relative', zIndex: 2 }}
    />
  )
}

function EditorialFeatureCard({ icon, color, bg, title, desc, index }: { icon: React.ReactNode; color: string; bg: string; title: string; desc: string; index: number }) {
  return (
    <div className="edt-card" style={{ position: 'relative', padding: '32px 28px 30px', borderRadius: 24, background: 'linear-gradient(155deg,#FFFFFF 0%,#FBF9F5 100%)', border: '1px solid rgba(0,0,0,.055)', boxShadow: '0 1px 2px rgba(0,0,0,.02), 0 10px 40px -18px rgba(0,0,0,.05)', height: '100%', overflow: 'hidden', transition: 'transform .35s cubic-bezier(.34,1.15,.64,1), box-shadow .35s ease, border-color .2s' }}>
      <div aria-hidden style={{ position: 'absolute', left: 0, top: 28, bottom: 28, width: 3, borderRadius: '0 3px 3px 0', background: `linear-gradient(180deg, ${color} 0%, ${hexToRgba(color, 0.3)} 100%)` }}/>
      <div style={{ position: 'absolute', top: 22, right: 26, fontSize: 11, fontWeight: 900, color: hexToRgba(color, 0.5), letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums' }}>{String(index + 1).padStart(2, '0')}</div>
      <div style={{ width: 52, height: 52, borderRadius: 16, background: `linear-gradient(145deg, ${bg} 0%, ${hexToRgba(color, 0.015)} 100%)`, border: `1px solid ${hexToRgba(color, 0.14)}`, color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 22, boxShadow: `0 8px 20px -8px ${hexToRgba(color, 0.22)}, inset 0 1px 0 rgba(255,255,255,.9)`, position: 'relative' }}>
        <div aria-hidden style={{ position: 'absolute', top: 6, right: 6, width: 4, height: 4, borderRadius: '50%', background: 'rgba(255,255,255,.8)' }}/>
        {icon}
      </div>
      <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-0.35px', marginBottom: 10, lineHeight: 1.25 }}>{title}</h3>
      <p style={{ fontSize: 13, color: '#8a8580', lineHeight: 1.7, margin: 0 }}>{desc}</p>
      <div className="edt-corner" style={{ position: 'absolute', bottom: 22, right: 24, width: 28, height: 28, borderRadius: 9, background: hexToRgba(color, 0.06), border: `1px solid ${hexToRgba(color, 0.14)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color, opacity: 0, transform: 'translateX(-6px)', transition: 'all .3s cubic-bezier(.34,1.2,.64,1)' }}><ArrowRight size={13}/></div>
    </div>
  )
}

function OriginsSection() {
  const [active, setActive] = useState(0)
  const [step, setStep] = useState(0)
  const chain = CHAINS[active]
  useEffect(() => {
    const t = setInterval(() => { setStep(s => { if (s < 2) return s + 1; setActive(a => (a + 1) % CHAINS.length); return 0 }) }, 2000)
    return () => clearInterval(t)
  }, [])
  const STAGE_LABELS = ['Manufacturing', 'Distribution', 'Retail']
  return (
    <section id="origins" style={{ padding: '110px 28px 120px', background: 'white', borderTop: '1px solid rgba(0,0,0,.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -180, left: '50%', transform: 'translateX(-50%)', width: 900, height: 600, borderRadius: '50%', background: `radial-gradient(ellipse, ${hexToRgba(chain.color, 0.06)} 0%, transparent 65%)`, pointerEvents: 'none', transition: 'background .8s' }}/>
      <div style={{ maxWidth: 1200, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 16px', borderRadius: 100, background: 'rgba(193,123,47,.08)', border: '1px solid rgba(193,123,47,.2)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#C17B2F', marginBottom: 22 }}>
            <Globe size={12}/> Supply Chain Transparency
          </div>
          <h2 style={{ fontSize: 'clamp(34px, 4.4vw, 58px)', fontWeight: 900, letterSpacing: '-2.6px', color: '#0D0D0D', lineHeight: 1.02, marginBottom: 18 }}>
            See where your product{' '}
            <span style={{ background: 'linear-gradient(135deg, #C17B2F 0%, #E09B4A 50%, #C17B2F 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>comes from.</span>
          </h2>
          <p style={{ fontSize: 17, color: '#888', lineHeight: 1.7, maxWidth: 540, margin: '0 auto' }}>Track every step — relevant to your ethical sourcing preferences and values.</p>
        </div>
        <div className="reveal" style={{ display: 'flex', gap: 9, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 56 }}>
          {CHAINS.map((ch, i) => (
            <button key={i} onClick={() => { setActive(i); setStep(0) }} className="chain-tab" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 22px', borderRadius: 100, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", border: `1.5px solid ${i===active?ch.color:'rgba(0,0,0,.08)'}`, background: i===active?ch.bg:'white', color: i===active?ch.color:'#888', boxShadow: i===active?`0 6px 22px ${hexToRgba(ch.color,0.13)}`:'0 2px 8px rgba(0,0,0,.04)', transition: 'all .22s cubic-bezier(.4,0,.2,1)' }}>
              <span style={{ fontSize: 16 }}>{ch.emoji}</span> {ch.product}
            </button>
          ))}
        </div>
        <div className="reveal" style={{ display: 'flex', justifyContent: 'center', gap: 0, marginBottom: 40, maxWidth: 640, margin: '0 auto 40px' }}>
          {STAGE_LABELS.map((label, i) => (
            <div key={label} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, position: 'relative' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: i <= step ? hexToRgba(chain.color, 0.12) : 'rgba(0,0,0,.04)', border: `1.5px solid ${i <= step ? chain.color : 'rgba(0,0,0,.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, color: i <= step ? chain.color : '#bbb', transition: 'all .4s' }}>{i+1}</div>
              <span style={{ fontSize: 12, fontWeight: 700, color: i <= step ? '#0D0D0D' : '#bbb', letterSpacing: '-.2px', transition: 'color .4s' }}>{label}</span>
              {i < STAGE_LABELS.length - 1 && <div style={{ flex: 1, height: 2, marginLeft: 8, background: i < step ? chain.color : 'rgba(0,0,0,.08)', borderRadius: 2, transition: 'background .4s', maxWidth: 60 }}/>}
            </div>
          ))}
        </div>
        <div className="reveal" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center', marginBottom: 96 }}>
          <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
            <div style={{ position: 'relative', width: 480, height: 480 }}>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 28, repeat: Infinity, ease: 'linear' }} style={{ position: 'absolute', inset: -32, borderRadius: '50%', border: `1px dashed ${hexToRgba(chain.color, 0.14)}`, pointerEvents: 'none' }}/>
              <div style={{ position: 'absolute', inset: -60, borderRadius: '50%', border: '1px dashed rgba(0,0,0,.055)', pointerEvents: 'none' }}/>
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, ${hexToRgba(chain.color, 0.04)} 0%, transparent 60%)`, transition: 'background .8s', pointerEvents: 'none' }}/>
              <ClientOnly fallback={<div style={{ width: 480, height: 480, borderRadius: '50%', background: '#f5f3ef' }}/>}>
                <CobeGlobe activeChain={active} size={480}/>
              </ClientOnly>
            </div>
          </div>
          <div>
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 100, background: hexToRgba(chain.color, 0.05), border: `1px solid ${hexToRgba(chain.color, 0.13)}`, fontSize: 10.5, fontWeight: 700, color: chain.color, letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 20 }}>
                  <span style={{ fontSize: 15 }}>{chain.emoji}</span>{chain.category}
                </div>
                <h3 style={{ fontSize: 'clamp(22px, 2.4vw, 34px)', fontWeight: 900, letterSpacing: '-1.6px', color: '#0D0D0D', lineHeight: 1.04, marginBottom: 14 }}>{chain.product} supply chain</h3>
                <p style={{ fontSize: 15, color: '#888', lineHeight: 1.72, marginBottom: 30 }}>{chain.story}</p>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {chain.steps.map((s, i) => {
                    const reached = i <= step, cur = i === step
                    return (
                      <div key={i} style={{ display: 'flex', gap: 16, position: 'relative' }}>
                        {i < chain.steps.length - 1 && <motion.div animate={{ backgroundColor: reached && step > i ? hexToRgba(chain.color, 1) : 'rgba(0,0,0,.07)' }} transition={{ duration: 0.5 }} style={{ position: 'absolute', left: 19, top: 43, width: 2, height: 44, zIndex: 0 }}/>}
                        <div style={{ position: 'relative', zIndex: 1, flexShrink: 0, paddingTop: 2 }}>
                          <motion.div animate={{ backgroundColor: reached ? hexToRgba(chain.color, 1) : 'rgba(0,0,0,.06)', boxShadow: cur ? `0 0 0 7px ${hexToRgba(chain.color, 0.08)}, 0 4px 18px ${hexToRgba(chain.color, 0.19)}` : '0 0 0 0px rgba(0,0,0,0)', scale: cur ? 1.06 : 1 }} transition={{ duration: 0.4 }} style={{ width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${reached ? chain.color : 'rgba(0,0,0,.08)'}`, fontSize: 16 }}>
                            {reached ? s.flag : <span style={{ fontSize: 11, fontWeight: 900, color: '#ccc' }}>{i + 1}</span>}
                          </motion.div>
                          {cur && <div style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: `1.5px solid ${hexToRgba(chain.color, 0.31)}`, animation: 'pulseRing 1.9s ease-out infinite' }}/>}
                        </div>
                        <div style={{ flex: 1, paddingBottom: i < chain.steps.length - 1 ? 28 : 0, opacity: reached ? 1 : 0.28, transition: 'opacity .4s' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                            <span style={{ fontSize: 14, fontWeight: 800, color: '#0D0D0D' }}>{s.city}</span>
                            {cur && <span style={{ fontSize: 9, fontWeight: 700, color: chain.color, background: hexToRgba(chain.color, 0.06), border: `1px solid ${hexToRgba(chain.color, 0.13)}`, padding: '2px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.06em' }}>Now</span>}
                          </div>
                          <div style={{ fontSize: 10.5, fontWeight: 700, color: chain.color, marginBottom: 3, letterSpacing: '.04em', textTransform: 'uppercase' }}>{s.role}</div>
                          <div style={{ fontSize: 12.5, color: '#aaa', lineHeight: 1.58 }}>{s.country} · {s.desc}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div style={{ marginTop: 28, padding: '14px 20px', background: hexToRgba(chain.color, 0.02), border: `1px solid ${hexToRgba(chain.color, 0.08)}`, borderRadius: 18, display: 'flex', alignItems: 'center', gap: 11 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: hexToRgba(chain.color, 0.07), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckCircle size={16} color={chain.color}/></div>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0D0D0D' }}>ProdX Verified Chain</div>
                    <div style={{ fontSize: 11, color: '#bbb', marginTop: 1 }}>Cross-referenced with customs & manufacturer data</div>
                  </div>
                  <div style={{ marginLeft: 'auto', fontSize: 17, fontWeight: 900, color: chain.color }}>99.2%</div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="reveal" style={{ textAlign: 'center', marginBottom: 44 }}>
          <h3 style={{ fontSize: 'clamp(26px, 3.2vw, 40px)', fontWeight: 900, letterSpacing: '-2px', color: '#0D0D0D', lineHeight: 1.04, marginBottom: 12 }}>Why supply chain matters</h3>
          <p style={{ fontSize: 15, color: '#999', maxWidth: 420, margin: '0 auto', lineHeight: 1.7 }}>Most shoppers have no idea where their products come from. We change that — personalized to your values.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18, marginBottom: 56 }}>
          {[{ icon: <Shield size={22}/>, color: '#1A6B3C', bg: 'rgba(26,107,60,.08)', title: 'Detect counterfeits', desc: 'When a product claims one origin but ships from another — that is a red flag. We catch it.' }, { icon: <Factory size={22}/>, color: '#2B5BE0', bg: 'rgba(43,91,224,.08)', title: 'Verify ethical sourcing', desc: 'Know whether materials were sourced from certified ethical suppliers — aligned with your values.' }, { icon: <MapPin size={22}/>, color: '#C17B2F', bg: 'rgba(193,123,47,.08)', title: 'Know what you pay for', desc: 'Premium products often claim premium origins. We verify those claims for you.' }, { icon: <TrendingUp size={22}/>, color: '#7C3AED', bg: 'rgba(124,58,237,.08)', title: 'Track freshness', desc: 'For food and skincare, a longer chain often means older stock. We show the real timeline.' }, { icon: <Package size={22}/>, color: '#DC2626', bg: 'rgba(220,38,38,.08)', title: 'Support local makers', desc: 'Discover products made closer to home — reducing carbon footprint and supporting local economies.' }, { icon: <CheckCircle size={22}/>, color: '#0891B2', bg: 'rgba(8,145,178,.08)', title: 'Make informed choices', desc: 'Your purchase affects real people. Knowing the origin helps you decide — for you and for them.' }].map((card, i) => (
            <div key={card.title} className="reveal"><EditorialFeatureCard {...card} index={i}/></div>
          ))}
        </div>
        <div className="reveal" style={{ textAlign: 'center' }}>
          <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 32px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 14, textDecoration: 'none', boxShadow: '0 8px 28px rgba(0,0,0,.14)', transition: 'transform .22s' }} onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={e => e.currentTarget.style.transform = ''}>
            <Scan size={15}/> Trace your first product <ArrowRight size={14}/>
          </Link>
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
        .pill-btn { display:inline-flex;align-items:center;gap:8px;padding:14px 28px;border-radius:100px;font-weight:700;font-size:15px;text-decoration:none;transition:all .25s;cursor:pointer;border:none; }
        .pill-btn-dark { background:#0D0D0D;color:#F0EDE8;position:relative;overflow:hidden; }
        .pill-btn-dark::before { content:'';position:absolute;top:0;left:-100%;width:100%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.18),transparent);transition:left .7s; }
        .pill-btn-dark:hover { transform:translateY(-2px);box-shadow:0 12px 32px rgba(0,0,0,.22);background:#1a1a1a; }
        .pill-btn-dark:hover::before { left:100%; }
        .pill-btn-outline { background:transparent;color:#0D0D0D;border:2px solid rgba(0,0,0,.25); }
        .pill-btn-outline:hover { border-color:#0D0D0D;background:rgba(0,0,0,.04);transform:translateY(-2px); }
        .phone-body { width:248px;height:500px;background:linear-gradient(160deg,#1e1e1e 0%,#080808 100%);border-radius:44px;position:relative;box-shadow:0 0 0 1.5px rgba(255,255,255,.14),0 0 0 3px rgba(0,0,0,.55),0 48px 96px rgba(0,0,0,.48),0 16px 32px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.15);transform-style:preserve-3d; }
        .phone-body::before { content:'';position:absolute;inset:0;border-radius:44px;background:linear-gradient(135deg,rgba(255,255,255,.07) 0%,transparent 50%,rgba(0,0,0,.06) 100%);pointer-events:none;z-index:20; }
        .phone-screen { position:absolute;top:13px;left:11px;right:11px;bottom:13px;background:linear-gradient(180deg,#0d1520 0%,#111c2c 100%);border-radius:32px;overflow:hidden; }
        .phone-notch { width:84px;height:28px;background:#080808;border-radius:0 0 20px 20px;margin:0 auto;position:relative;z-index:10; }
        .phone-notch::after { content:'';position:absolute;top:8px;left:50%;transform:translateX(-50%);width:10px;height:10px;border-radius:50%;background:#1a1a1a; }
        .phone-btn-vol { position:absolute;left:-3.5px;top:108px;width:3.5px;height:32px;background:linear-gradient(180deg,#2a2a2a,#1a1a1a);border-radius:2px 0 0 2px; }
        .phone-btn-vol-2 { position:absolute;left:-3.5px;top:150px;width:3.5px;height:32px;background:linear-gradient(180deg,#2a2a2a,#1a1a1a);border-radius:2px 0 0 2px; }
        .phone-btn-power { position:absolute;right:-3.5px;top:128px;width:3.5px;height:52px;background:linear-gradient(180deg,#2a2a2a,#1a1a1a);border-radius:0 2px 2px 0; }
        .screen-shine { position:absolute;top:0;left:0;right:0;height:45%;background:linear-gradient(180deg,rgba(255,255,255,.055) 0%,transparent 100%);border-radius:32px 32px 0 0;pointer-events:none;z-index:15; }
        @keyframes scanLine { 0%{top:8%;opacity:1} 100%{top:88%;opacity:0.3} }
        .scan-beam { position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,rgba(96,165,250,.9),rgba(96,165,250,1),rgba(96,165,250,.9),transparent);box-shadow:0 0 14px rgba(96,165,250,.9);animation:scanLine 1.6s ease-in-out infinite alternate;z-index:12; }
        @keyframes scanPulse { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.08)} }
        @keyframes scanProgress { 0%{width:20%;transform:translateX(0)} 50%{width:85%} 100%{width:20%;transform:translateX(300%)} }
        .info-float { position:absolute;background:white;border-radius:16px;padding:13px 16px;box-shadow:0 8px 28px rgba(0,0,0,.11),0 2px 8px rgba(0,0,0,.06);white-space:nowrap;pointer-events:none;border:1px solid rgba(0,0,0,.07); }
        .info-float:nth-child(1){animation:fc1 5s ease-in-out infinite}
        .info-float:nth-child(2){animation:fc2 5.6s ease-in-out infinite}
        .info-float:nth-child(3){animation:fc3 4.8s ease-in-out infinite}
        .info-float:nth-child(4){animation:fc4 6.1s ease-in-out infinite}
        .info-float:nth-child(5){animation:fc5 5.3s ease-in-out infinite}
        .info-float:nth-child(6){animation:fc1 5.5s ease-in-out infinite}
        @keyframes fc1{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
        @keyframes fc2{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes fc3{0%,100%{transform:translateY(0)}50%{transform:translateY(-11px)}}
        @keyframes fc4{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes fc5{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        @keyframes spinRing { from{stroke-dashoffset:220} to{stroke-dashoffset:0} }
        .score-ring { animation:spinRing 1.4s cubic-bezier(0.4,0,0.2,1) forwards; }
        @keyframes orbitSpin { from{transform:translate(-50%,-50%) rotate(0deg)} to{transform:translate(-50%,-50%) rotate(360deg)} }
        .orbit-ring { animation:orbitSpin 24s linear infinite; }
        @keyframes glowPulse { 0%,100%{opacity:.35;transform:translate(-50%,-50%) scale(1)} 50%{opacity:.60;transform:translate(-50%,-50%) scale(1.07)} }
        .glow-blob { animation:glowPulse 5s ease-in-out infinite; }
        @keyframes pulseRing { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.9);opacity:0} }
        @keyframes featureProgress { from{width:0%} to{width:100%} }
        @keyframes drawLine { from{transform:scaleX(0)} to{transform:scaleX(1)} }
        .hiw-arrow-line { transform-origin:left center;animation:drawLine 1s cubic-bezier(.4,0,.2,1) forwards;animation-delay:.4s;transform:scaleX(0); }
        .hiw-col:hover .hiw-icon { transform: translateY(-4px) scale(1.04); }
        .stat-pill { background:white;border-radius:22px;padding:32px 28px;border:1px solid rgba(0,0,0,.06);transition:transform .28s,box-shadow .28s;position:relative;overflow:hidden; }
        .stat-pill::after { content:'';position:absolute;bottom:0;left:0;right:0;height:3px;background:var(--pill-accent,#0D0D0D);opacity:0;transition:opacity .28s; }
        .stat-pill:hover { transform:translateY(-5px);box-shadow:0 16px 48px rgba(0,0,0,.09) }
        .stat-pill:hover::after { opacity:1 }
        .tag { display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:100px;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;background:rgba(0,0,0,.06);color:#666; }
        .cta-dark { background:#0D0D0D;border-radius:40px;padding:88px 64px;position:relative;overflow:hidden; }
        .cta-dark::before { content:'';position:absolute;top:-40%;left:50%;transform:translateX(-50%);width:700px;height:420px;background:radial-gradient(ellipse,rgba(43,91,224,.18) 0%,transparent 70%);pointer-events:none; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
        .fu { animation:fadeUp .68s cubic-bezier(.4,0,.2,1) forwards;opacity:0; }
        .d1{animation-delay:.08s}.d2{animation-delay:.20s}.d3{animation-delay:.34s}.d4{animation-delay:.48s}.d5{animation-delay:.62s}
        .reveal { opacity:0;transform:translateY(38px);transition:opacity .72s cubic-bezier(.4,0,.2,1),transform .72s cubic-bezier(.4,0,.2,1); }
        .reveal.visible { opacity:1;transform:translateY(0); }
        .reveal.d1{transition-delay:.08s}.reveal.d2{transition-delay:.18s}.reveal.d3{transition-delay:.28s}.reveal.d4{transition-delay:.38s}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}
        .chain-tab:hover { transform:translateY(-2px); }
        .edt-card:hover { transform:translateY(-5px);border-color:rgba(0,0,0,.1);box-shadow:0 1px 2px rgba(0,0,0,.02),0 30px 60px -28px rgba(0,0,0,.15); }
        .edt-card:hover .edt-corner { opacity:1;transform:translateX(0); }
        .trust-card:hover { transform:translateY(-6px);box-shadow:0 1px 2px rgba(0,0,0,.02),0 28px 56px -22px rgba(0,0,0,.14); }
        @keyframes dotPulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.35);opacity:.6} }
        @keyframes aiGlow { 0%,100%{box-shadow:0 0 22px rgba(74,222,128,.2), inset 0 0 0 1px rgba(74,222,128,.3)} 50%{box-shadow:0 0 40px rgba(74,222,128,.5), inset 0 0 0 1px rgba(74,222,128,.5)} }
        .personal-verdict { animation:aiGlow 2.6s ease-in-out infinite; }
        @keyframes analyzingPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
        .analyzing-dot { animation:analyzingPulse 1.2s ease-in-out infinite; }
        ::-webkit-scrollbar{width:7px}::-webkit-scrollbar-track{background:#F0EDE8}::-webkit-scrollbar-thumb{background:#ccc;border-radius:4px}
      `}</style>

      <Navbar />

      {/* ══════ HERO — text matches screenshot/short code ══════ */}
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

          {/* Phone + rotating floating cards (from v2) */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative', minHeight: 600 }}>
            <div style={{ position: 'absolute', top: '50%', left: '50%', width: 340, height: 340, borderRadius: '50%', border: '1px dashed rgba(0,0,0,.08)', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }}/>
            <div className="orbit-ring" style={{ position: 'absolute', top: '50%', left: '50%', width: 430, height: 430, borderRadius: '50%', border: '1px dashed rgba(193,123,47,.13)', pointerEvents: 'none' }}/>
            <div className="glow-blob" style={{ position: 'absolute', top: '50%', left: '50%', width: 300, height: 360, borderRadius: '50%', background: 'radial-gradient(circle,rgba(193,123,47,.12) 0%,rgba(43,91,224,.06) 55%,transparent 70%)', filter: 'blur(48px)', pointerEvents: 'none', zIndex: 0 }}/>

            <div style={{ position: 'relative', zIndex: 5 }}>
              <AnimatedPhone mousePos={mousePos} scrollY={scrollY}/>
              <RotatingFloatCards/>
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: .38 }}>
          <span style={{ fontSize: 11, fontWeight: 500, letterSpacing: '.09em', textTransform: 'uppercase' }}>Scroll</span>
          <ChevronDown size={16} style={{ animation: 'bounce 2s infinite' }}/>
        </div>
      </section>

      {/* ══════ HOW IT WORKS ══════ */}
      <HowItWorksStrip/>

      {/* ══════ BUILT FOR YOU ══════ */}
      <BuiltForYouSection/>

      {/* ══════ WHY IT MATTERS ══════ */}
      <WhyMattersStrip/>

      {/* ══════ FEATURES ══════ */}
      <FeaturesSection/>

      {/* ══════ ONBOARDING HOOK ══════ */}
      <OnboardingHookSection/>

      {/* ══════ STATS ══════ */}
      <section style={{ padding: '88px 28px', background: '#F0EDE8', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 20 }}>
            {[{ n:'10K+',l:'Products Analyzed',c:'#0D0D0D',a:'#0D0D0D'},{n:'92%',l:'Personalized Accuracy',c:'#2B5BE0',a:'#2B5BE0'},{n:'1.2K',l:'Brands Covered',c:'#0D0D0D',a:'#1A6B3C'},{n:'4.8★',l:'User Rating',c:'#C17B2F',a:'#C17B2F'}].map(({ n, l, c, a }, i) => (
              <div key={l} className={`stat-pill reveal d${i+1}`} style={{ ['--pill-accent' as string]: a } as React.CSSProperties}>
                <div style={{ fontSize: 42, fontWeight: 900, color: c, letterSpacing: '-2px', marginBottom: 6, lineHeight: 1 }}>{n}</div>
                <div style={{ fontSize: 14, color: '#999', fontWeight: 500 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ ORIGINS ══════ */}
      <OriginsSection/>

      {/* ══════ TRUST LAYER ══════ */}
      <TrustLayerSection/>

      {/* ══════ CTA ══════ */}
      <section style={{ padding: '80px 28px 104px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div className="cta-dark reveal">
            <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(43,91,224,.18)', border: '1px solid rgba(43,91,224,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px' }}>
                <User size={28} color="rgba(255,255,255,.8)"/>
              </div>
              <h2 style={{ fontSize: 'clamp(34px,4.2vw,54px)', fontWeight: 900, letterSpacing: '-2px', color: 'white', lineHeight: 1.05, marginBottom: 18 }}>Ready to shop smarter — <span style={{ background: 'linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>for you?</span></h2>
              <p style={{ fontSize: 18, color: 'rgba(255,255,255,.55)', maxWidth: 520, margin: '0 auto 16px', lineHeight: 1.65 }}>Build your free profile in 30 seconds. Every scan becomes a personalized verdict — made for you alone.</p>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,.3)', marginBottom: 40 }}>Allergies · Diet · Lifestyle · Goals — all in one profile</p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link href="/auth/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, background: 'white', color: '#0D0D0D', fontWeight: 700, fontSize: 15, textDecoration: 'none', transition: 'all .2s' }}>
                  <User size={16}/> Create my free profile <ArrowRight size={16}/>
                </Link>
                <Link href="/scan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '15px 34px', borderRadius: 100, border: '2px solid rgba(255,255,255,.2)', color: 'white', fontWeight: 600, fontSize: 15, textDecoration: 'none', transition: 'all .2s' }}>
                  <Scan size={15}/> Try without account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════ TRUST BADGES ══════ */}
      <section style={{ padding: '24px 28px 32px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 28 }}>
          {([[<Lock size={15}/>, 'Secure & Private'], [<CheckCircle size={15}/>, 'Verified Data'], [<Users size={15}/>, '10K+ Users'], [<User size={15}/>, 'Truly Personalized']] as [React.ReactNode, string][]).map(([icon, label]) => (
            <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#aaa', fontSize: 14, fontWeight: 500 }}>{icon} {label}</div>
          ))}
        </div>
      </section>

      {/* ══════ FOOTER ══════ */}
      <footer style={{ padding: '64px 28px 32px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, marginBottom: 48 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 34, height: 34, background: '#0D0D0D', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: 'white', fontWeight: 800, fontSize: 13 }}>PX</span></div>
                <span style={{ fontWeight: 800, color: '#0D0D0D', fontSize: 16 }}>ProdX</span>
              </div>
              <p style={{ fontSize: 14, color: '#888', lineHeight: 1.65, maxWidth: 240 }}>Personalized product intelligence. Know if it&apos;s right for <em>you</em>.</p>
            </div>
            {[{ head: 'Product', links: [['Barcode Scanner', '/scan'], ['Product Search', '/search'], ['Supply Chain', '#origins'], ['My Dashboard', '/dashboard']] }, { head: 'Resources', links: [['Product Database', '/search'], ['Scan History', '/dashboard'], ['Favourites', '/dashboard']] }, { head: 'Account', links: [['Sign In', '/auth/login'], ['Create Profile', '/auth/register']] }].map(({ head, links }) => (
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
            <p style={{ fontSize: 12, color: '#bbb' }}>Made with care — for informed, personalized decisions</p>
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