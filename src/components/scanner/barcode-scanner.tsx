'use client'
// FILE: src/components/scanner/barcode-scanner.tsx
//
// Production-ready barcode scanner:
//   1. Native BarcodeDetector API  — instant, hardware-accelerated (Chrome/Android/Edge)
//   2. html5-qrcode                — fast WASM, works on Safari/Firefox
//   3. @zxing/library fallback     — universal last resort
//
// All three auto-start — no button click needed.

import { useEffect, useRef, useState, useCallback } from 'react'
import { Loader2, AlertCircle, Camera } from 'lucide-react'

interface BarcodeScannerProps {
  onScan: (barcode: string) => void
  onError?: (error: string) => void
  active?: boolean
}

type ScannerStatus = 'requesting' | 'scanning' | 'error'

export function BarcodeScanner({ onScan, onError, active = true }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const calledRef = useRef(false)
  const html5QrRef = useRef<any>(null)
  const zxingRef = useRef<any>(null)
  const zxingControlsRef = useRef<any>(null)
  const mountedRef = useRef(true)

  const [status, setStatus] = useState<ScannerStatus>('requesting')
  const [errorMsg, setErrorMsg] = useState('')

  const handleDetected = useCallback((barcode: string) => {
    if (calledRef.current || !mountedRef.current) return
    calledRef.current = true
    onScan(barcode)
  }, [onScan])

  const stopAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current)

    // Stop native stream
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null

    // Stop html5-qrcode
    try { html5QrRef.current?.stop() } catch {}
    html5QrRef.current = null

    // Stop zxing
    try { zxingControlsRef.current?.stop() } catch {}
    zxingControlsRef.current = null
    zxingRef.current?.reset()

    if (videoRef.current) {
      videoRef.current.srcObject = null
      videoRef.current.load()
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    calledRef.current = false
    if (active) startScanner()
    else stopAll()

    return () => {
      mountedRef.current = false
      stopAll()
    }
  }, [active])

  async function startScanner() {
    if (!mountedRef.current) return
    setStatus('requesting')
    setErrorMsg('')

    try {
      // ── Get camera stream (prefer back camera) ────────────────────
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      })

      if (!mountedRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }

      setStatus('scanning')

      // ── Tier 1: Native BarcodeDetector (Chrome, Edge, Android) ───
      // Hardware-accelerated, sub-100ms detection
      if ('BarcodeDetector' in window) {
        console.log('[Scanner] Using native BarcodeDetector')
        let detector: any
        try {
          detector = new (window as any).BarcodeDetector({
            formats: [
              'ean_13', 'ean_8', 'upc_a', 'upc_e',
              'code_128', 'code_39', 'code_93',
              'itf', 'qr_code', 'data_matrix',
            ],
          })
        } catch {
          // Some browsers support BarcodeDetector but not all formats
          detector = new (window as any).BarcodeDetector()
        }

        const detect = async () => {
          if (!videoRef.current || calledRef.current || !mountedRef.current) return
          if (videoRef.current.readyState < 2) {
            rafRef.current = requestAnimationFrame(detect)
            return
          }
          try {
            const barcodes = await detector.detect(videoRef.current)
            if (barcodes.length > 0) {
              handleDetected(barcodes[0].rawValue)
              return
            }
          } catch {}
          if (!calledRef.current && mountedRef.current) {
            rafRef.current = requestAnimationFrame(detect)
          }
        }
        rafRef.current = requestAnimationFrame(detect)
        return
      }

      // ── Tier 2: html5-qrcode (Safari, Firefox — fast WASM) ───────
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        const containerId = 'qr-scanner-container'
        let container = document.getElementById(containerId)
        if (!container) {
          container = document.createElement('div')
          container.id = containerId
          container.style.display = 'none'
          document.body.appendChild(container)
        }

        const html5Qr = new Html5Qrcode(containerId, { verbose: false })
        html5QrRef.current = html5Qr

        // Stop our stream — html5-qrcode manages its own
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null

        // Get device list
        const devices = await Html5Qrcode.getCameras()
        const backCamera = devices.find(d => /back|rear|environment/i.test(d.label)) || devices[devices.length - 1]

        if (!backCamera) throw new Error('No camera')

        await html5Qr.start(
          backCamera.id,
          { fps: 15, qrbox: { width: 280, height: 180 } },
          (decodedText) => { handleDetected(decodedText) },
          () => {} // Ignore per-frame errors
        )

        // Pipe html5-qrcode video to our visible video element
        const qrVideo = document.querySelector('#qr-scanner-container video') as HTMLVideoElement | null
        if (qrVideo && videoRef.current) {
          qrVideo.style.display = 'none'
          // Mirror the stream to our styled video element
          const captureStream = (qrVideo as any).captureStream?.()
          if (captureStream && videoRef.current) {
            videoRef.current.srcObject = captureStream
            await videoRef.current.play().catch(() => {})
          }
        }

        console.log('[Scanner] Using html5-qrcode')
        return
      } catch (html5Err) {
        console.log('[Scanner] html5-qrcode failed, falling back to zxing:', html5Err)
      }

      // ── Tier 3: @zxing/library (universal fallback) ───────────────
      console.log('[Scanner] Using @zxing/library fallback')
      const { BrowserMultiFormatReader, DecodeHintType, BarcodeFormat } = await import('@zxing/library')

      const hints = new Map()
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.QR_CODE,
      ])
      hints.set(DecodeHintType.TRY_HARDER, true)

      const reader = new BrowserMultiFormatReader(hints, 100)
      zxingRef.current = reader

      // Stop our stream — zxing manages its own
      stream.getTracks().forEach(t => t.stop())
      streamRef.current = null

      const allDevices = await navigator.mediaDevices.enumerateDevices()
      const videoDevices = allDevices.filter(d => d.kind === 'videoinput')
      const back = videoDevices.find(d => /back|rear|environment/i.test(d.label))
      const deviceId = back?.deviceId || videoDevices[0]?.deviceId

      if (!videoRef.current) return

      zxingControlsRef.current = await reader.decodeFromVideoDevice(
        deviceId, videoRef.current,
        (result) => {
          if (result) handleDetected(result.getText())
        }
      )

    } catch (err: any) {
      if (!mountedRef.current) return
      console.error('[Scanner] Fatal error:', err)
      const msg =
        err.name === 'NotAllowedError' ? 'Camera permission denied. Please allow camera access in your browser settings.' :
        err.name === 'NotFoundError' ? 'No camera found on this device.' :
        err.name === 'NotReadableError' ? 'Camera is in use by another app. Please close it and try again.' :
        err.name === 'OverconstrainedError' ? 'Camera does not support required settings.' :
        `Camera error: ${err.message || 'Unknown error'}`
      setErrorMsg(msg)
      setStatus('error')
      onError?.(msg)
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', background: '#080808', borderRadius: 14, overflow: 'hidden' }}>

      {/* Video feed — always in DOM for zxing compatibility */}
      <video
        ref={videoRef}
        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: status === 'scanning' ? 1 : 0 }}
        playsInline muted autoPlay
      />

      {/* Requesting permission */}
      {status === 'requesting' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: '#080808' }}>
          <Loader2 size={28} color="#22c55e" style={{ animation: 'scan-spin .8s linear infinite' }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.5)', fontFamily: 'DM Sans, sans-serif' }}>Starting camera…</span>
        </div>
      )}

      {/* Error state */}
      {status === 'error' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: '#080808', padding: '0 24px' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(239,68,68,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertCircle size={24} color="#ef4444" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.7)', textAlign: 'center', lineHeight: 1.5, fontFamily: 'DM Sans, sans-serif' }}>{errorMsg}</span>
          <button
            onClick={() => { calledRef.current = false; startScanner() }}
            style={{ padding: '9px 20px', borderRadius: 100, background: 'white', color: '#0D0D0D', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', display: 'flex', alignItems: 'center', gap: 7 }}
          >
            <Camera size={13} /> Try again
          </button>
        </div>
      )}

      {/* Scanning UI overlay */}
      {status === 'scanning' && (
        <>
          {/* Animated scan line */}
          <div style={{
            position: 'absolute', left: 0, right: 0, height: 2, zIndex: 4,
            background: 'linear-gradient(90deg,transparent,rgba(34,197,94,.8),#22c55e,rgba(34,197,94,.8),transparent)',
            boxShadow: '0 0 14px rgba(34,197,94,.9)',
            animation: 'scannerBeam 1.8s ease-in-out infinite alternate',
          }} />

          {/* Corner brackets */}
          {(['tl', 'tr', 'bl', 'br'] as const).map(pos => (
            <div key={pos} style={{
              position: 'absolute',
              top: pos.startsWith('t') ? 18 : 'auto',
              bottom: pos.startsWith('b') ? 18 : 'auto',
              left: pos.endsWith('l') ? 18 : 'auto',
              right: pos.endsWith('r') ? 18 : 'auto',
              width: 24, height: 24, zIndex: 5,
              borderTop: pos.startsWith('t') ? '2.5px solid rgba(255,255,255,.75)' : 'none',
              borderBottom: pos.startsWith('b') ? '2.5px solid rgba(255,255,255,.75)' : 'none',
              borderLeft: pos.endsWith('l') ? '2.5px solid rgba(255,255,255,.75)' : 'none',
              borderRight: pos.endsWith('r') ? '2.5px solid rgba(255,255,255,.75)' : 'none',
            }} />
          ))}

          {/* Status bar */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 6,
            padding: '12px 16px',
            background: 'linear-gradient(to top, rgba(0,0,0,.75) 0%, transparent 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'livePulse 2s infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.5)', letterSpacing: '.1em', textTransform: 'uppercase', fontFamily: 'DM Sans, sans-serif' }}>Live · Auto-detect</span>
            </div>
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,.3)', fontWeight: 500, fontFamily: 'DM Sans, sans-serif' }}>Hold steady</span>
          </div>
        </>
      )}

      <style>{`
        @keyframes scannerBeam { 0% { top: 8%; } 100% { top: 90%; } }
        @keyframes scan-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes livePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
      `}</style>
    </div>
  )
}