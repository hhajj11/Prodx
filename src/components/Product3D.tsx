// FILE: src/components/Product3D.tsx
'use client'

import { useEffect, useRef } from 'react'

interface Product3DProps {
  size?: number
  autoRotate?: boolean
}

export default function Product3D({ size = 480, autoRotate = false }: Product3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  const killRef  = useRef<() => void>()

  useEffect(() => {
    if (!mountRef.current) return
    let raf: number

    const run = async () => {
      const THREE = await import('three')

      /* ── renderer ── */
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(size, size)
      renderer.toneMapping        = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.3
      renderer.outputColorSpace   = THREE.SRGBColorSpace
      mountRef.current!.appendChild(renderer.domElement)

      /* ── scene / camera ── */
      const scene  = new THREE.Scene()
      // Pull camera back so the bottle fits nicely — this was the main issue
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100)
      camera.position.set(0, 0, 9.5)   // ← far enough to see full bottle

      /* ── lights ── */
      scene.add(new THREE.AmbientLight(0xffffff, 1.8))   // bright ambient = always readable label

      const key = new THREE.DirectionalLight(0xfff5e0, 3.0)
      key.position.set(-3, 4, 5)
      scene.add(key)

      const fill = new THREE.DirectionalLight(0xe0eeff, 1.8)
      fill.position.set(5, 1, 3)
      scene.add(fill)

      const rim = new THREE.DirectionalLight(0xffeedd, 2.2)
      rim.position.set(0, 6, -4)
      scene.add(rim)

      const amberPt = new THREE.PointLight(0xc17b2f, 2.5, 14)
      scene.add(amberPt)

      const greenPt = new THREE.PointLight(0x1a6b3c, 1.5, 12)
      greenPt.position.set(-3.5, -1, 2)
      scene.add(greenPt)

      /* ── group ── */
      const group = new THREE.Group()
      scene.add(group)

      /* ── bottle shape ──
         Slim, tall, luxurious — clear neck + wide body + tapered base.
         Y range: -1.6 → +1.6 so the full bottle stays in view.       */
      const pts2d: [number, number][] = [
        [0.01, -1.55],   // centre bottom
        [0.22, -1.53],
        [0.42, -1.46],
        [0.55, -1.32],
        [0.62, -1.12],
        [0.65, -0.88],   // lower body
        [0.66, -0.52],
        [0.66, -0.10],
        [0.65,  0.26],   // mid body slight taper
        [0.64,  0.58],
        [0.63,  0.86],
        [0.60,  1.05],   // shoulder begins
        [0.52,  1.22],
        [0.40,  1.35],
        [0.30,  1.43],   // neck
        [0.24,  1.52],
        [0.22,  1.60],
        [0.23,  1.66],
        [0.26,  1.70],   // lip
      ]
      const shapePoints = pts2d.map(([x, y]) => new THREE.Vector2(x, y))
      const latheGeo    = new THREE.LatheGeometry(shapePoints, 128)

      const bodyMat = new THREE.MeshPhysicalMaterial({
        color:              new THREE.Color('#e0dbd0'),
        roughness:          0.06,
        metalness:          0.08,
        clearcoat:          1.0,
        clearcoatRoughness: 0.04,
        reflectivity:       1.0,
      })
      const bottleMesh = new THREE.Mesh(latheGeo, bodyMat)
      bottleMesh.castShadow = true
      group.add(bottleMesh)

      /* ── label texture ──
         The label wraps around Y ≈ -0.62 → +0.62 (height 1.24).
         We make the canvas large & crisp so text is sharp.            */
      const LW = 1024, LH = 512
      const cv = document.createElement('canvas')
      cv.width = LW; cv.height = LH
      const c  = cv.getContext('2d')!

      // --- dark base ---
      c.fillStyle = '#0e0e0e'
      c.fillRect(0, 0, LW, LH)

      // warm radial centre glow
      const cg = c.createRadialGradient(LW/2, LH/2, 0, LW/2, LH/2, 460)
      cg.addColorStop(0,   'rgba(193,123,47,0.20)')
      cg.addColorStop(0.6, 'rgba(193,123,47,0.06)')
      cg.addColorStop(1,   'rgba(0,0,0,0)')
      c.fillStyle = cg; c.fillRect(0, 0, LW, LH)

      // left edge gleam
      const eg = c.createLinearGradient(0, 0, 80, 0)
      eg.addColorStop(0, 'rgba(255,255,255,0.10)')
      eg.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = eg; c.fillRect(0, 0, 80, LH)

      // --- amber bands top & bottom ---
      const drawBand = (y: number, h: number) => {
        const g = c.createLinearGradient(0, 0, LW, 0)
        g.addColorStop(0,    'rgba(193,123,47,0)')
        g.addColorStop(0.10, '#c17b2f')
        g.addColorStop(0.50, '#e8a040')
        g.addColorStop(0.90, '#c17b2f')
        g.addColorStop(1,    'rgba(193,123,47,0)')
        c.fillStyle = g
        c.fillRect(0, y, LW, h)
      }
      drawBand(0,      16)
      drawBand(LH - 16, 16)

      // thin inner lines
      const drawLine = (y: number) => {
        const g = c.createLinearGradient(0, 0, LW, 0)
        g.addColorStop(0,    'rgba(193,123,47,0)')
        g.addColorStop(0.15, 'rgba(193,123,47,0.35)')
        g.addColorStop(0.85, 'rgba(193,123,47,0.35)')
        g.addColorStop(1,    'rgba(193,123,47,0)')
        c.fillStyle = g
        c.fillRect(0, y, LW, 1)
      }
      drawLine(36); drawLine(LH - 36)

      // --- brand name (large, centred, crisp) ---
      c.save()
      c.textAlign    = 'center'
      c.textBaseline = 'middle'
      c.shadowColor  = 'rgba(193,123,47,0.55)'
      c.shadowBlur   = 32
      c.fillStyle    = '#F5F0E8'
      c.font         = 'bold 148px Arial Black, Arial, sans-serif'
      c.fillText('ProdX', LW / 2, 175)
      c.shadowBlur   = 0
      c.restore()

      // --- amber subtitle ---
      c.save()
      c.textAlign    = 'center'
      c.textBaseline = 'middle'
      c.fillStyle    = 'rgba(193,123,47,0.95)'
      c.font         = '600 24px Arial, sans-serif'
      c.fillText('P R O D U C T   I N T E L L I G E N C E', LW / 2, 242)
      c.restore()

      // thin horizontal rule
      const hr = c.createLinearGradient(0, 0, LW, 0)
      hr.addColorStop(0,    'rgba(255,255,255,0)')
      hr.addColorStop(0.15, 'rgba(255,255,255,0.14)')
      hr.addColorStop(0.85, 'rgba(255,255,255,0.14)')
      hr.addColorStop(1,    'rgba(255,255,255,0)')
      c.fillStyle = hr; c.fillRect(0, 268, LW, 1)

      // --- barcode ---
      const bars = [3,1,2,1,3,2,1,2,3,1,1,2,3,1,2,1,3,2,1,1,2,3,1,2,2,1,3,1,2,3]
      let bx = 200
      bars.forEach((w, i) => {
        const bw = w * 6.2
        if (i % 2 === 0) {
          c.fillStyle = `rgba(245,240,232,${i % 3 === 0 ? 0.82 : 0.56})`
          c.fillRect(bx, 290, bw, i % 5 === 0 ? 58 : 46)
        }
        bx += bw + 2.8
      })
      c.save()
      c.textAlign = 'center'; c.textBaseline = 'top'
      c.fillStyle = 'rgba(245,240,232,0.28)'
      c.font = '400 17px monospace'
      c.fillText('8 712 645 1153 10', LW / 2, 357)
      c.restore()

      // --- verified badge ---
      c.save()
      c.beginPath(); c.arc(LW / 2, 418, 30, 0, Math.PI * 2)
      c.fillStyle   = 'rgba(26,107,60,0.18)'; c.fill()
      c.strokeStyle = 'rgba(26,107,60,0.65)'; c.lineWidth = 1.5; c.stroke()
      c.fillStyle = '#22c55e'; c.font = 'bold 14px Arial'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('✓ AUTH', LW / 2, 418)
      c.restore()

      const labelTex = new THREE.CanvasTexture(cv)
      labelTex.needsUpdate = true

      /* Label cylinder — same height as the body section it covers */
      const labelGeo = new THREE.CylinderGeometry(0.655, 0.655, 1.26, 128, 1, true)
      const labelMat = new THREE.MeshStandardMaterial({
        map:       labelTex,
        roughness: 0.55,
        metalness: 0.0,
        side:      THREE.FrontSide,
      })
      const labelMesh = new THREE.Mesh(labelGeo, labelMat)
      labelMesh.position.y = -0.10   // centre of mid-body region
      group.add(labelMesh)

      /* ── cap ── */
      const capGeo = new THREE.CylinderGeometry(0.215, 0.235, 0.28, 64)
      const capMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#111111'), roughness: 0.10,
        metalness: 0.75, clearcoat: 1.0, clearcoatRoughness: 0.06,
      })
      const cap = new THREE.Mesh(capGeo, capMat)
      cap.position.y = 1.60
      group.add(cap)

      // amber rings
      const ringGeo = new THREE.TorusGeometry(0.240, 0.018, 12, 64)
      const ringMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#c17b2f'), roughness: 0.12, metalness: 0.92,
      })
      ;[-0.06, 0.06].forEach(dy => {
        const r = new THREE.Mesh(ringGeo, ringMat)
        r.rotation.x = Math.PI / 2
        r.position.y = 1.48 + dy
        group.add(r)
      })

      /* ── bottom disc ── */
      const btmGeo = new THREE.CircleGeometry(0.42, 64)
      const btmMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#b0a898'), roughness: 0.4 })
      const btmMesh = new THREE.Mesh(btmGeo, btmMat)
      btmMesh.rotation.x = -Math.PI / 2
      btmMesh.position.y = -1.56
      group.add(btmMesh)

      /* ── shadow plane ── */
      const sC = document.createElement('canvas'); sC.width = sC.height = 256
      const sc2 = sC.getContext('2d')!
      const sg  = sc2.createRadialGradient(128, 118, 4, 128, 118, 106)
      sg.addColorStop(0,   'rgba(0,0,0,0.48)'); sg.addColorStop(0.5,'rgba(0,0,0,0.14)'); sg.addColorStop(1,'rgba(0,0,0,0)')
      sc2.fillStyle = sg; sc2.ellipse(128, 118, 106, 46, 0, 0, Math.PI*2); sc2.fill()
      const shad = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.8),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sC), transparent: true, depthWrite: false })
      )
      shad.rotation.x = -Math.PI / 2; shad.position.y = -1.60
      scene.add(shad)

      /* ── animation loop ── */
      const clock = new THREE.Clock()
      let sp = 0  // scale progress

      const tick = () => {
        raf = requestAnimationFrame(tick)
        const t = clock.getElapsedTime()

        if (sp < 1) {
          sp = Math.min(1, sp + 0.02)
          const s = 1 - Math.pow(1 - sp, 3)
          group.scale.set(s, s, s)
        }

        if (autoRotate) {
          group.rotation.y = t * 0.48
        } else {
          group.rotation.y += ( mouseRef.current.x * Math.PI * 0.7  - group.rotation.y) * 0.055
          group.rotation.x += (-mouseRef.current.y * Math.PI * 0.22 - group.rotation.x) * 0.055
        }

        group.position.y = Math.sin(t * 0.62) * 0.06

        amberPt.position.x = Math.sin(t * 0.40) * 4.2
        amberPt.position.z = Math.cos(t * 0.40) * 4.2
        amberPt.position.y = 1.0 + Math.sin(t * 0.27) * 1.0

        renderer.render(scene, camera)
      }
      tick()

      killRef.current = () => {
        cancelAnimationFrame(raf)
        renderer.dispose()
        labelTex.dispose()
        if (mountRef.current?.contains(renderer.domElement))
          mountRef.current.removeChild(renderer.domElement)
      }
    }

    run()

    const mv = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 }
    }
    window.addEventListener('mousemove', mv)
    return () => { window.removeEventListener('mousemove', mv); killRef.current?.() }
  }, [size, autoRotate])

  return <div ref={mountRef} style={{ width: size, height: size, background: 'transparent', cursor: 'grab' }} />
}