'use client'
// FILE: src/components/auth/AuthPanel.tsx

import { useEffect, useState, useMemo, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import DottedMap from 'dotted-map'

/* ═══════════════════════════════════════════
   DATA
═══════════════════════════════════════════ */
const CHAINS = [
  { id:0, product:'Olive Oil',   emoji:'🫒', color:'#8B6914',
    steps:[
      { city:'Athens',    country:'Greece',      flag:'🇬🇷', lat:37.97, lng:23.73,  role:'Grown' },
      { city:'Rome',      country:'Italy',       flag:'🇮🇹', lat:41.90, lng:12.50,  role:'Processed' },
      { city:'Paris',     country:'France',      flag:'🇫🇷', lat:48.85, lng:2.35,   role:'On shelf' },
    ]},
  { id:1, product:'Electronics', emoji:'📱', color:'#1E3FA0',
    steps:[
      { city:'Shanghai',  country:'China',       flag:'🇨🇳', lat:31.23, lng:121.47, role:'Manufactured' },
      { city:'Singapore', country:'Singapore',   flag:'🇸🇬', lat:1.35,  lng:103.82, role:'Shipped' },
      { city:'New York',  country:'USA',         flag:'🇺🇸', lat:40.71, lng:-74.01, role:'Delivered' },
    ]},
  { id:2, product:'Skincare',    emoji:'🧴', color:'#5C2D91',
    steps:[
      { city:'Tokyo',     country:'Japan',       flag:'🇯🇵', lat:35.69, lng:139.69, role:'Formulated' },
      { city:'Hong Kong', country:'HK',          flag:'🇭🇰', lat:22.28, lng:114.16, role:'Distributed' },
      { city:'London',    country:'UK',          flag:'🇬🇧', lat:51.51, lng:-0.13,  role:'Sold' },
    ]},
  { id:3, product:'Coffee',      emoji:'☕', color:'#1A5C38',
    steps:[
      { city:'Nairobi',   country:'Kenya',       flag:'🇰🇪', lat:-1.29, lng:36.82,  role:'Grown' },
      { city:'Amsterdam', country:'Netherlands', flag:'🇳🇱', lat:52.37, lng:4.90,   role:'Roasted' },
      { city:'Casablanca',country:'Morocco',     flag:'🇲🇦', lat:33.59, lng:-7.62,  role:'In your cup' },
    ]},
  { id:4, product:'Textiles',    emoji:'👕', color:'#A01B1B',
    steps:[
      { city:'Dhaka',     country:'Bangladesh',  flag:'🇧🇩', lat:23.81, lng:90.41,  role:'Sewn' },
      { city:'Dubai',     country:'UAE',         flag:'🇦🇪', lat:25.20, lng:55.27,  role:'Cleared' },
      { city:'São Paulo', country:'Brazil',      flag:'🇧🇷', lat:-23.55,lng:-46.63, role:'Worn' },
    ]},
]

const W=900, H=450
const proj=(lat:number,lng:number)=>({ x:((lng+180)/360)*W, y:((90-lat)/180)*H })
function mkArc(s:{x:number;y:number}, e:{x:number;y:number}){
  const dx=Math.abs(s.x-e.x), ex=dx>W/2?e.x+(s.x>e.x?W:-W):e.x
  const mx=(s.x+ex)/2, my=Math.min(s.y,e.y)-Math.min(60,dx*.16)
  return `M ${s.x} ${s.y} Q ${mx} ${my} ${ex} ${e.y}`
}

/* ═══════════════════════════════════════════
   SUPPLY CHAIN MAP — refined, restrained
═══════════════════════════════════════════ */
function SupplyChainMap() {
  const [active, setActive] = useState(0)
  const [step,   setStep]   = useState(0)

  const svgMap = useMemo(()=>{
    const m = new DottedMap({ height:58, grid:'diagonal' })
    return m.getSVG({ radius:.32, color:'#0D0D0D', shape:'circle', backgroundColor:'transparent' })
  },[])

  useEffect(()=>{
    const t = setInterval(()=>{
      setStep(s=>{
        if(s<2) return s+1
        setActive(a=>(a+1)%CHAINS.length)
        return 0
      })
    }, 2200)
    return ()=>clearInterval(t)
  },[])

  const chain = CHAINS[active]
  const col   = chain.color
  const pts   = chain.steps.map(s=>proj(s.lat,s.lng))
  const arc1  = mkArc(pts[0],pts[1])
  const arc2  = mkArc(pts[1],pts[2])
  const DR    = 1.6

  return (
    <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',gap:0}}>

      {/* MAP */}
      <div style={{
        flex:1,position:'relative',margin:'0 24px',
        borderRadius:16,overflow:'hidden',minHeight:0,
        background:'#F5F3EF',
        boxShadow:'inset 0 0 0 1px rgba(0,0,0,.07)',
      }}>
        {/* dot map — very subtle */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMap)}`}
          alt="" draggable={false}
          style={{
            position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',
            opacity:.13,
            WebkitMaskImage:'linear-gradient(to bottom,transparent 0%,black 12%,black 88%,transparent 100%)',
            maskImage:'linear-gradient(to bottom,transparent 0%,black 12%,black 88%,transparent 100%)',
          }}/>

        {/* warm radial wash tinted to chain color — very soft */}
        <AnimatePresence>
          <motion.div key={`tint-${active}`}
            initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            transition={{duration:1.1}}
            style={{position:'absolute',inset:0,pointerEvents:'none',
              background:`radial-gradient(ellipse 80% 65% at 50% 55%,${col}0C 0%,transparent 70%)`}}/>
        </AnimatePresence>

        {/* SVG arcs + pins */}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
          style={{position:'absolute',inset:0,width:'100%',height:'100%',overflow:'visible'}}>
          <defs>
            <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor={col} stopOpacity="0"/>
              <stop offset="25%"  stopColor={col} stopOpacity=".9"/>
              <stop offset="75%"  stopColor={col} stopOpacity=".9"/>
              <stop offset="100%" stopColor={col} stopOpacity="0"/>
            </linearGradient>
            <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor={col} stopOpacity="0"/>
              <stop offset="25%"  stopColor={col} stopOpacity=".9"/>
              <stop offset="75%"  stopColor={col} stopOpacity=".9"/>
              <stop offset="100%" stopColor={col} stopOpacity="0"/>
            </linearGradient>
            <filter id="fglow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            <filter id="fpin" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="7" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          {/* inactive dots */}
          {CHAINS.map((ch,ci)=> ci===active ? null :
            ch.steps.map((st,si)=>{
              const p=proj(st.lat,st.lng)
              return <circle key={`${ci}-${si}`} cx={p.x} cy={p.y} r={2}
                fill="rgba(13,13,13,.12)" stroke="rgba(255,255,255,.8)" strokeWidth={.8}/>
            })
          )}

          {/* arc 1 — ghost */}
          <path d={arc1} fill="none" stroke={`${col}18`} strokeWidth={1.5} strokeDasharray="4 7"/>
          {/* arc 1 — draw */}
          <motion.path d={arc1} fill="none" stroke="url(#g1)" strokeWidth={2.5} strokeLinecap="round"
            key={`a1-${active}-${step}`}
            initial={{pathLength:0}} animate={{pathLength:step>=1?1:0}}
            transition={{duration:DR,ease:[.35,0,.2,1]}}/>
          {/* arc 1 — traveling dot */}
          {step===0&&(
            <motion.circle r={5} fill={col} filter="url(#fglow)" opacity={.9}
              key={`t1-${active}`}
              initial={{offsetDistance:'0%',opacity:0}}
              animate={{offsetDistance:['0%','100%'],opacity:[0,.9,.9,0]}}
              transition={{duration:DR,ease:'easeInOut'}}
              style={{offsetPath:`path('${arc1}')`}}/>
          )}

          {/* arc 2 — ghost */}
          <path d={arc2} fill="none" stroke={`${col}18`} strokeWidth={1.5} strokeDasharray="4 7"/>
          {/* arc 2 — draw */}
          <motion.path d={arc2} fill="none" stroke="url(#g2)" strokeWidth={2.5} strokeLinecap="round"
            key={`a2-${active}-${step}`}
            initial={{pathLength:0}} animate={{pathLength:step>=2?1:0}}
            transition={{duration:DR,ease:[.35,0,.2,1]}}/>
          {step===1&&(
            <motion.circle r={5} fill={col} filter="url(#fglow)" opacity={.9}
              key={`t2-${active}`}
              initial={{offsetDistance:'0%',opacity:0}}
              animate={{offsetDistance:['0%','100%'],opacity:[0,.9,.9,0]}}
              transition={{duration:DR,ease:'easeInOut'}}
              style={{offsetPath:`path('${arc2}')`}}/>
          )}

          {/* pins */}
          {pts.map((p,i)=>{
            const reached=i<=step, isCur=i===step
            return(
              <g key={`${active}-p${i}`}>
                {/* subtle pulse ring on current */}
                {isCur&&[1].map(r=>(
                  <motion.circle key={r} cx={p.x} cy={p.y} r={7}
                    fill="none" stroke={col} strokeWidth={1}
                    animate={{r:[7,20],opacity:[.4,0]}}
                    transition={{duration:2,repeat:Infinity,ease:'easeOut'}}/>
                ))}
                {/* soft halo */}
                {reached&&<circle cx={p.x} cy={p.y} r={14}
                  fill={col} opacity={.07} filter="url(#fpin)"/>}
                {/* pin body — refined diamond/circle hybrid */}
                <motion.circle cx={p.x} cy={p.y} r={reached?6:4}
                  fill={reached?col:'#D6D1CA'}
                  stroke="white" strokeWidth={reached?1.8:1.4}
                  animate={isCur?{r:[6,7,6]}:{}}
                  transition={{duration:2,repeat:Infinity,ease:'easeInOut'}}/>
                {/* inner dot */}
                {reached&&<circle cx={p.x} cy={p.y} r={2} fill="white" opacity={.9}/>}

                {/* floating label — only for reached/current */}
                {reached&&(
                  <motion.g
                    initial={{opacity:0,y:4}} animate={{opacity:1,y:0}}
                    transition={{delay:.3,duration:.5,ease:[.4,0,.2,1]}}>
                    {/* label pill */}
                    <rect x={p.x-28} y={p.y-38} width={56} height={20} rx={6}
                      fill="white" opacity={.94}
                      style={{filter:'drop-shadow(0 1px 4px rgba(0,0,0,.10))'}}/>
                    <text x={p.x} y={p.y-25} textAnchor="middle"
                      fontSize={7} fontWeight={700}
                      fill={col} fontFamily="DM Sans,system-ui"
                      letterSpacing=".04em">
                      {chain.steps[i].role.toUpperCase()}
                    </text>
                    <text x={p.x} y={p.y-14} textAnchor="middle"
                      fontSize={8} fontWeight={800}
                      fill="#1A1A1A" fontFamily="DM Sans,system-ui">
                      {chain.steps[i].city}
                    </text>
                    {/* connector line */}
                    <line x1={p.x} y1={p.y-18} x2={p.x} y2={p.y-7}
                      stroke="rgba(0,0,0,.12)" strokeWidth={1}/>
                  </motion.g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {/* PRODUCT TABS — slim, pill style */}
      <div style={{display:'flex',gap:5,padding:'12px 24px 0',
        overflowX:'auto',scrollbarWidth:'none',flexShrink:0,justifyContent:'center'}}>
        {CHAINS.map((ch,i)=>(
          <button key={i} onClick={()=>{setActive(i);setStep(0)}}
            style={{
              display:'flex',alignItems:'center',gap:4,
              padding:'4px 10px',borderRadius:100,
              fontSize:10.5,fontWeight:700,cursor:'pointer',
              whiteSpace:'nowrap',fontFamily:'DM Sans,sans-serif',
              transition:'all .2s',
              border:`1.5px solid ${i===active?ch.color+'66':'rgba(0,0,0,.08)'}`,
              background:i===active?`${ch.color}0D`:'transparent',
              color:i===active?ch.color:'#A0998F',
              letterSpacing:'.01em',
            }}>
            <div style={{width:5,height:5,borderRadius:'50%',flexShrink:0,
              background:i===active?ch.color:'rgba(0,0,0,.18)'}}/>
            {ch.product}
          </button>
        ))}
      </div>

      {/* STEP INFO — three-column, very clean */}
      <AnimatePresence mode="wait">
        <motion.div key={`${active}-${step}`}
          initial={{opacity:0,y:5}} animate={{opacity:1,y:0}}
          exit={{opacity:0,y:-4}} transition={{duration:.22,ease:[.4,0,.2,1]}}
          style={{
            margin:'10px 24px 0',flexShrink:0,
            display:'flex',gap:0,
            background:'white',
            border:'1px solid rgba(0,0,0,.07)',
            borderRadius:14,
            overflow:'hidden',
            boxShadow:'0 1px 8px rgba(0,0,0,.05)',
          }}>
          {/* accent line */}
          <div style={{position:'absolute',top:0,left:0,right:0,height:2,
            background:`linear-gradient(90deg,transparent,${col}80,transparent)`}}
            className="accent-line"/>
          {chain.steps.map((s,i)=>{
            const done=i<step, cur=i===step, dim=i>step
            return(
              <div key={i} style={{
                flex:1,padding:'12px 14px',
                borderRight:i<2?'1px solid rgba(0,0,0,.06)':'none',
                position:'relative',
                background:cur?`${col}05`:'white',
                transition:'background .3s',
              }}>
                {/* top indicator */}
                <div style={{display:'flex',alignItems:'center',gap:5,marginBottom:7}}>
                  <motion.div style={{
                    width:20,height:20,borderRadius:6,flexShrink:0,
                    display:'flex',alignItems:'center',justifyContent:'center',
                    background:done||cur?col:'rgba(0,0,0,.06)',
                    transition:'background .35s',
                  }}>
                    {done
                      ? <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5 4-4" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      : <span style={{fontSize:9,fontWeight:800,color:cur?'white':'#C0BBB4',lineHeight:1}}>{i+1}</span>
                    }
                  </motion.div>
                  <span style={{fontSize:8.5,fontWeight:700,
                    color:dim?'#D5CFC8':col,
                    letterSpacing:'.06em',textTransform:'uppercase',lineHeight:1}}>
                    {s.role}
                  </span>
                </div>
                <div style={{fontSize:12,fontWeight:800,color:dim?'#CEC8C0':'#0D0D0D',
                  letterSpacing:'-.2px',lineHeight:1.2,transition:'color .35s'}}>
                  {s.flag} {s.city}
                </div>
                <div style={{fontSize:9.5,color:dim?'#DAD5CE':'#B0A89E',
                  marginTop:2,fontWeight:500}}>{s.country}</div>
              </div>
            )
          })}
        </motion.div>
      </AnimatePresence>

      {/* STATS ROW */}
      <div style={{margin:'10px 24px 16px',display:'flex',alignItems:'center',
        justifyContent:'space-between',flexShrink:0}}>
        <p style={{fontSize:11,color:'#B0A89E',fontWeight:500,lineHeight:1.5,maxWidth:170,fontStyle:'italic'}}>
          Every product traced,<br/>farm&nbsp;to&nbsp;shelf.
        </p>
        <div style={{display:'flex',gap:0,borderRadius:12,border:'1px solid rgba(0,0,0,.07)',
          overflow:'hidden',background:'white',boxShadow:'0 1px 6px rgba(0,0,0,.04)'}}>
          {[['10K+','Products'],['50+','Countries'],['100%','Verified']].map(({0:n,1:l},i)=>(
            <div key={l} style={{padding:'8px 13px',textAlign:'center',
              borderRight:i<2?'1px solid rgba(0,0,0,.06)':'none'}}>
              <div style={{fontSize:13,fontWeight:900,color:'#0D0D0D',
                letterSpacing:'-.5px',lineHeight:1}}>{n}</div>
              <div style={{fontSize:8,color:'#C0B8B0',fontWeight:600,marginTop:2,
                textTransform:'uppercase',letterSpacing:'.05em'}}>{l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   AUTH PANEL — premium split-screen
═══════════════════════════════════════════════════════ */
const SPRING = { type:'spring' as const, stiffness:280, damping:30, mass:.9 }

export default function AuthPanel({ mode, children }:{
  mode:'login'|'register'; children:React.ReactNode
}) {
  const il      = mode==='login'
  const prevRef = useRef<'login'|'register'>(mode)
  const [dir, setDir] = useState<1|-1>(1)

  useEffect(()=>{
    if(prevRef.current!==mode){
      setDir(mode==='login' ? -1 : 1)
      prevRef.current = mode
    }
  },[mode])

  const mapV = {
    initial: (d:number) => ({ x: d>0 ? '100%' : '-100%', opacity: 0 }),
    animate: { x: '0%', opacity: 1 },
    exit:    (d:number) => ({ x: d>0 ? '-100%' : '100%', opacity: 0 }),
  }
  const formV = {
    initial: (d:number) => ({ x: d>0 ? '-6%' : '6%', opacity: 0, scale:.985 }),
    animate: { x: '0%', opacity: 1, scale: 1 },
    exit:    (d:number) => ({ x: d>0 ? '6%' : '-6%', opacity: 0, scale:.985 }),
  }

  return (
    <div style={{ minHeight:'100vh', fontFamily:"'DM Sans',system-ui,sans-serif",
      overflow:'hidden', background:'#EDEAE4', position:'relative' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800;9..40,900&display=swap');
        *,*::before,*::after { box-sizing:border-box; margin:0; padding:0 }

        /* ── INPUTS ── */
        .ai {
          width:100%; padding:13px 16px 13px 46px;
          font-size:14px; font-family:'DM Sans',sans-serif; font-weight:500;
          background:#FAFAF9; border:1.5px solid #E4E0DA; border-radius:11px;
          color:#111; outline:none; transition:all .2s;
        }
        .ai.ni { padding-left:16px }
        .ai:focus {
          border-color:#111; background:white;
          box-shadow:0 0 0 3px rgba(13,13,13,.05)
        }
        .ai::placeholder { color:#C0B8B0; font-weight:400 }

        .ai-select {
          width:100%; padding:13px 38px 13px 46px;
          font-size:14px; font-family:'DM Sans',sans-serif; font-weight:500;
          background:#FAFAF9; border:1.5px solid #E4E0DA; border-radius:11px;
          color:#111; outline:none; transition:all .2s; appearance:none; cursor:pointer;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23bbb' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
          background-repeat:no-repeat; background-position:right 14px center
        }
        .ai-select:focus { border-color:#111; background:white; box-shadow:0 0 0 3px rgba(13,13,13,.05) }

        /* ── BUTTONS ── */
        .btn-ink {
          width:100%; padding:14px 20px; border-radius:12px;
          background:#111; color:white;
          font-weight:700; font-size:14.5px; font-family:'DM Sans',sans-serif;
          border:none; cursor:pointer; transition:all .22s;
          display:flex; align-items:center; justify-content:center; gap:8px;
          letter-spacing:-.1px;
        }
        .btn-ink:hover:not(:disabled) {
          background:#222; transform:translateY(-1px);
          box-shadow:0 8px 24px rgba(0,0,0,.18)
        }
        .btn-ink:active:not(:disabled) { transform:translateY(0) }
        .btn-ink:disabled { opacity:.38; cursor:not-allowed }

        .submit-btn {
          width:100%; padding:14px 20px; border-radius:12px;
          background:#111; color:white;
          font-weight:700; font-size:14.5px; font-family:'DM Sans',sans-serif;
          border:none; cursor:pointer; transition:all .22s;
          display:flex; align-items:center; justify-content:center; gap:8px;
        }
        .submit-btn:hover:not(:disabled) {
          background:#222; transform:translateY(-1px);
          box-shadow:0 8px 24px rgba(0,0,0,.18)
        }
        .submit-btn:disabled { opacity:.38; cursor:not-allowed }

        .btn-soft {
          flex:1; padding:13px; border-radius:12px;
          background:#FAFAF9; border:1.5px solid #E4E0DA;
          font-weight:600; font-size:13.5px; color:#555; cursor:pointer;
          font-family:'DM Sans',sans-serif; transition:all .2s;
          display:flex; align-items:center; justify-content:center; gap:7px
        }
        .btn-soft:hover { border-color:#111; color:#111 }

        .social-btn {
          display:flex; align-items:center; justify-content:center; gap:9px;
          padding:13px 16px; border-radius:12px;
          background:#FAFAF9; border:1.5px solid #E4E0DA;
          font-size:13.5px; font-weight:600; color:#222; cursor:pointer;
          transition:all .2s; font-family:'DM Sans',sans-serif;
          text-decoration:none; flex:1
        }
        .social-btn:hover { border-color:#111; box-shadow:0 3px 12px rgba(0,0,0,.07) }

        .label {
          display:block; font-size:11.5px; font-weight:700; color:#777;
          margin-bottom:7px; letter-spacing:.015em
        }

        .or-div { display:flex; align-items:center; gap:14px }
        .or-div::before,.or-div::after { content:''; flex:1; height:1px; background:#EAE6E0 }

        ::-webkit-scrollbar { width:4px }
        ::-webkit-scrollbar-track { background:transparent }
        ::-webkit-scrollbar-thumb { background:#D8D3CC; border-radius:2px }

        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        @keyframes tk   { from{transform:translateX(0)} to{transform:translateX(-50%)} }

        /* mobile: stacked single column */
        @media (max-width:700px) {
          .map-panel { display:none !important }
          .form-panel {
            position:relative !important; left:0 !important; right:0 !important;
            width:100% !important; min-height:100vh
          }
        }
      `}</style>

      {/* ══════════════════════════════════════════
          LEFT/RIGHT MAP PANEL
      ══════════════════════════════════════════ */}
      <AnimatePresence mode="popLayout" custom={dir} initial={false}>
        <motion.div key={`map-${mode}`}
          className="map-panel"
          custom={dir}
          variants={mapV}
          initial="initial" animate="animate" exit="exit"
          transition={SPRING}
          style={{
            position:'fixed', top:0, bottom:0,
            left: il ? 0 : 'auto',
            right: il ? 'auto' : 0,
            width:'50%', zIndex:20,
            background:'#EDEAE4',
            display:'flex', flexDirection:'column',
            overflow:'hidden',
            borderRight: il ? '1px solid rgba(0,0,0,.07)' : 'none',
            borderLeft:  il ? 'none' : '1px solid rgba(0,0,0,.07)',
          }}>

          {/* Very subtle grain texture overlay */}
          <div style={{
            position:'absolute',inset:0,pointerEvents:'none',zIndex:0,
            backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.025'/%3E%3C/svg%3E")`,
            opacity:.5,
          }}/>

          {/* ── HEADER ── */}
          <div style={{
            position:'relative',zIndex:2,
            padding:'22px 26px',
            display:'flex',alignItems:'center',justifyContent:'space-between',
            flexShrink:0,
          }}>
            {/* wordmark */}
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{
                width:32,height:32,background:'#111',borderRadius:9,
                display:'flex',alignItems:'center',justifyContent:'center',
                flexShrink:0,
              }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 11L7 3L12 11" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M4 8.5h6" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <div style={{fontWeight:800,fontSize:14,color:'#111',letterSpacing:'-.5px',lineHeight:1}}>ProdX</div>
                <div style={{fontSize:9,color:'#B0A89E',marginTop:1.5,letterSpacing:'.02em',fontWeight:500}}>Product Intelligence</div>
              </div>
            </div>

            {/* live badge */}
            <div style={{
              display:'flex',alignItems:'center',gap:5,
              padding:'5px 11px',borderRadius:100,
              background:'rgba(255,255,255,.7)',
              border:'1px solid rgba(0,0,0,.08)',
              backdropFilter:'blur(8px)',
            }}>
              <motion.div
                animate={{opacity:[1,.2,1]}}
                transition={{duration:2,repeat:Infinity,ease:'easeInOut'}}
                style={{width:5,height:5,borderRadius:'50%',background:'#1A6B3C',flexShrink:0}}/>
              <span style={{fontSize:9.5,fontWeight:700,color:'#1A5C34',letterSpacing:'.07em'}}>LIVE</span>
            </div>
          </div>

          {/* ── HEADLINE ── */}
          <div style={{padding:'0 26px 10px',flexShrink:0,position:'relative',zIndex:1}}>
            <h2 style={{
              fontSize:'clamp(17px,1.85vw,23px)',fontWeight:800,color:'#111',
              letterSpacing:'-1.2px',lineHeight:1.08,
            }}>
              Know exactly where<br/>
              your product <em style={{fontStyle:'italic',fontWeight:700,color:'#8B6914'}}>comes from.</em>
            </h2>
            <p style={{fontSize:12,color:'#B0A89E',marginTop:7,lineHeight:1.6,fontWeight:400,maxWidth:310}}>
              Real-time supply chain visibility — from origin to shelf.
            </p>
          </div>

          {/* ── MAP ── */}
          <div style={{flex:1,overflow:'hidden',position:'relative',zIndex:1,minHeight:0}}>
            <SupplyChainMap/>
          </div>

          {/* ── TICKER ── */}
          <div style={{
            borderTop:'1px solid rgba(0,0,0,.07)',overflow:'hidden',
            padding:'9px 0',flexShrink:0,zIndex:2,position:'relative',
            background:'rgba(237,234,228,.97)',
          }}>
            <div style={{display:'flex',gap:48,animation:'tk 36s linear infinite',whiteSpace:'nowrap'}}>
              {[...Array(2)].map((_,ri)=>
                ['Origin Verified','Chain Traced','Route Mapped','10K+ Products','100% Transparent','Factory Audited'].map((t,i)=>(
                  <span key={`${ri}-${i}`} style={{
                    fontSize:8.5,fontWeight:600,color:'rgba(0,0,0,.28)',
                    letterSpacing:'.09em',textTransform:'uppercase',
                    display:'inline-flex',alignItems:'center',gap:8,
                  }}>
                    <span style={{width:2.5,height:2.5,borderRadius:'50%',background:'#8B6914',
                      display:'inline-block',flexShrink:0}}/>
                    {t}
                  </span>
                ))
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* ══════════════════════════════════════════
          FORM PANEL — white, clean
      ══════════════════════════════════════════ */}
      <AnimatePresence mode="popLayout" custom={dir} initial={false}>
        <motion.div key={`form-${mode}`}
          className="form-panel"
          custom={dir}
          variants={formV}
          initial="initial" animate="animate" exit="exit"
          transition={SPRING}
          style={{
            position:'fixed', top:0, bottom:0,
            left: il ? '50%' : 0,
            width:'50%', zIndex:10,
            background:'#FEFDFB',
            display:'flex',flexDirection:'column',
            boxShadow: il
              ? '-1px 0 0 rgba(0,0,0,.07),-12px 0 36px rgba(0,0,0,.04)'
              : '1px 0 0 rgba(0,0,0,.07),12px 0 36px rgba(0,0,0,.04)',
          }}>

          {/* top nav bar */}
          <div style={{
            padding:'18px 44px',
            display:'flex',alignItems:'center',justifyContent:'space-between',
            borderBottom:'1px solid #F0EDE7',flexShrink:0,
          }}>
            <Link href="/"
              style={{
                fontSize:12.5,color:'#B0A89E',textDecoration:'none',
                fontWeight:600,transition:'color .18s',
                display:'flex',alignItems:'center',gap:5,letterSpacing:'-.1px',
              }}
              onMouseEnter={e=>(e.currentTarget.style.color='#111')}
              onMouseLeave={e=>(e.currentTarget.style.color='#B0A89E')}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Back
            </Link>
            <div style={{fontSize:12.5,color:'#B0A89E',fontWeight:500}}>
              {il ? 'New to ProdX? ' : 'Already have an account? '}
              <Link href={il?'/auth/register':'/auth/login'}
                style={{color:'#111',fontWeight:700,textDecoration:'none',
                  borderBottom:'1px solid rgba(0,0,0,.12)',paddingBottom:.5}}>
                {il ? 'Sign up' : 'Sign in'}
              </Link>
            </div>
          </div>

          {/* form scroll area */}
          <div style={{
            flex:1,overflowY:'auto',padding:'44px 44px 60px',
            display:'flex',flexDirection:'column',alignItems:'center',
          }}>
            <div style={{width:'100%',maxWidth:392}}>{children}</div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}