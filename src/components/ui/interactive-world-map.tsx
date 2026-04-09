'use client'
// FILE: src/components/ui/interactive-world-map.tsx

import { useEffect, useRef, useState, useCallback } from 'react'

/* ─────────────────────────────────────────────────────────────────
   Simplified continent outlines as SVG paths (viewBox 0 0 1000 500)
   These are representative shapes that look like continents
───────────────────────────────────────────────────────────────── */
const CONTINENTS = [
  // North America
  { id: 'na', d: 'M 115 85 L 130 80 L 155 75 L 185 72 L 210 78 L 230 88 L 245 105 L 255 125 L 260 148 L 252 165 L 238 180 L 220 198 L 205 210 L 190 218 L 175 215 L 162 208 L 148 195 L 135 178 L 125 162 L 118 148 L 112 130 L 110 112 Z', opacity: 0.18 },
  // South America
  { id: 'sa', d: 'M 195 235 L 215 228 L 232 232 L 248 245 L 258 262 L 262 282 L 258 305 L 248 328 L 235 348 L 220 362 L 205 370 L 192 365 L 182 350 L 178 330 L 178 308 L 182 288 L 188 268 Z', opacity: 0.18 },
  // Europe
  { id: 'eu', d: 'M 440 80 L 455 72 L 475 70 L 495 75 L 510 85 L 518 98 L 515 112 L 505 122 L 488 128 L 470 125 L 455 115 L 445 102 Z', opacity: 0.2 },
  // Africa
  { id: 'af', d: 'M 455 150 L 472 142 L 492 145 L 510 155 L 522 172 L 528 195 L 528 220 L 522 245 L 510 268 L 495 285 L 478 295 L 462 290 L 448 278 L 438 260 L 432 238 L 432 215 L 436 192 L 442 172 Z', opacity: 0.18 },
  // Asia
  { id: 'as', d: 'M 535 60 L 562 52 L 595 48 L 632 50 L 668 55 L 700 62 L 728 72 L 748 85 L 758 100 L 755 118 L 742 132 L 722 142 L 698 148 L 672 150 L 645 148 L 618 142 L 592 132 L 568 118 L 548 105 L 536 90 Z', opacity: 0.2 },
  // Australia
  { id: 'au', d: 'M 678 295 L 700 288 L 722 292 L 740 305 L 748 322 L 745 340 L 732 352 L 715 358 L 698 355 L 682 342 L 672 325 L 672 308 Z', opacity: 0.18 },
]

/* Route: Morocco → Rotterdam → distribution → Casablanca */
const ROUTE_NODES = [
  { id: 'origin',   x: 458, y: 155, label: 'Factory',          city: 'Casablanca',  color: '#f59e0b', r: 5 },
  { id: 'hub1',     x: 470, y: 98,  label: 'Distribution Hub', city: 'Rotterdam',   color: '#818cf8', r: 4 },
  { id: 'hub2',     x: 548, y: 78,  label: 'Transit',          city: 'Dubai',       color: '#818cf8', r: 4 },
  { id: 'hub3',     x: 635, y: 55,  label: 'Regional Hub',     city: 'Singapore',   color: '#818cf8', r: 4 },
  { id: 'dest',     x: 458, y: 165, label: 'You',              city: 'Your Region', color: '#10b981', r: 6 },
]

/* Grid of background dots */
function buildDots() {
  const dots: { x: number; y: number; opacity: number }[] = []
  for (let x = 20; x <= 980; x += 28) {
    for (let y = 20; y <= 480; y += 28) {
      dots.push({ x, y, opacity: 0.06 + Math.random() * 0.08 })
    }
  }
  return dots
}
const DOTS = buildDots()

/* Build curved SVG path between nodes */
function curvePath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const cpX = (prev.x + curr.x) / 2
    const cpY = Math.min(prev.y, curr.y) - 30
    d += ` Q ${cpX} ${cpY} ${curr.x} ${curr.y}`
  }
  return d
}

export function InteractiveWorldMap() {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const animRef = useRef<number>(0)
  const [mousePos, setMousePos]     = useState({ x: 0.5, y: 0.5 })
  const [progress, setProgress]     = useState(0)   // 0–1 route draw progress
  const [glowNode, setGlowNode]     = useState(0)   // active pulsing node index
  const [particles, setParticles]   = useState<{ id:number; x:number; y:number; t:number; speed:number }[]>([])
  const [mounted, setMounted]       = useState(false)

  // Mouse parallax
  useEffect(() => {
    const h = (e: MouseEvent) => setMousePos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight })
    window.addEventListener('mousemove', h, { passive: true })
    return () => window.removeEventListener('mousemove', h)
  }, [])

  // Mount flag (avoids hydration mismatch)
  useEffect(() => { setMounted(true) }, [])

  // Route draw animation
  useEffect(() => {
    let start: number | null = null
    const duration = 5000 // 5s to draw full route

    const tick = (ts: number) => {
      if (!start) start = ts
      const elapsed = ts - start
      const p = Math.min(elapsed / duration, 1)
      setProgress(p)
      if (p < 1) animRef.current = requestAnimationFrame(tick)
    }
    // small delay before starting
    const delay = setTimeout(() => { animRef.current = requestAnimationFrame(tick) }, 600)
    return () => { clearTimeout(delay); cancelAnimationFrame(animRef.current) }
  }, [])

  // Cycle active glow node
  useEffect(() => {
    const t = setInterval(() => setGlowNode(n => (n + 1) % ROUTE_NODES.length), 1400)
    return () => clearInterval(t)
  }, [])

  // Particle system along route
  useEffect(() => {
    let pid = 0
    const spawn = setInterval(() => {
      if (progress > 0.1) {
        pid++
        const routePt = ROUTE_NODES[Math.floor(Math.random() * (ROUTE_NODES.length - 1))]
        setParticles(prev => [
          ...prev.slice(-14), // max 15 particles
          { id: pid, x: routePt.x + (Math.random() - 0.5) * 20, y: routePt.y + (Math.random() - 0.5) * 20, t: 0, speed: 0.008 + Math.random() * 0.012 }
        ])
      }
    }, 180)

    const move = setInterval(() => {
      setParticles(prev => prev
        .map(p => ({ ...p, t: p.t + p.speed, y: p.y - 0.4 }))
        .filter(p => p.t < 1)
      )
    }, 40)

    return () => { clearInterval(spawn); clearInterval(move) }
  }, [progress])

  const parallaxX = (mousePos.x - 0.5) * 18
  const parallaxY = (mousePos.y - 0.5) * 10

  // SVG path for the full route
  const routePath = curvePath(ROUTE_NODES.map(n => ({ x: n.x, y: n.y })))

  // Approximate total path length for strokeDasharray
  const pathLen = 820

  if (!mounted) return (
    <div className="fixed inset-0 z-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(102,126,234,.06) 0%, transparent 70%)' }} aria-hidden="true"/>
  )

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 overflow-hidden" style={{ pointerEvents: 'none' }} aria-hidden="true">
      <style>{`
        @keyframes nodePulse { 0%,100%{transform:scale(1);opacity:.6} 50%{transform:scale(1.8);opacity:0} }
        @keyframes nodeGlow  { 0%,100%{opacity:.4} 50%{opacity:1} }
        @keyframes scanLine  { 0%{transform:translateY(-100%)} 100%{transform:translateY(500px)} }
        @keyframes floatUp   { 0%{opacity:.8;transform:translateY(0) scale(1)} 100%{opacity:0;transform:translateY(-18px) scale(.5)} }
        @keyframes gridFade  { 0%,100%{opacity:.5} 50%{opacity:.9} }
      `}</style>

      <div
        className="absolute inset-0"
        style={{ transform: `translate(${parallaxX}px,${parallaxY}px)`, transition: 'transform .25s ease-out' }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 1000 500"
          style={{ width:'100%', height:'100%', position:'absolute', inset:0 }}
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            {/* Radial glow for nodes */}
            <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.8"/>
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0"/>
            </radialGradient>
            <radialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9"/>
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0"/>
            </radialGradient>
            <radialGradient id="greenGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.9"/>
              <stop offset="100%" stopColor="#10b981" stopOpacity="0"/>
            </radialGradient>
            {/* Route gradient */}
            <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor="#f59e0b"/>
              <stop offset="40%"  stopColor="#818cf8"/>
              <stop offset="100%" stopColor="#10b981"/>
            </linearGradient>
            {/* Filter: soft glow */}
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="8" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            {/* Clip path for reveal animation */}
            <mask id="routeMask">
              <path
                d={routePath}
                stroke="white"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={pathLen}
                strokeDashoffset={pathLen - progress * pathLen}
                style={{ transition: 'stroke-dashoffset .05s linear' }}
              />
            </mask>
          </defs>

          {/* ── 1. Background atmosphere ── */}
          <rect width="1000" height="500" fill="transparent"/>
          <ellipse cx="500" cy="250" rx="600" ry="320" fill="url(#routeGrad)" opacity="0.02"/>

          {/* ── 2. Dot grid ── */}
          {DOTS.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="0.8" fill="rgba(148,163,184,0.35)" opacity={d.opacity}/>
          ))}

          {/* ── 3. Latitude / longitude grid lines ── */}
          {[100, 200, 300, 400].map(y => (
            <line key={`lat${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="rgba(148,163,184,0.04)" strokeWidth="0.5"/>
          ))}
          {[100, 200, 300, 400, 500, 600, 700, 800, 900].map(x => (
            <line key={`lng${x}`} x1={x} y1="0" x2={x} y2="500" stroke="rgba(148,163,184,0.04)" strokeWidth="0.5"/>
          ))}

          {/* ── 4. Continent fills ── */}
          {CONTINENTS.map(cont => (
            <g key={cont.id}>
              <path d={cont.d} fill="rgba(148,163,184,0.12)" stroke="rgba(148,163,184,0.2)" strokeWidth="0.5"/>
              {/* inner texture dots */}
              <path d={cont.d} fill="none" stroke="rgba(148,163,184,0.06)" strokeWidth="3" strokeDasharray="1 8"/>
            </g>
          ))}

          {/* ── 5. Route: glow shadow ── */}
          <path
            d={routePath}
            fill="none"
            stroke="url(#routeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.08"
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen - progress * pathLen}
            filter="url(#softGlow)"
          />

          {/* ── 6. Route: dashed base ── */}
          <path
            d={routePath}
            fill="none"
            stroke="rgba(148,163,184,0.15)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="6 6"
          />

          {/* ── 7. Route: animated colored line ── */}
          <path
            d={routePath}
            fill="none"
            stroke="url(#routeGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.85"
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen - progress * pathLen}
            filter="url(#glow)"
          />

          {/* ── 8. Moving dot along route ── */}
          {progress > 0 && progress < 1 && (
            <circle r="4" fill="#fff" opacity="0.9" filter="url(#glow)">
              <animateMotion
                dur="5s"
                repeatCount="indefinite"
                path={routePath}
              />
            </circle>
          )}

          {/* ── 9. Node halos + dots ── */}
          {ROUTE_NODES.map((node, i) => {
            const visible = progress >= (i / (ROUTE_NODES.length - 1)) * 0.85
            const isGlowing = i === glowNode
            const glowId = i === 0 ? 'goldGlow' : i === ROUTE_NODES.length - 1 ? 'greenGlow' : 'nodeGlow'
            return (
              <g key={node.id} opacity={visible ? 1 : 0} style={{ transition: 'opacity .4s' }}>
                {/* outer pulse ring */}
                <circle
                  cx={node.x} cy={node.y} r={node.r * 3.5}
                  fill={`url(#${glowId})`}
                  opacity={isGlowing ? 0.5 : 0.15}
                  style={{ animation: isGlowing ? 'nodePulse 1.4s ease-in-out infinite' : 'none', transformOrigin:`${node.x}px ${node.y}px` }}
                />
                {/* middle ring */}
                <circle cx={node.x} cy={node.y} r={node.r * 1.8} fill="none" stroke={node.color} strokeWidth="0.8" opacity={isGlowing ? 0.6 : 0.2}/>
                {/* core dot */}
                <circle cx={node.x} cy={node.y} r={node.r} fill={node.color} opacity="0.95" filter="url(#glow)"/>
                {/* bright center */}
                <circle cx={node.x} cy={node.y} r={node.r * 0.45} fill="white" opacity="0.8"/>
              </g>
            )
          })}

          {/* ── 10. Node labels ── */}
          {ROUTE_NODES.map((node, i) => {
            const visible = progress >= (i / (ROUTE_NODES.length - 1)) * 0.85
            const isActive = i === glowNode
            const yOffset = i % 2 === 0 ? -14 : 14
            return (
              <g key={`lbl${node.id}`} opacity={visible ? 1 : 0} style={{ transition: 'opacity .5s' }}>
                <rect
                  x={node.x - 30} y={node.y + yOffset - 10}
                  width="60" height="18" rx="4"
                  fill="rgba(15,15,19,0.75)"
                  stroke={isActive ? node.color : 'rgba(255,255,255,.08)'}
                  strokeWidth={isActive ? '0.8' : '0.5'}
                />
                <text
                  x={node.x} y={node.y + yOffset + 2}
                  textAnchor="middle"
                  fill={isActive ? node.color : 'rgba(255,255,255,0.65)'}
                  fontSize="6"
                  fontWeight={isActive ? '800' : '600'}
                  fontFamily="DM Sans, system-ui, sans-serif"
                  letterSpacing="0.3"
                >
                  {node.city}
                </text>
              </g>
            )
          })}

          {/* ── 11. Particles ── */}
          {particles.map(p => (
            <circle
              key={p.id}
              cx={p.x} cy={p.y} r={1.2}
              fill="rgba(129,140,248,0.7)"
              opacity={0.8 * (1 - p.t)}
              style={{ animation: 'floatUp .8s ease-out forwards' }}
            />
          ))}

          {/* ── 12. Corner hex decorations ── */}
          {[
            { x: 50,  y: 50  },
            { x: 950, y: 50  },
            { x: 50,  y: 450 },
            { x: 950, y: 450 },
          ].map((pos, i) => (
            <g key={i} opacity="0.12">
              <circle cx={pos.x} cy={pos.y} r="18" fill="none" stroke="rgba(148,163,184,0.4)" strokeWidth="0.5"/>
              <circle cx={pos.x} cy={pos.y} r="10" fill="none" stroke="rgba(148,163,184,0.3)" strokeWidth="0.5" strokeDasharray="3 4"/>
              <circle cx={pos.x} cy={pos.y} r="3"  fill="rgba(148,163,184,0.4)"/>
            </g>
          ))}

          {/* ── 13. Distance arcs between nodes ── */}
          {ROUTE_NODES.slice(0, -1).map((node, i) => {
            const next = ROUTE_NODES[i + 1]
            const dist = Math.round(Math.sqrt((next.x-node.x)**2+(next.y-node.y)**2) * 12)
            const mx = (node.x + next.x) / 2
            const my = (node.y + next.y) / 2 - 22
            return (
              <text key={i} x={mx} y={my} textAnchor="middle"
                fill="rgba(148,163,184,0.35)" fontSize="5" fontFamily="DM Sans, monospace"
                opacity={progress > 0.5 ? 1 : 0} style={{ transition: 'opacity .6s' }}
              >
                ~{dist} km
              </text>
            )
          })}

          {/* ── 14. Scan line effect (subtle) ── */}
          <rect
            x="0" y="0" width="1000" height="2"
            fill="rgba(129,140,248,0.04)"
            style={{ animation: 'scanLine 8s linear infinite' }}
          />

          {/* ── 15. Top-right watermark ── */}
          <text x="972" y="18" textAnchor="end" fill="rgba(148,163,184,0.2)" fontSize="7"
            fontFamily="DM Sans, system-ui" fontWeight="700" letterSpacing="1">
            PRODX · SUPPLY INTELLIGENCE
          </text>
        </svg>
      </div>
    </div>
  )
}