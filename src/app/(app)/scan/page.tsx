'use client'
// FILE: src/app/scan/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BarcodeScanner } from '@/components/scanner/barcode-scanner'
import { motion } from 'framer-motion'
import {
  Loader2, Package, Search, ArrowRight, Scan, Shield, Zap,
  CheckCircle, AlertCircle, Clock, MapPin,
  Users, Lock, BarChart3, AlertTriangle, Hash, TrendingUp
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/auth-provider'
import Navbar from '@/components/Navbar'

/* ─────────────────────────────────────────
   FloatingPaths — extracted & tuned
   Black ink strokes on cream background
───────────────────────────────────────── */
function FloatingPaths({ position }: { position: number }) {
  const paths = Array.from({ length: 24 }, (_, i) => {
    const spread = i * 8 * position
    const vShift = i * 10
    return {
      id: i,
      d: `M-${360 - spread} -${160 + vShift}C-${360 - spread} -${160 + vShift} -${280 - spread} ${240 - vShift} ${180 - spread} ${380 - vShift}C${620 - spread} ${520 - vShift} ${700 - spread} ${900 - vShift} ${700 - spread} ${900 - vShift}`,
      width: 0.4 + i * 0.035,
      opacity: 0.03 + i * 0.016,
      duration: 20 + i * 1.2,
    }
  })

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: '-90vh', pointerEvents: 'none', zIndex: 0 }}>
      <svg
        style={{ width: '100%', height: '100%' }}
        viewBox="0 0 696 900"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
      >
        {paths.map(p => (
          <motion.path
            key={p.id}
            d={p.d}
            stroke="#0D0D0D"
            strokeWidth={p.width}
            strokeOpacity={p.opacity}
            initial={{ pathLength: 0.3, opacity: 0.4 }}
            animate={{
              pathLength: 1,
              opacity: [p.opacity * 0.5, p.opacity, p.opacity * 0.5],
              pathOffset: [0, 1, 0],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </svg>
    </div>
  )
}

/* ─────────────────────────────────────────
   Scan Page
───────────────────────────────────────── */
export default function ScanPage() {
  const router = useRouter()
  const { user } = useAuth()

  const [processing,    setProcessing]    = useState(false)
  const [error,         setError]         = useState('')
  const [scanCount,     setScanCount]     = useState(0)
  const [manualBarcode, setManualBarcode] = useState('')
  const [activeTab,     setActiveTab]     = useState<'camera' | 'manual'>('camera')
  const [lastScanned,   setLastScanned]   = useState<string | null>(null)

  useEffect(() => {
    const io = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('rv') }),
      { threshold: 0.1 }
    )
    document.querySelectorAll('.reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const handleBarcodeScan = async (barcode: string) => {
    setProcessing(true); setError(''); setScanCount(c => c + 1); setLastScanned(barcode)
    try {
      const supabase = createClient()
      if (user) await supabase.from('scan_history').insert({ user_id: user.id, barcode, scan_method: activeTab })
      const { data: product } = await supabase.from('products').select('*').eq('barcode', barcode).single()
      if (product) { router.push(`/products/${product.id}`); return }
      const response = await fetch(`/api/products/lookup?barcode=${barcode}`)
      if (!response.ok) throw new Error('External lookup failed')
      const data = await response.json()
      if (data.product) router.push(`/products/${data.product.id}`)
      else { setError(`"${barcode}" not found.`); setProcessing(false) }
    } catch (err) {
      console.error('Scan error:', err)
      setError('Failed to process. Try again.')
      setProcessing(false)
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualBarcode.trim()) handleBarcodeScan(manualBarcode.trim())
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F0EDE8', fontFamily: "'DM Sans', system-ui, sans-serif", color: '#0D0D0D', display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        ::-webkit-scrollbar { width: 7px; }
        ::-webkit-scrollbar-track { background: #F0EDE8; }
        ::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }

        .nav-pill { padding: 8px 18px; border-radius: 100px; font-size: 14px; font-weight: 500; color: #555; transition: all .2s; text-decoration: none; }
        .nav-pill:hover { background: rgba(0,0,0,.07); color: #000; }

        .scanner-shell {
          position: relative; border-radius: 20px; overflow: hidden;
          background: #080808;
          box-shadow: 0 0 0 1px rgba(0,0,0,.1), 0 24px 64px rgba(0,0,0,.22), 0 6px 18px rgba(0,0,0,.1);
        }
        .wc { position: absolute; z-index: 12; pointer-events: none; }
        .wc-tl{top:0;left:0} .wc-tr{top:0;right:0;transform:scaleX(-1)}
        .wc-bl{bottom:0;left:0;transform:scaleY(-1)} .wc-br{bottom:0;right:0;transform:scale(-1)}
        @keyframes wcGlow { 0%,100%{opacity:.5} 50%{opacity:1} }
        .wc svg { animation: wcGlow 2.8s ease-in-out infinite; }

        @keyframes beam { 0%{top:8%;opacity:1} 90%{opacity:.9} 100%{top:92%;opacity:.05} }
        .scan-beam {
          position: absolute; left: 0; right: 0; height: 1.5px; z-index: 8; pointer-events: none;
          background: linear-gradient(90deg,transparent,rgba(99,195,120,.85),#22c55e,rgba(99,195,120,.85),transparent);
          box-shadow: 0 0 12px rgba(34,197,94,.75), 0 0 4px rgba(34,197,94,1);
          animation: beam 2.2s ease-in-out infinite alternate;
        }
        .reticle { position:absolute;top:50%;left:50%;transform:translate(-50%,-60%);width:46%;aspect-ratio:2.6/1;z-index:6;pointer-events:none;border:1px solid rgba(255,255,255,.13);border-radius:5px; }

        .proc { position:absolute;inset:0;z-index:20;background:rgba(240,237,232,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;backdrop-filter:blur(10px);border-radius:20px; }

        .bc-input {
          width:100%;padding:16px 20px;font-size:20px;font-weight:800;
          font-family:'DM Sans',sans-serif;letter-spacing:.08em;
          background:rgba(13,13,13,.04);border:2px solid rgba(0,0,0,.1);
          border-radius:14px;color:#0D0D0D;outline:none;transition:all .2s;text-align:center;
        }
        .bc-input:focus { border-color:#0D0D0D;background:white;box-shadow:0 0 0 4px rgba(13,13,13,.06); }
        .bc-input::placeholder { color:#ccc;font-weight:400;font-size:15px;letter-spacing:.02em; }

        .lookup-btn {
          width:100%;padding:15px;border-radius:14px;
          background:#0D0D0D;color:#F0EDE8;
          font-weight:800;font-size:15px;font-family:'DM Sans',sans-serif;
          border:none;cursor:pointer;transition:all .25s;
          display:flex;align-items:center;justify-content:center;gap:9px;
        }
        .lookup-btn:hover { transform:translateY(-2px);box-shadow:0 10px 28px rgba(0,0,0,.2);background:#1a1a1a; }
        .lookup-btn:disabled { opacity:.35;cursor:not-allowed;transform:none;box-shadow:none; }

        .tab-strip { display:flex;gap:3px;background:rgba(0,0,0,.06);border-radius:14px;padding:4px; }
        .tab-item {
          flex:1;padding:10px 18px;border-radius:11px;font-size:13px;font-weight:700;
          border:none;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all .22s;
          display:flex;align-items:center;justify-content:center;gap:7px;
        }
        .tab-item.on  { background:white;color:#0D0D0D;box-shadow:0 2px 10px rgba(0,0,0,.12); }
        .tab-item.off { background:transparent;color:#888; }
        .tab-item.off:hover { color:#0D0D0D; }

        .info-card { background:white;border-radius:22px;border:1px solid rgba(0,0,0,.07);transition:transform .25s,box-shadow .25s; }
        .info-card:hover { transform:translateY(-3px);box-shadow:0 14px 40px rgba(0,0,0,.09); }

        .r-item { display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:13px;background:#F7F5F1;border:1px solid rgba(0,0,0,.06);text-decoration:none;color:inherit;transition:all .2s; }
        .r-item:hover { background:white;border-color:rgba(0,0,0,.12);transform:translateX(3px); }

        .sp { display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:100px;font-size:11px;font-weight:700; }
        .sp-err  { background:rgba(184,50,50,.08);border:1px solid rgba(184,50,50,.2);color:#B83232; }
        .sp-live { background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.22);color:#16a34a; }

        .tag { display:inline-flex;align-items:center;gap:6px;padding:5px 13px;border-radius:100px;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:rgba(0,0,0,.06);color:#666; }

        .cta-strip { background:#0D0D0D;border-radius:26px;padding:40px 44px;position:relative;overflow:hidden; }
        .cta-strip::before { content:'';position:absolute;top:-40%;left:50%;transform:translateX(-50%);width:500px;height:300px;background:radial-gradient(ellipse,rgba(43,91,224,.18) 0%,transparent 70%);pointer-events:none; }
        .cta-strip::after  { content:'';position:absolute;bottom:-30%;right:-5%;width:280px;height:280px;background:radial-gradient(circle,rgba(193,123,47,.12) 0%,transparent 70%);pointer-events:none; }

        .fl { font-size:14px;color:#888;text-decoration:none;transition:color .2s; }
        .fl:hover { color:#0D0D0D; }

        @keyframes fu { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        .fu{animation:fu .65s cubic-bezier(.4,0,.2,1) forwards;opacity:0}
        .fu.d1{animation-delay:.06s}.fu.d2{animation-delay:.14s}.fu.d3{animation-delay:.22s}.fu.d4{animation-delay:.30s}.fu.d5{animation-delay:.38s}

        .reveal{opacity:0;transform:translateY(30px);transition:opacity .7s cubic-bezier(.4,0,.2,1),transform .7s cubic-bezier(.4,0,.2,1)}
        .reveal.rv{opacity:1;transform:translateY(0)}
        .reveal.rd1{transition-delay:.07s}.reveal.rd2{transition-delay:.16s}.reveal.rd3{transition-delay:.25s}.reveal.rd4{transition-delay:.34s}

        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        .spin { animation:spin .9s linear infinite; }
        @keyframes shimmer { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
        .sk { background:linear-gradient(90deg,#ede9e3 25%,#e4e0da 50%,#ede9e3 75%);background-size:400px 100%;animation:shimmer 1.4s infinite;border-radius:10px; }

        @keyframes livePulse { 0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.5)} 50%{box-shadow:0 0 0 5px rgba(34,197,94,0)} }
        .live-dot { animation:livePulse 2s ease-in-out infinite; }
      `}</style>

      {/* ── NAVBAR (auth-aware, replaces hardcoded header) ── */}
      <Navbar />

      <main style={{ flex: 1, paddingTop: 66 /* offset for fixed navbar */ }}>

        {/* ══ HERO ══ */}
        <section style={{ position: 'relative', background: '#F0EDE8', minHeight: '90vh', display: 'flex', alignItems: 'center', overflow: 'visible' }}>
          <FloatingPaths position={1} />
          <FloatingPaths position={-1} />
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(240,237,232,.55) 0%, transparent 100%)', pointerEvents: 'none', zIndex: 1 }} />

          <div style={{ position: 'relative', zIndex: 2, maxWidth: 1200, margin: '0 auto', padding: '48px 28px 80px', width: '100%', display: 'grid', gridTemplateColumns: '1fr 460px', gap: 72, alignItems: 'center' }}>

            {/* ── LEFT ── */}
            <div>
              <motion.div
                className="fu d1"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.05 }}
                style={{ marginBottom: 22 }}
              >
                <span className="tag"><Scan size={11}/> Instant Scanner</span>
              </motion.div>

              <h1 style={{ fontSize: 'clamp(44px,5.5vw,76px)', fontWeight: 900, letterSpacing: '-3px', lineHeight: .95, color: '#0D0D0D', marginBottom: 26 }}>
                <span style={{ display: 'block' }}>
                  {['Stop', 'guessing.'].map((word, wi) => (
                    <span key={wi} style={{ display: 'inline-block', marginRight: wi === 0 ? '0.22em' : '0' }}>
                      {word.split('').map((letter, li) => (
                        <motion.span
                          key={`0-${wi}-${li}`}
                          initial={{ y: 60, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: wi * 0.08 + li * 0.025, type: 'spring', stiffness: 160, damping: 22 }}
                          style={{ display: 'inline-block' }}
                        >
                          {letter}
                        </motion.span>
                      ))}
                    </span>
                  ))}
                </span>
                <span style={{ display: 'block' }}>
                  {['Start', 'scanning.'].map((word, wi) => (
                    <span key={wi} style={{ display: 'inline-block', marginRight: wi === 0 ? '0.22em' : '0' }}>
                      {word.split('').map((letter, li) => (
                        <motion.span
                          key={`1-${wi}-${li}`}
                          initial={{ y: 60, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: 0.18 + wi * 0.08 + li * 0.025, type: 'spring', stiffness: 160, damping: 22 }}
                          style={{ display: 'inline-block' }}
                        >
                          {letter}
                        </motion.span>
                      ))}
                    </span>
                  ))}
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.55 }}
                style={{ fontSize: 18, color: '#666', lineHeight: 1.68, maxWidth: 400, marginBottom: 40 }}
              >
                Every product hides the truth in its label. One scan reveals safety scores, ingredients, origin, and whether you're holding the real thing.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.7 }}
                style={{ display: 'flex', flexDirection: 'column', gap: 11, marginBottom: 44 }}
              >
                {[
                  { icon: <Shield size={15} color="#1A6B3C"/>, bg: 'rgba(26,107,60,.09)',  text: 'Full safety & allergen analysis on every scan' },
                  { icon: <TrendingUp size={15} color="#2B5BE0"/>, bg: 'rgba(43,91,224,.09)', text: 'AI-powered trust score detects fakes instantly' },
                  { icon: <MapPin size={15} color="#C17B2F"/>,   bg: 'rgba(193,123,47,.09)', text: 'Real origin data — country and factory verified' },
                ].map(({ icon, bg, text }) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
                    <p style={{ fontSize: 14, color: '#555', fontWeight: 500 }}>{text}</p>
                  </div>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.88 }}
                style={{ display: 'flex', gap: 32, paddingTop: 28, borderTop: '1px solid rgba(0,0,0,.1)' }}
              >
                {[['10K+','Products'],['92%','Accuracy'],['<1s','Per scan'],['1.2K','Brands']].map(([n,l]) => (
                  <div key={l}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#0D0D0D', letterSpacing: '-1px', lineHeight: 1, marginBottom: 3 }}>{n}</div>
                    <div style={{ fontSize: 12, color: '#aaa', fontWeight: 500 }}>{l}</div>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* ── RIGHT: scanner ── */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <div className="tab-strip" style={{ marginBottom: 14 }}>
                <button className={`tab-item ${activeTab==='camera'?'on':'off'}`} onClick={()=>setActiveTab('camera')}>
                  <Scan size={14}/> Camera Scan
                </button>
                <button className={`tab-item ${activeTab==='manual'?'on':'off'}`} onClick={()=>setActiveTab('manual')}>
                  <Hash size={14}/> Enter Barcode
                </button>
              </div>

              {activeTab === 'camera' ? (
                <div className="scanner-shell">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span className="live-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }}/>
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,.38)', letterSpacing: '.1em', textTransform: 'uppercase' }}>Live · Auto-detect</span>
                    </div>
                    {error
                      ? <span className="sp sp-err"><AlertCircle size={10}/> Error</span>
                      : <span className="sp sp-live"><span style={{ width:4,height:4,borderRadius:'50%',background:'#4ade80',display:'inline-block'}}/>Active</span>
                    }
                  </div>

                  <div style={{ position: 'relative', margin: '12px 14px', borderRadius: 12, overflow: 'hidden' }}>
                    <div className="wc wc-tl"><svg width="36" height="36" fill="none"><path d="M3 23 L3 3 L23 3" stroke="rgba(255,255,255,.65)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
                    <div className="wc wc-tr"><svg width="36" height="36" fill="none"><path d="M3 23 L3 3 L23 3" stroke="rgba(255,255,255,.65)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
                    <div className="wc wc-bl"><svg width="36" height="36" fill="none"><path d="M3 23 L3 3 L23 3" stroke="rgba(255,255,255,.65)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
                    <div className="wc wc-br"><svg width="36" height="36" fill="none"><path d="M3 23 L3 3 L23 3" stroke="rgba(255,255,255,.65)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
                    {!processing && <div className="scan-beam"/>}
                    <div className="reticle"/>
                    {processing && (
                      <div className="proc">
                        <div style={{ width:60,height:60,borderRadius:'50%',background:'rgba(193,123,47,.1)',border:'2px solid rgba(193,123,47,.3)',display:'flex',alignItems:'center',justifyContent:'center' }}>
                          <Loader2 size={26} color="#C17B2F" className="spin"/>
                        </div>
                        <div style={{ textAlign:'center' }}>
                          <p style={{ fontSize:15,fontWeight:700,color:'#0D0D0D',marginBottom:3 }}>Identifying…</p>
                          {lastScanned && <p style={{ fontSize:10,color:'#aaa',fontFamily:'monospace',letterSpacing:'.08em' }}>{lastScanned}</p>}
                        </div>
                      </div>
                    )}
                    <BarcodeScanner onScan={handleBarcodeScan} onError={setError}/>
                  </div>

                  <div style={{ padding:'8px 16px 14px',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                    <span style={{ fontSize:11,color:'rgba(255,255,255,.28)',fontWeight:500 }}>
                      {scanCount > 0 ? `${scanCount} scan${scanCount>1?'s':''} this session` : 'Hold steady — no button needed'}
                    </span>
                    <button onClick={()=>setActiveTab('manual')}
                      style={{ display:'inline-flex',alignItems:'center',gap:5,padding:'5px 12px',borderRadius:100,background:'rgba(255,255,255,.07)',border:'1px solid rgba(255,255,255,.1)',color:'rgba(255,255,255,.5)',fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:'DM Sans,sans-serif',transition:'all .2s' }}
                      onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,.13)';e.currentTarget.style.color='white'}}
                      onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,.07)';e.currentTarget.style.color='rgba(255,255,255,.5)'}}
                    >
                      <Hash size={10}/> Type instead
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ background:'white',borderRadius:22,border:'1px solid rgba(0,0,0,.08)',padding:'28px 24px',boxShadow:'0 8px 32px rgba(0,0,0,.07)' }}>
                  <div style={{ display:'flex',alignItems:'center',gap:13,marginBottom:22 }}>
                    <div style={{ width:46,height:46,borderRadius:14,background:'#0D0D0D',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
                      <Hash size={19} color="white"/>
                    </div>
                    <div>
                      <p style={{ fontSize:17,fontWeight:900,color:'#0D0D0D',letterSpacing:'-0.5px',marginBottom:2 }}>Enter barcode</p>
                      <p style={{ fontSize:12,color:'#aaa' }}>Numbers printed below the bars</p>
                    </div>
                  </div>
                  <form onSubmit={handleManualSubmit} style={{ display:'flex',flexDirection:'column',gap:10 }}>
                    <input type="text" value={manualBarcode}
                      onChange={e=>setManualBarcode(e.target.value.replace(/[^0-9\s\-]/g,''))}
                      placeholder="0 00000 00000 0"
                      className="bc-input" autoFocus maxLength={20}
                    />
                    <div style={{ display:'flex',justifyContent:'space-between',paddingBottom:2 }}>
                      <span style={{ fontSize:11,color:'#ccc' }}>EAN-13 · UPC-A · any format</span>
                      <span style={{ fontSize:11,fontWeight:700,fontFamily:'monospace',color:manualBarcode.replace(/\D/g,'').length>0?'#0D0D0D':'#ddd' }}>
                        {manualBarcode.replace(/\D/g,'').length} digits
                      </span>
                    </div>
                    <button type="submit" disabled={manualBarcode.replace(/\D/g,'').length<4||processing} className="lookup-btn">
                      {processing?<><Loader2 size={15} className="spin"/> Looking up…</>:<><Search size={15}/> Look Up Product <ArrowRight size={14}/></>}
                    </button>
                  </form>
                  {error && (
                    <div style={{ marginTop:10,padding:'11px 14px',background:'rgba(184,50,50,.06)',border:'1px solid rgba(184,50,50,.15)',borderRadius:12,display:'flex',alignItems:'center',gap:8 }}>
                      <AlertCircle size={13} color="#B83232"/>
                      <span style={{ fontSize:12,color:'#B83232',fontWeight:600 }}>{error}</span>
                    </div>
                  )}
                  <button onClick={()=>setActiveTab('camera')}
                    style={{ marginTop:14,width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'12px',borderRadius:13,background:'transparent',border:'1.5px solid rgba(0,0,0,.1)',color:'#777',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'DM Sans,sans-serif',transition:'all .2s' }}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor='#0D0D0D';e.currentTarget.style.color='#0D0D0D'}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(0,0,0,.1)';e.currentTarget.style.color='#777'}}
                  >
                    <Scan size={13}/> Use camera instead
                  </button>
                </div>
              )}

              <p style={{ marginTop:14,fontSize:13,color:'#aaa',textAlign:'center' }}>
                No barcode?{' '}
                <Link href="/search" style={{ color:'#C17B2F',fontWeight:700,textDecoration:'none' }}>Search by name →</Link>
              </p>
            </motion.div>
          </div>
        </section>

        {/* ══ WHAT YOU GET ══ */}
        <section style={{ background:'#F0EDE8',padding:'68px 28px 52px',borderTop:'1px solid rgba(0,0,0,.06)' }}>
          <div style={{ maxWidth:1200,margin:'0 auto' }}>
            <div className="reveal" style={{ marginBottom:36 }}>
              <span className="tag" style={{ marginBottom:12,display:'inline-flex' }}>What you get</span>
              <h2 style={{ fontSize:'clamp(28px,3.5vw,44px)',fontWeight:900,letterSpacing:'-2px',color:'#0D0D0D',lineHeight:1.05,maxWidth:480 }}>
                Every scan unlocks the full picture
              </h2>
            </div>
            <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14 }}>
              {[
                { icon:<Shield size={22} color="#1A6B3C"/>, bg:'rgba(26,107,60,.08)',   title:'Safety Score',   desc:'Ingredient & allergen breakdown in seconds.' },
                { icon:<Zap    size={22} color="#C17B2F"/>, bg:'rgba(193,123,47,.08)',  title:'Trust Rating',   desc:'AI catches fakes before you buy them.' },
                { icon:<MapPin size={22} color="#2B5BE0"/>, bg:'rgba(43,91,224,.08)',   title:'Origin Tracked', desc:'Full supply chain transparency every time.' },
                { icon:<Search size={22} color="#7C3AED"/>, bg:'rgba(124,58,237,.08)',  title:'Alternatives',   desc:'Safer, more ethical options for any product.' },
              ].map(({ icon, bg, title, desc }, i) => (
                <div key={title} className={`info-card reveal rd${i+1}`} style={{ padding:'24px 22px' }}>
                  <div style={{ width:48,height:48,borderRadius:14,background:bg,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:18 }}>{icon}</div>
                  <h3 style={{ fontSize:16,fontWeight:700,color:'#0D0D0D',marginBottom:8 }}>{title}</h3>
                  <p style={{ fontSize:13,color:'#888',lineHeight:1.6 }}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ HOW IT WORKS + RECENT SCANS ══ */}
        <section style={{ background:'#F0EDE8',padding:'0 28px 68px' }}>
          <div style={{ maxWidth:1200,margin:'0 auto',display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 }}>
            <div className="info-card reveal rd1" style={{ padding:'28px 26px' }}>
              <p style={{ fontSize:11,fontWeight:700,letterSpacing:'.07em',textTransform:'uppercase',color:'#bbb',marginBottom:22 }}>How it works</p>
              {[
                { n:'01',l:'Open any product',  d:'Any packaged item with a visible barcode' },
                { n:'02',l:'Aim or type it in', d:'Camera auto-detects — or type manually' },
                { n:'03',l:'Read your report',  d:'Safety, origin, trust & alternatives' },
              ].map(({ n,l,d },i) => (
                <div key={n} style={{ display:'flex',gap:14,padding:'14px 0',borderBottom:i<2?'1px solid rgba(0,0,0,.06)':'none' }}>
                  <div style={{ width:36,height:36,borderRadius:11,background:'#0D0D0D',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1 }}>
                    <span style={{ fontSize:12,fontWeight:900,color:'white' }}>{n}</span>
                  </div>
                  <div>
                    <p style={{ fontSize:15,fontWeight:700,color:'#0D0D0D',marginBottom:4 }}>{l}</p>
                    <p style={{ fontSize:13,color:'#aaa',lineHeight:1.5 }}>{d}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="info-card reveal rd2" style={{ padding:'28px 26px' }}>
              <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:22 }}>
                <p style={{ fontSize:11,fontWeight:700,letterSpacing:'.07em',textTransform:'uppercase',color:'#bbb',display:'flex',alignItems:'center',gap:6 }}>
                  <Clock size={11}/> Recent scans
                </p>
                {scanCount > 0 && (
                  <span style={{ fontSize:11,fontWeight:700,color:'#1A6B3C',background:'rgba(26,107,60,.08)',border:'1px solid rgba(26,107,60,.16)',padding:'3px 9px',borderRadius:100 }}>
                    {scanCount} this session
                  </span>
                )}
              </div>
              {user ? <RecentScansLight userId={user.id}/> : (
                <div style={{ textAlign:'center',padding:'28px 0' }}>
                  <div style={{ width:52,height:52,borderRadius:16,background:'rgba(0,0,0,.05)',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 14px' }}>
                    <Clock size={22} color="#ccc"/>
                  </div>
                  <p style={{ fontSize:15,color:'#ccc',marginBottom:6,fontWeight:600 }}>No scan history yet</p>
                  <p style={{ fontSize:13,color:'#ddd',marginBottom:20 }}>Sign in to track scans across devices</p>
                  <Link href="/auth/login" style={{ display:'inline-flex',alignItems:'center',gap:7,padding:'11px 22px',borderRadius:100,background:'#0D0D0D',color:'#F0EDE8',fontWeight:700,fontSize:13,textDecoration:'none' }}>
                    Sign In <ArrowRight size={13}/>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ══ CTA STRIP ══ */}
        <section style={{ padding:'0 28px 72px' }}>
          <div style={{ maxWidth:1200,margin:'0 auto' }}>
            <div className="cta-strip reveal">
              <div style={{ position:'relative',zIndex:1,display:'flex',alignItems:'center',justifyContent:'space-between',gap:24,flexWrap:'wrap' }}>
                <div>
                  <p style={{ fontSize:11,fontWeight:700,color:'rgba(193,123,47,.85)',letterSpacing:'.07em',textTransform:'uppercase',marginBottom:10 }}>No barcode?</p>
                  <h2 style={{ fontSize:'clamp(22px,2.8vw,36px)',fontWeight:900,letterSpacing:'-1.5px',color:'white',lineHeight:1.05,marginBottom:8 }}>Search by product name</h2>
                  <p style={{ fontSize:14,color:'rgba(255,255,255,.45)',lineHeight:1.6,maxWidth:380 }}>
                    Type any brand or product and get the same full intelligence report instantly.
                  </p>
                </div>
                <Link href="/search" style={{ display:'inline-flex',alignItems:'center',gap:9,padding:'15px 30px',borderRadius:100,background:'white',color:'#0D0D0D',fontWeight:700,fontSize:15,textDecoration:'none',flexShrink:0,transition:'all .2s' }}
                  onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow='0 10px 28px rgba(255,255,255,.18)'}}
                  onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow=''}}
                >
                  <Search size={16}/> Search Products <ArrowRight size={15}/>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ══ FOOTER ══ */}
      <footer style={{ borderTop:'1px solid rgba(0,0,0,.06)',background:'#F0EDE8' }}>
        <div style={{ maxWidth:1200,margin:'0 auto',padding:'52px 28px 24px' }}>
          <div style={{ display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr',gap:40,marginBottom:36 }}>
            <div>
              <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:12 }}>
                <div style={{ width:34,height:34,background:'#0D0D0D',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center' }}>
                  <span style={{ color:'white',fontWeight:800,fontSize:13 }}>PX</span>
                </div>
                <span style={{ fontWeight:800,color:'#0D0D0D',fontSize:15 }}>ProdX</span>
              </div>
              <p style={{ fontSize:13,color:'#888',lineHeight:1.65,maxWidth:220 }}>Clear product intelligence for everyone. Know what you're buying.</p>
            </div>
            {[
              { head:'Product',   links:[['Barcode Scanner','/scan'],['Product Search','/search'],['My Dashboard','/dashboard']] },
              { head:'Resources', links:[['Product Database','/search'],['Scan History','/dashboard'],['Favourites','/dashboard']] },
              { head:'Account',   links:[['Sign In','/auth/login'],['Create Account','/auth/register']] },
            ].map(({ head,links }) => (
              <div key={head}>
                <h4 style={{ fontWeight:800,color:'#0D0D0D',marginBottom:12,fontSize:13 }}>{head}</h4>
                <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
                  {links.map(([l,h]) => <Link key={l} href={h} className="fl">{l}</Link>)}
                </div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop:20,borderTop:'1px solid rgba(0,0,0,.06)',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12 }}>
            <div style={{ display:'flex',flexWrap:'wrap',gap:20 }}>
              {([[<Lock size={12}/>, 'Secure & Private'],[<CheckCircle size={12}/>, 'Verified Data'],[<Users size={12}/>, '10K+ Users'],[<BarChart3 size={12}/>, 'Real-time']] as [React.ReactNode,string][]).map(([icon,label]) => (
                <div key={String(label)} style={{ display:'flex',alignItems:'center',gap:5,color:'#aaa',fontSize:12,fontWeight:500 }}>{icon} {label}</div>
              ))}
            </div>
            <p style={{ fontSize:12,color:'#aaa' }}>© {new Date().getFullYear()} ProdX. All rights reserved.</p>
          </div>
        </div>
        <div style={{ padding:'0 28px 24px' }}>
          <div style={{ maxWidth:1200,margin:'0 auto',padding:'11px 16px',background:'#FFFBEB',border:'1px solid rgba(193,123,47,.22)',borderRadius:10 }}>
            <p style={{ fontSize:11,color:'#92400E',display:'flex',alignItems:'center',justifyContent:'center',gap:6 }}>
              <AlertTriangle size={12} style={{ flexShrink:0 }}/>
              <span><strong>Disclaimer:</strong> ProdX provides informational intelligence only. Not legal or medical advice. Always verify with official sources.</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function RecentScansLight({ userId }: { userId: string }) {
  const [scans,setScans] = useState<any[]>([])
  const [loading,setLoading] = useState(true)

  useEffect(() => {
    const fetchScans = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('scan_history').select('*, products(*)')
        .eq('user_id', userId).order('scanned_at', { ascending: false }).limit(4)
      setScans(data || []); setLoading(false)
    }
    fetchScans()
  }, [userId])

  if (loading) return (
    <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
      {[1,2,3].map(i => <div key={i} className="sk" style={{ height:48 }}/>)}
    </div>
  )

  if (scans.length === 0) return (
    <div style={{ textAlign:'center',padding:'20px 0' }}>
      <p style={{ fontSize:14,color:'#ccc',marginBottom:4 }}>No scans yet.</p>
      <p style={{ fontSize:12,color:'#ddd' }}>Scan a product above to get started.</p>
    </div>
  )

  return (
    <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
      {scans.map(scan => (
        <Link key={scan.id} href={scan.product_id?`/products/${scan.product_id}`:'#'} className="r-item">
          <div style={{ width:34,height:34,borderRadius:10,background:'rgba(0,0,0,.06)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
            <Package size={14} color="#bbb"/>
          </div>
          <div style={{ flex:1,minWidth:0 }}>
            <p style={{ fontSize:13,fontWeight:700,color:'#0D0D0D',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginBottom:2 }}>
              {scan.products?.name || 'Unknown Product'}
            </p>
            <p style={{ fontSize:11,color:'#bbb',fontFamily:'monospace',letterSpacing:'.04em' }}>{scan.barcode}</p>
          </div>
          <p style={{ fontSize:11,color:'#ccc',flexShrink:0 }}>{new Date(scan.scanned_at).toLocaleDateString()}</p>
        </Link>
      ))}
    </div>
  )
}