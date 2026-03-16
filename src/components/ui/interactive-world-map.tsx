// FILE: src/components/ui/interactive-world-map.tsx
'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * ONE PATH ONLY — from X to X (creative curve)
 * We keep viewBox 0..100 so positions match your design style.
 */
const singlePath = 'M 12 30 Q 30 10 48 36 T 78 50 Q 90 56 92 72'

/**
 * Two X markers: start and end of the journey
 */
const xStart = { x: 12, y: 30 }
const xEnd = { x: 92, y: 72 }

export function InteractiveWorldMap() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 })

  // one-time intro
  const introPlayedRef = useRef(false)
  const [introRun, setIntroRun] = useState(false)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth
      const y = e.clientY / window.innerHeight
      setMousePos({ x, y })
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    // run intro once
    if (!introPlayedRef.current) {
      introPlayedRef.current = true
      setIntroRun(true)

      // stop "active state" after animation ends (so it doesn't loop)
      const t = setTimeout(() => setIntroRun(false), 7000)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        clearTimeout(t)
      }
    }

    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  // subtle parallax (same as before)
  const parallaxX = (mousePos.x - 0.5) * 12
  const parallaxY = (mousePos.y - 0.5) * 12

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 overflow-hidden"
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{
          transform: `translate(${parallaxX}px, ${parallaxY}px)`,
        }}
      >
        {/* ONE clean creative path */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Main dashed line */}
          <path
            d={singlePath}
            fill="none"
            stroke="rgba(148, 163, 184, 0.55)"     /* clearer than before */
            strokeWidth="0.38"                    /* thicker = clearer */
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4 3"                 /* dashed style */
            style={{
              // draw once on first load
              strokeDashoffset: introRun ? 220 : 0,
              animation: introRun ? 'prodXPathDraw 6.5s ease-out 1 forwards' : 'none',
            }}
          />

          {/* Optional subtle shadow copy (gives depth, still minimal) */}
          <path
            d={singlePath}
            fill="none"
            stroke="rgba(148, 163, 184, 0.18)"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4 3"
            style={{
              strokeDashoffset: introRun ? 220 : 0,
              animation: introRun ? 'prodXPathDraw 6.5s ease-out 1 forwards' : 'none',
              filter: 'blur(0.3px)',
            }}
          />
        </svg>

        {/* X START */}
        <div
          className="absolute text-2xl font-light"
          style={{
            left: `${xStart.x}%`,
            top: `${xStart.y}%`,
            transform: 'translate(-50%, -50%) rotate(-10deg)',
            color: 'rgba(2, 6, 23, 0.85)',  // crisp black like your screenshot
            opacity: 1,
            animation: introRun ? 'prodXPop 700ms ease-out 1' : 'none',
          }}
        >
          ✕
        </div>

        {/* X END */}
        <div
          className="absolute text-2xl font-light"
          style={{
            left: `${xEnd.x}%`,
            top: `${xEnd.y}%`,
            transform: 'translate(-50%, -50%) rotate(8deg)',
            color: 'rgba(2, 6, 23, 0.85)',
            opacity: 1,
            animation: introRun ? 'prodXPop 700ms ease-out 1 6.0s' : 'none', // pops near the end
          }}
        >
          ✕
        </div>
      </div>
    </div>
  )
}
