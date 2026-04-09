'use client'
// FILE: src/components/auth/AuthPanel.tsx
// v4 — Enhanced card, testimonials, login/register differentiation, warmer visuals

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'

/* ═══════════════════════════════════════════
   PRODUCT ANALYSIS DEMO — rich card
═══════════════════════════════════════════ */
const DEMO_PRODUCTS = [
  {
    name: 'Organic Honey Granola', brand: 'NatureVale', emoji: '🥣',
    grade: 'A', gradeColor: '#1A6B3C', trust: 92,
    verdict: 'Excellent Choice', verdictColor: '#1A6B3C', verdictBg: 'rgba(26,107,60,.08)',
    origin: '🇫🇷 France → 🇲🇦 You',
    tags: [
      { label: 'Organic', color: '#1A6B3C', bg: 'rgba(26,107,60,.07)' },
      { label: 'High Fiber', color: '#1A6B3C', bg: 'rgba(26,107,60,.07)' },
      { label: 'No Additives', color: '#1A6B3C', bg: 'rgba(26,107,60,.07)' },
    ],
    ingredients: [
      { name: 'Oats', risk: 'low' as const },
      { name: 'Honey', risk: 'low' as const },
      { name: 'Almonds', risk: 'low' as const },
      { name: 'Coconut Oil', risk: 'low' as const },
    ],
    metrics: [
      { label: 'Sugar', value: '4.2g', pct: 14, color: '#1A6B3C', status: 'Low' },
      { label: 'Salt', value: '0.1g', pct: 7, color: '#1A6B3C', status: 'Low' },
      { label: 'Protein', value: '11g', pct: 55, color: '#1A6B3C', status: 'High' },
      { label: 'Fiber', value: '8g', pct: 80, color: '#1A6B3C', status: 'High' },
    ],
    personal: '✓ Safe for your profile — no allergens detected',
    personalColor: '#1A6B3C',
  },
  {
    name: 'Sparkling Cola Zero', brand: 'FizzPop', emoji: '🥤',
    grade: 'D', gradeColor: '#D9612A', trust: 58,
    verdict: 'Not Recommended', verdictColor: '#C43B3B', verdictBg: 'rgba(196,59,59,.07)',
    origin: '🇺🇸 USA → 🇲🇦 You',
    tags: [
      { label: 'E211', color: '#C43B3B', bg: 'rgba(196,59,59,.07)' },
      { label: 'Caffeine', color: '#C17B2F', bg: 'rgba(193,123,47,.07)' },
      { label: 'Ultra-processed', color: '#C43B3B', bg: 'rgba(196,59,59,.07)' },
    ],
    ingredients: [
      { name: 'Carbonated Water', risk: 'low' as const },
      { name: 'E150d', risk: 'moderate' as const },
      { name: 'E211', risk: 'high' as const },
      { name: 'Aspartame', risk: 'moderate' as const },
      { name: 'E338', risk: 'moderate' as const },
    ],
    metrics: [
      { label: 'Sugar', value: '0g', pct: 0, color: '#1A6B3C', status: 'None' },
      { label: 'Additives', value: '6', pct: 85, color: '#C43B3B', status: 'High' },
      { label: 'Sodium', value: '0.4g', pct: 28, color: '#C17B2F', status: 'Med' },
    ],
    personal: '⚠ Contains sodium benzoate — caution with hypertension',
    personalColor: '#C43B3B',
  },
  {
    name: 'Extra Virgin Olive Oil', brand: 'Terra Mia', emoji: '🫒',
    grade: 'B', gradeColor: '#4A9B6F', trust: 87,
    verdict: 'Good Choice', verdictColor: '#166534', verdictBg: 'rgba(26,107,60,.06)',
    origin: '🇮🇹 Italy → 🇲🇦 You',
    tags: [
      { label: 'Cold Pressed', color: '#1A6B3C', bg: 'rgba(26,107,60,.07)' },
      { label: 'No Additives', color: '#1A6B3C', bg: 'rgba(26,107,60,.07)' },
    ],
    ingredients: [
      { name: 'Olive Oil', risk: 'low' as const },
    ],
    metrics: [
      { label: 'Fat', value: '14g', pct: 70, color: '#C17B2F', status: 'High' },
      { label: 'Sat. Fat', value: '2g', pct: 20, color: '#1A6B3C', status: 'Low' },
      { label: 'Vitamin E', value: 'Rich', pct: 80, color: '#1A6B3C', status: 'High' },
    ],
    personal: '✓ Heart-healthy fats — aligns with your goals',
    personalColor: '#1A6B3C',
  },
]

const RISK_COLORS = { low: '#1A6B3C', moderate: '#C17B2F', high: '#C43B3B' }
const RISK_BGS = { low: 'rgba(26,107,60,.07)', moderate: 'rgba(193,123,47,.07)', high: 'rgba(196,59,59,.07)' }

function TrustRing({ score, color, size = 42 }: { score: number; color: string; size?: number }) {
  const r = (size - 6) / 2, circ = 2 * Math.PI * r, offset = circ - (score / 100) * circ
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#ede8e0" strokeWidth={3.5} />
        <motion.circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={3.5}
          strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: offset }}
          transition={{ delay: 0.3, duration: 1, ease: [.4,0,.2,1] }} />
      </svg>
      <div style={{ position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center' }}>
        <div style={{ fontSize:13,fontWeight:900,color,lineHeight:1 }}>{score}</div>
        <div style={{ fontSize:5.5,fontWeight:700,color:'#9a8f82' }}>TRUST</div>
      </div>
    </div>
  )
}

function ProductAnalysisDemo() {
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<'scanning'|'result'>('scanning')
  useEffect(() => {
    let t1: ReturnType<typeof setTimeout>, t2: ReturnType<typeof setTimeout>
    const cycle = () => {
      setPhase('scanning')
      t1 = setTimeout(() => { setPhase('result'); t2 = setTimeout(() => { setIdx(i=>(i+1)%DEMO_PRODUCTS.length); cycle() }, 5000) }, 1800)
    }
    cycle()
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])
  const p = DEMO_PRODUCTS[idx]

  return (
    <div style={{ padding:'0 20px',position:'relative',zIndex:1 }}>
      <div style={{ background:'white',borderRadius:20,border:'1px solid rgba(0,0,0,.07)',boxShadow:'0 12px 48px rgba(0,0,0,.08), 0 2px 6px rgba(0,0,0,.03)',overflow:'hidden',maxWidth:340,margin:'0 auto' }}>
        <div style={{ padding:'9px 14px',borderBottom:'1px solid rgba(0,0,0,.05)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
          <div style={{ display:'flex',alignItems:'center',gap:6 }}>
            <div style={{ width:18,height:18,borderRadius:5,background:'#0D0D0D',display:'flex',alignItems:'center',justifyContent:'center' }}>
              <span style={{ color:'#F7F4EF',fontWeight:900,fontSize:6.5 }}>PX</span>
            </div>
            <span style={{ fontSize:9.5,fontWeight:700,color:'#0D0D0D' }}>Product Intelligence</span>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:4,padding:'2px 7px',borderRadius:100,background:'rgba(26,107,60,.06)' }}>
            <motion.div animate={{ opacity:[1,0.2,1] }} transition={{ duration:1.5,repeat:Infinity,ease:'easeInOut' }}
              style={{ width:4,height:4,borderRadius:'50%',background:'#1A6B3C' }} />
            <span style={{ fontSize:7.5,fontWeight:700,color:'#1A6B3C' }}>LIVE</span>
          </div>
        </div>
        <div style={{ padding:'12px 14px 14px',minHeight:290 }}>
          <AnimatePresence mode="wait">
            {phase==='scanning' ? (
              <motion.div key={`s-${idx}`} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.2}}
                style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:'50px 0' }}>
                <div style={{ position:'relative',width:52,height:52 }}>
                  <motion.div animate={{rotate:360}} transition={{duration:1.2,repeat:Infinity,ease:'linear'}}
                    style={{ position:'absolute',inset:0,borderRadius:'50%',border:'2.5px solid #ede8e0',borderTopColor:'#C17B2F' }} />
                  <div style={{ position:'absolute',inset:6,borderRadius:'50%',background:'#faf8f5',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16 }}>{p.emoji}</div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:11,fontWeight:700,color:'#0D0D0D' }}>Analysing product…</div>
                  <div style={{ fontSize:10,color:'#9a8f82',marginTop:2 }}>{p.name}</div>
                </div>
                <div style={{ width:'70%',height:3,background:'#ede8e0',borderRadius:2,overflow:'hidden' }}>
                  <motion.div initial={{width:'0%'}} animate={{width:'100%'}} transition={{duration:1.5,ease:[.4,0,.2,1]}}
                    style={{ height:'100%',background:'linear-gradient(90deg,#C17B2F,#92400e)',borderRadius:2 }} />
                </div>
              </motion.div>
            ) : (
              <motion.div key={`r-${idx}`} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}}
                transition={{duration:.35,ease:[.4,0,.2,1]}}>
                {/* Header + trust ring */}
                <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:10 }}>
                  <div style={{ width:36,height:36,borderRadius:9,background:'#faf8f5',border:'1px solid #ede8e0',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,flexShrink:0 }}>{p.emoji}</div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:7.5,fontWeight:800,color:'#92400e',letterSpacing:'.08em',textTransform:'uppercase' }}>{p.brand}</div>
                    <div style={{ fontSize:12,fontWeight:800,color:'#0D0D0D',letterSpacing:'-.2px',lineHeight:1.2 }}>{p.name}</div>
                  </div>
                  <TrustRing score={p.trust} color={p.gradeColor} size={40} />
                </div>
                {/* Verdict + Grade */}
                <motion.div initial={{opacity:0,scale:.97}} animate={{opacity:1,scale:1}} transition={{delay:.08}}
                  style={{ display:'flex',gap:6,marginBottom:8 }}>
                  <div style={{ flex:1,padding:'6px 10px',borderRadius:8,background:p.verdictBg,display:'flex',alignItems:'center',gap:5 }}>
                    <div style={{ width:4,height:4,borderRadius:'50%',background:p.verdictColor }} />
                    <span style={{ fontSize:10,fontWeight:700,color:p.verdictColor }}>{p.verdict}</span>
                  </div>
                  <div style={{ padding:'6px 10px',borderRadius:8,background:p.gradeColor,display:'flex',alignItems:'center',gap:4 }}>
                    <span style={{ fontSize:11,fontWeight:900,color:'white' }}>{p.grade}</span>
                    <span style={{ fontSize:7,fontWeight:700,color:'rgba(255,255,255,.7)' }}>GRADE</span>
                  </div>
                </motion.div>
                {/* Origin */}
                <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.12}}
                  style={{ padding:'5px 9px',borderRadius:7,background:'#faf8f5',border:'1px solid #ede8e0',marginBottom:8,display:'flex',alignItems:'center',gap:6 }}>
                  <span style={{ fontSize:7,fontWeight:800,color:'#9a8f82',letterSpacing:'.06em',textTransform:'uppercase' }}>Origin</span>
                  <span style={{ fontSize:9.5,color:'#6b6059',fontWeight:600 }}>{p.origin}</span>
                </motion.div>
                {/* Ingredient pills */}
                <div style={{ display:'flex',gap:3,marginBottom:8,flexWrap:'wrap' }}>
                  {p.ingredients.map((ing,i)=>(
                    <motion.span key={ing.name} initial={{opacity:0,scale:.8}} animate={{opacity:1,scale:1}} transition={{delay:.15+i*.04}}
                      style={{ padding:'2px 7px',borderRadius:100,fontSize:8.5,fontWeight:600,background:RISK_BGS[ing.risk],color:RISK_COLORS[ing.risk],border:`1px solid ${RISK_COLORS[ing.risk]}18` }}>
                      {ing.name}
                    </motion.span>
                  ))}
                </div>
                {/* Tags */}
                <div style={{ display:'flex',gap:3,marginBottom:8,flexWrap:'wrap' }}>
                  {p.tags.map(t=>(
                    <span key={t.label} style={{ padding:'2px 6px',borderRadius:100,fontSize:8,fontWeight:700,background:t.bg,color:t.color }}>{t.label}</span>
                  ))}
                </div>
                {/* Metrics */}
                <div style={{ display:'flex',flexDirection:'column',gap:4,marginBottom:8 }}>
                  {p.metrics.map((m,i)=>(
                    <motion.div key={m.label} initial={{opacity:0,x:-5}} animate={{opacity:1,x:0}} transition={{delay:.2+i*.06}}
                      style={{ display:'flex',alignItems:'center',gap:6 }}>
                      <span style={{ fontSize:9,fontWeight:600,color:'#9a8f82',width:44,flexShrink:0 }}>{m.label}</span>
                      <div style={{ flex:1,height:3,background:'#ede8e0',borderRadius:2,overflow:'hidden' }}>
                        <motion.div initial={{width:0}} animate={{width:`${m.pct}%`}} transition={{delay:.3+i*.06,duration:.5,ease:[.4,0,.2,1]}}
                          style={{ height:'100%',background:m.color,borderRadius:2 }} />
                      </div>
                      <span style={{ fontSize:8.5,fontWeight:800,color:m.color,width:28,textAlign:'right',flexShrink:0 }}>{m.value}</span>
                      <span style={{ fontSize:7,fontWeight:700,color:m.color,opacity:.7,width:22,flexShrink:0 }}>{m.status}</span>
                    </motion.div>
                  ))}
                </div>
                {/* Personal */}
                <motion.div initial={{opacity:0,y:3}} animate={{opacity:1,y:0}} transition={{delay:.5}}
                  style={{ padding:'6px 9px',borderRadius:8,background:`${p.personalColor}08`,border:`1px solid ${p.personalColor}15` }}>
                  <div style={{ fontSize:6.5,fontWeight:800,color:'#9a8f82',letterSpacing:'.07em',textTransform:'uppercase',marginBottom:2 }}>👤 Personalised for you</div>
                  <div style={{ fontSize:10,color:p.personalColor,fontWeight:600,lineHeight:1.4 }}>{p.personal}</div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div style={{ padding:'0 14px 10px',display:'flex',justifyContent:'center',gap:4 }}>
          {DEMO_PRODUCTS.map((_,i)=>(
            <div key={i} style={{ width:i===idx?14:5,height:4,borderRadius:2,background:i===idx?'#92400e':'#ede8e0',transition:'all .3s' }} />
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════
   TESTIMONIALS
═══════════════════════════════════════════ */
const TESTIMONIALS = [
  { text: "Found 3 high-risk additives in my child's cereal. Switched the same day.", author: 'Sara M.', role: 'Parent · Casablanca', avatar: 'S' },
  { text: 'The personalised alerts for my diabetes have been life-changing.', author: 'James K.', role: 'Health-conscious · London', avatar: 'J' },
  { text: 'I verify every product before buying now. Takes seconds.', author: 'Amina L.', role: 'Nutritionist · Paris', avatar: 'A' },
  { text: "Finally an app that understands halal isn't just a label.", author: 'Youssef B.', role: 'Food Blogger · Dubai', avatar: 'Y' },
]

function TestimonialCarousel() {
  const [cur, setCur] = useState(0)
  useEffect(() => { const t = setInterval(() => setCur(c=>(c+1)%TESTIMONIALS.length), 4500); return ()=>clearInterval(t) }, [])
  return (
    <div style={{ padding:'0 20px' }}>
      <AnimatePresence mode="wait">
        <motion.div key={cur} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.35,ease:[.4,0,.2,1]}}
          style={{ padding:'14px 16px',borderRadius:14,maxWidth:340,margin:'0 auto',background:'rgba(255,255,255,.55)',border:'1px solid rgba(255,255,255,.75)',backdropFilter:'blur(12px)',boxShadow:'0 2px 12px rgba(0,0,0,.04)' }}>
          <div style={{ fontSize:11.5,color:'#4a4540',lineHeight:1.6,fontStyle:'italic',marginBottom:10 }}>
            &ldquo;{TESTIMONIALS[cur].text}&rdquo;
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:8 }}>
            <div style={{ width:26,height:26,borderRadius:'50%',background:'#ede8e0',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:800,color:'#92400e' }}>{TESTIMONIALS[cur].avatar}</div>
            <div>
              <div style={{ fontSize:10.5,fontWeight:700,color:'#0D0D0D' }}>{TESTIMONIALS[cur].author}</div>
              <div style={{ fontSize:9.5,color:'#9a8f82' }}>{TESTIMONIALS[cur].role}</div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      <div style={{ display:'flex',gap:4,justifyContent:'center',marginTop:10 }}>
        {TESTIMONIALS.map((_,i)=>(
          <button key={i} onClick={()=>setCur(i)} style={{ width:i===cur?16:5,height:4,borderRadius:2,background:i===cur?'#92400e':'rgba(0,0,0,.1)',border:'none',cursor:'pointer',padding:0,transition:'all .3s' }} />
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════
   FEATURE HIGHLIGHTS (register)
═══════════════════════════════════════════ */
const FEATURES = [
  { icon: '🔬', title: 'Ingredient Analysis', desc: '80+ additive database with risk scoring' },
  { icon: '👤', title: 'Personalised Verdicts', desc: 'Tailored to your allergies, diet & goals' },
  { icon: '🌍', title: 'Supply Chain Tracing', desc: 'Factory to shelf transparency' },
  { icon: '🧠', title: 'AI Intelligence', desc: 'Smart explanations for every score' },
]

function FeatureHighlights() {
  return (
    <div style={{ padding:'0 20px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,maxWidth:340,margin:'0 auto' }}>
      {FEATURES.map((f,i)=>(
        <motion.div key={f.title} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:.3+i*.08,duration:.4,ease:[.4,0,.2,1]}}
          style={{ padding:'12px',borderRadius:12,background:'rgba(255,255,255,.5)',border:'1px solid rgba(255,255,255,.75)',backdropFilter:'blur(8px)' }}>
          <div style={{ fontSize:16,marginBottom:6 }}>{f.icon}</div>
          <div style={{ fontSize:10.5,fontWeight:800,color:'#0D0D0D',marginBottom:2,letterSpacing:'-.1px' }}>{f.title}</div>
          <div style={{ fontSize:9.5,color:'#9a8f82',lineHeight:1.4 }}>{f.desc}</div>
        </motion.div>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   AUTH PANEL
═══════════════════════════════════════════════════════ */
export default function AuthPanel({ mode, children }: { mode:'login'|'register'; children:React.ReactNode }) {
  const il = mode === 'login'
  const hl = il
    ? { h: <>Welcome back<span style={{color:'#92400e'}}>.</span></>, sub: 'See what your products are hiding.' }
    : { h: <>Join <span style={{color:'#92400e'}}>10,000+</span><br/>informed shoppers.</>, sub: 'Free access to full product intelligence.' }

  return (
    <div style={{ display:'flex',minHeight:'100vh',fontFamily:"'DM Sans',system-ui,sans-serif",background:'#F7F4EF',flexDirection:il?'row':'row-reverse' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        html{scroll-behavior:auto}
        .ai{width:100%;padding:13px 16px 13px 46px;font-size:14px;font-family:'DM Sans',sans-serif;font-weight:500;background:white;border:1.5px solid #e8e3db;border-radius:12px;color:#0D0D0D;outline:none;transition:border-color .2s,box-shadow .2s}
        .ai.ni{padding-left:16px}.ai:focus{border-color:#0D0D0D;box-shadow:0 0 0 3px rgba(13,13,13,.04)}.ai::placeholder{color:#c9c2b8;font-weight:400}
        .ai-select{width:100%;padding:13px 38px 13px 46px;font-size:14px;font-family:'DM Sans',sans-serif;font-weight:500;background:white;border:1.5px solid #e8e3db;border-radius:12px;color:#0D0D0D;outline:none;transition:border-color .2s,box-shadow .2s;appearance:none;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23c9c2b8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center}
        .ai-select:focus{border-color:#0D0D0D;box-shadow:0 0 0 3px rgba(13,13,13,.04)}
        .submit-btn{width:100%;padding:14px 20px;border-radius:12px;background:#0D0D0D;color:white;font-weight:700;font-size:14px;font-family:'DM Sans',sans-serif;border:none;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center;gap:8px}
        .submit-btn:hover:not(:disabled){background:#1a1a1a;transform:translateY(-1px);box-shadow:0 6px 20px rgba(0,0,0,.15)}.submit-btn:active:not(:disabled){transform:translateY(0)}.submit-btn:disabled{opacity:.4;cursor:not-allowed}
        .btn-soft{flex:1;padding:13px;border-radius:12px;background:white;border:1.5px solid #e8e3db;font-weight:600;font-size:13px;color:#6b6059;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all .2s;display:flex;align-items:center;justify-content:center;gap:7px}.btn-soft:hover{border-color:#0D0D0D;color:#0D0D0D}
        .social-btn{display:flex;align-items:center;justify-content:center;gap:9px;padding:13px 16px;border-radius:12px;background:white;border:1.5px solid #e8e3db;font-size:13px;font-weight:600;color:#4a4540;cursor:pointer;transition:all .2s;font-family:'DM Sans',sans-serif;text-decoration:none;flex:1}.social-btn:hover{border-color:#c9c2b8;box-shadow:0 2px 10px rgba(0,0,0,.06);transform:translateY(-1px)}
        .label{display:block;font-size:11.5px;font-weight:700;color:#9a8f82;margin-bottom:7px;letter-spacing:.02em}
        .or-div{display:flex;align-items:center;gap:14px}.or-div::before,.or-div::after{content:'';flex:1;height:1px;background:#ede8e0}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#d6d0c7;border-radius:2px}
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        @media(max-width:768px){.auth-brand{display:none!important}.auth-form{width:100%!important;min-width:100%!important}}
      `}</style>

      {/* ── BRAND PANEL ── */}
      <div className="auth-brand" style={{
        width:'50%',minWidth:'50%',position:'sticky',top:0,height:'100vh',
        background:il?'#EBE7E0':'#E8E4DC',
        display:'flex',flexDirection:'column',overflow:'hidden',
      }}>
        {/* Ambient */}
        <div style={{ position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none' }}>
          <div style={{ position:'absolute',inset:0,
            background:il
              ? 'radial-gradient(ellipse 60% 50% at 30% 30%,rgba(193,123,47,.09) 0%,transparent 60%),radial-gradient(ellipse 50% 60% at 80% 70%,rgba(26,107,60,.06) 0%,transparent 60%)'
              : 'radial-gradient(ellipse 60% 50% at 70% 25%,rgba(124,58,237,.06) 0%,transparent 60%),radial-gradient(ellipse 50% 60% at 20% 75%,rgba(193,123,47,.08) 0%,transparent 60%)',
          }} />
          <motion.div animate={{x:[0,25,-15,0],y:[0,-30,15,0]}} transition={{duration:20,repeat:Infinity,ease:'easeInOut'}}
            style={{ position:'absolute',top:'8%',left:'12%',width:280,height:280,borderRadius:'50%',background:`radial-gradient(circle,${il?'rgba(193,123,47,.06)':'rgba(124,58,237,.05)'} 0%,transparent 60%)`,filter:'blur(40px)' }} />
          <motion.div animate={{x:[0,-18,12,0],y:[0,20,-18,0]}} transition={{duration:16,repeat:Infinity,ease:'easeInOut',delay:5}}
            style={{ position:'absolute',bottom:'12%',right:'8%',width:220,height:220,borderRadius:'50%',background:'radial-gradient(circle,rgba(26,107,60,.05) 0%,transparent 60%)',filter:'blur(30px)' }} />
          <div style={{ position:'absolute',inset:0,opacity:.3,backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E")` }} />
        </div>

        {/* Header */}
        <div style={{ position:'relative',zIndex:2,padding:'18px 22px',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0 }}>
          <Link href="/" style={{ display:'flex',alignItems:'center',gap:8,textDecoration:'none' }}>
            <div style={{ width:28,height:28,background:'#0D0D0D',borderRadius:7,display:'flex',alignItems:'center',justifyContent:'center' }}>
              <span style={{ color:'#F7F4EF',fontWeight:900,fontSize:10 }}>PX</span>
            </div>
            <div>
              <div style={{ fontWeight:800,fontSize:12.5,color:'#0D0D0D',letterSpacing:'-.3px',lineHeight:1 }}>ProdX</div>
              <div style={{ fontSize:8,color:'#9a8f82',marginTop:1,fontWeight:500 }}>Product Intelligence</div>
            </div>
          </Link>
          <div style={{ display:'flex',alignItems:'center',gap:4,padding:'4px 10px',borderRadius:100,background:'rgba(255,255,255,.5)',border:'1px solid rgba(255,255,255,.7)' }}>
            <motion.div animate={{scale:[1,1.3,1],opacity:[1,.4,1]}} transition={{duration:2.5,repeat:Infinity,ease:'easeInOut'}}
              style={{ width:5,height:5,borderRadius:'50%',background:'#1A6B3C' }} />
            <span style={{ fontSize:8.5,fontWeight:700,color:'#1A6B3C',letterSpacing:'.05em' }}>LIVE</span>
          </div>
        </div>

        {/* Headline */}
        <div style={{ padding:'4px 22px 14px',flexShrink:0,position:'relative',zIndex:1 }}>
          <h2 style={{ fontSize:'clamp(20px,2vw,27px)',fontWeight:900,color:'#0D0D0D',letterSpacing:'-1.1px',lineHeight:1.08,marginBottom:6 }}>{hl.h}</h2>
          <p style={{ fontSize:12,color:'#9a8f82',lineHeight:1.5,maxWidth:260 }}>{hl.sub}</p>
        </div>

        {/* Main — DIFFERENT per mode */}
        <div style={{ flex:1,minHeight:0,display:'flex',flexDirection:'column',justifyContent:'center',position:'relative',zIndex:1,gap:il?12:14 }}>
          {il ? (
            <>
              <ProductAnalysisDemo />
              <div style={{ display:'flex',justifyContent:'center',gap:5,padding:'0 20px' }}>
                {[{n:'10K+',l:'Products'},{n:'50+',l:'Countries'},{n:'<3s',l:'Analysis'}].map(({n,l})=>(
                  <div key={l} style={{ flex:1,padding:'9px 6px',borderRadius:10,background:'rgba(255,255,255,.4)',border:'1px solid rgba(255,255,255,.65)',backdropFilter:'blur(8px)',textAlign:'center' }}>
                    <div style={{ fontSize:14,fontWeight:900,color:'#0D0D0D',letterSpacing:'-.5px',lineHeight:1 }}>{n}</div>
                    <div style={{ fontSize:7.5,color:'#9a8f82',fontWeight:600,marginTop:2,textTransform:'uppercase',letterSpacing:'.04em' }}>{l}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <FeatureHighlights />
              <TestimonialCarousel />
            </>
          )}
        </div>

        {/* Bottom */}
        <div style={{ padding:'10px 22px',borderTop:'1px solid rgba(0,0,0,.05)',flexShrink:0,position:'relative',zIndex:2,display:'flex',alignItems:'center',justifyContent:'space-between',background:il?'rgba(235,231,224,.8)':'rgba(232,228,220,.8)',backdropFilter:'blur(8px)' }}>
          <span style={{ fontSize:9.5,color:'#9a8f82' }}>Trusted by <strong style={{color:'#6b6059'}}>10,000+</strong> users worldwide</span>
          <div style={{ display:'flex',gap:10 }}>
            {['Privacy','Terms'].map(t=>(
              <Link key={t} href={`/${t.toLowerCase()}`} style={{ fontSize:9,color:'#c9c2b8',textDecoration:'none',fontWeight:600 }}>{t}</Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── FORM PANEL ── */}
      <div className="auth-form" style={{ width:'50%',minWidth:'50%',minHeight:'100vh',background:'#FEFDFB',display:'flex',flexDirection:'column' }}>
        <div style={{ padding:'16px 36px',display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:'1px solid #f0ece6',flexShrink:0 }}>
          <Link href="/" style={{ fontSize:12,color:'#c9c2b8',textDecoration:'none',fontWeight:600,display:'flex',alignItems:'center',gap:5,transition:'color .15s' }}
            onMouseEnter={e=>(e.currentTarget.style.color='#0D0D0D')} onMouseLeave={e=>(e.currentTarget.style.color='#c9c2b8')}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Back
          </Link>
          <div style={{ fontSize:12,color:'#9a8f82',fontWeight:500 }}>
            {il?'New here? ':'Have an account? '}
            <Link href={il?'/auth/register':'/auth/login'} style={{ color:'#0D0D0D',fontWeight:700,textDecoration:'none',borderBottom:'1px solid rgba(0,0,0,.1)',paddingBottom:.5 }}>
              {il?'Create account':'Sign in'}
            </Link>
          </div>
        </div>
        <div style={{ flex:1,padding:'32px 36px 56px',display:'flex',flexDirection:'column',alignItems:'center',overflowY:'auto' }}>
          <div style={{ width:'100%',maxWidth:388 }}>{children}</div>
        </div>
      </div>
    </div>
  )
}