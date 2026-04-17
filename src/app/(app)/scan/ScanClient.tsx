"use client"
// FILE: src/app/scan/ScanClient.tsx
//
// Drop-in replacement for whatever ScanClient you had before.
// Key fix: onScanSuccess now calls navigateToProduct(barcode) instead of
// router.push(buildProductPath(barcode)) — the hook resolves the barcode
// to a real Supabase UUID before navigating so the detail page never 404s.

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Scan, Zap, AlertTriangle, RefreshCw, CheckCircle } from 'lucide-react'
import { useScanNavigate } from '@/lib/hooks/useScanNavigate'

// ── Dynamically import the barcode scanner lib to avoid SSR issues ──────────
// We use zxing-js/browser but any scanner library works — just call
// navigateToProduct(decodedBarcode) in the success callback.
let BrowserMultiFormatReader: any = null
if (typeof window !== 'undefined') {
  import('@zxing/browser').then(m => { BrowserMultiFormatReader = m.BrowserMultiFormatReader }).catch(() => {})
}

type ScanState = 'idle' | 'scanning' | 'found' | 'error'

export default function ScanClient() {
  const router = useRouter()
  const videoRef  = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<any>(null)

  const [scanState,    setScanState]    = useState<ScanState>('idle')
  const [lastBarcode,  setLastBarcode]  = useState<string | null>(null)
  const [cameraError,  setCameraError]  = useState<string | null>(null)
  const [torchOn,      setTorchOn]      = useState(false)

  const { navigateToProduct, loading: resolving, error: resolveError } = useScanNavigate()

  // ── Handle a successful decode ─────────────────────────────────────────
  const onScanSuccess = useCallback(async (barcode: string) => {
    if (resolving) return // already in flight
    setScanState('found')
    setLastBarcode(barcode)

    // Stop the camera
    readerRef.current?.reset?.()

    console.log(`[ScanClient] barcode decoded: ${barcode}`)

    // Resolve barcode → UUID and navigate — this is the core fix
    await navigateToProduct(barcode)
  }, [resolving, navigateToProduct])

  // ── Start camera ───────────────────────────────────────────────────────
  const startScanner = useCallback(async () => {
    setScanState('scanning')
    setCameraError(null)

    if (!BrowserMultiFormatReader) {
      // Lib not loaded yet — retry in 500ms
      setTimeout(() => startScanner(), 500)
      return
    }

    try {
      const codeReader = new BrowserMultiFormatReader()
      readerRef.current = codeReader

      // Use back camera on mobile
      const devices = await BrowserMultiFormatReader.listVideoInputDevices()
      const deviceId = devices.find((d: any) =>
        d.label.toLowerCase().includes('back') ||
        d.label.toLowerCase().includes('rear') ||
        d.label.toLowerCase().includes('environment')
      )?.deviceId ?? devices[devices.length - 1]?.deviceId ?? undefined

      await codeReader.decodeFromVideoDevice(
        deviceId,
        videoRef.current!,
        (result: any, err: any) => {
          if (result) onScanSuccess(result.getText())
        }
      )
    } catch (err: any) {
      console.error('[ScanClient] camera error:', err)
      const msg = err?.message?.includes('Permission')
        ? 'Camera permission denied. Please allow camera access and try again.'
        : 'Could not access camera. Make sure no other app is using it.'
      setCameraError(msg)
      setScanState('error')
    }
  }, [onScanSuccess])

  useEffect(() => {
    startScanner()
    return () => { readerRef.current?.reset?.() }
  }, []) // eslint-disable-line

  const retry = () => {
    setLastBarcode(null)
    setScanState('idle')
    setCameraError(null)
    startScanner()
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0D0D0D', color: 'white',
      fontFamily: "'DM Sans', system-ui, sans-serif",
      display: 'flex', flexDirection: 'column',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes scanLine {
          0%   { top: 10%; opacity: 1; }
          48%  { opacity: 1; }
          50%  { top: 85%; opacity: 0; }
          52%  { opacity: 0; top: 10%; }
          54%  { opacity: 1; }
          100% { top: 85%; opacity: 1; }
        }

        .scan-frame {
          position: relative; width: min(320px, 80vw); aspect-ratio: 1;
          margin: 0 auto;
        }
        .scan-frame video {
          width: 100%; height: 100%; object-fit: cover; border-radius: 20px;
        }
        .scan-corner {
          position: absolute; width: 28px; height: 28px;
          border-color: #C17B2F; border-style: solid;
        }
        .scan-corner.tl { top: -2px; left: -2px; border-width: 3px 0 0 3px; border-radius: 6px 0 0 0; }
        .scan-corner.tr { top: -2px; right: -2px; border-width: 3px 3px 0 0; border-radius: 0 6px 0 0; }
        .scan-corner.bl { bottom: -2px; left: -2px; border-width: 0 0 3px 3px; border-radius: 0 0 0 6px; }
        .scan-corner.br { bottom: -2px; right: -2px; border-width: 0 3px 3px 0; border-radius: 0 0 6px 0; }
        .scan-line {
          position: absolute; left: 8%; right: 8%; height: 2px;
          background: linear-gradient(90deg, transparent, #C17B2F, transparent);
          animation: scanLine 2s ease-in-out infinite;
          box-shadow: 0 0 8px rgba(193,123,47,.6);
        }
      `}</style>

      {/* ── Top bar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,.06)',
      }}>
        <Link href="/search" style={{ display:'flex', alignItems:'center', gap:8, color:'rgba(255,255,255,.6)', textDecoration:'none', fontSize:14, fontWeight:600 }}>
          <ArrowLeft size={16} /> Back to Search
        </Link>
        <div style={{ display:'flex', alignItems:'center', gap:7, fontSize:13, fontWeight:700, color:'#C17B2F' }}>
          <Scan size={15} /> Scanner
        </div>
      </div>

      {/* ── Main content ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'40px 24px', gap:32 }}>

        {/* Title */}
        <div style={{ textAlign:'center' }}>
          <h1 style={{ fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:8 }}>
            Scan a <span style={{ color:'#C17B2F' }}>Barcode</span>
          </h1>
          <p style={{ fontSize:14, color:'rgba(255,255,255,.4)', maxWidth:280, lineHeight:1.6 }}>
            Point your camera at any EAN-13, UPC-A, QR or DataMatrix code
          </p>
        </div>

        {/* Camera / state area */}
        {scanState === 'scanning' && (
          <div className="scan-frame">
            <video ref={videoRef} autoPlay muted playsInline style={{ borderRadius:20, background:'#111' }} />
            <div className="scan-corner tl" /><div className="scan-corner tr" />
            <div className="scan-corner bl" /><div className="scan-corner br" />
            <div className="scan-line" />
          </div>
        )}

        {(scanState === 'found' || resolving) && (
          <div style={{ textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', gap:16 }}>
            <div style={{
              width:80, height:80, borderRadius:'50%',
              background:'rgba(193,123,47,.15)', border:'2px solid #C17B2F',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              {resolving
                ? <div style={{ width:32, height:32, borderRadius:'50%', border:'3px solid rgba(255,255,255,.1)', borderTopColor:'#C17B2F', animation:'spin .8s linear infinite' }} />
                : <CheckCircle size={36} color="#C17B2F" />
              }
            </div>
            <div>
              <p style={{ fontSize:15, fontWeight:700, marginBottom:4 }}>
                {resolving ? 'Looking up product…' : 'Barcode found!'}
              </p>
              {lastBarcode && (
                <p style={{ fontSize:12, color:'rgba(255,255,255,.4)', fontFamily:'monospace' }}>{lastBarcode}</p>
              )}
            </div>
          </div>
        )}

        {scanState === 'error' && (
          <div style={{
            textAlign:'center', padding:'28px 24px', borderRadius:20,
            background:'rgba(196,59,59,.08)', border:'1px solid rgba(196,59,59,.2)',
            maxWidth:320, display:'flex', flexDirection:'column', alignItems:'center', gap:14,
          }}>
            <AlertTriangle size={32} color="#C43B3B" />
            <p style={{ fontSize:14, fontWeight:600, color:'#C43B3B' }}>{cameraError ?? 'Camera unavailable'}</p>
            <button onClick={retry} style={{
              display:'flex', alignItems:'center', gap:8, padding:'10px 22px',
              borderRadius:100, background:'#C17B2F', border:'none', color:'white',
              fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'inherit',
            }}>
              <RefreshCw size={13} /> Try Again
            </button>
          </div>
        )}

        {resolveError && (
          <div style={{
            padding:'12px 20px', borderRadius:14,
            background:'rgba(196,59,59,.08)', border:'1px solid rgba(196,59,59,.2)',
            fontSize:13, color:'#C43B3B', fontWeight:600, textAlign:'center', maxWidth:320,
          }}>
            {resolveError}
            <button onClick={retry} style={{
              display:'block', margin:'10px auto 0', padding:'8px 18px',
              borderRadius:100, background:'transparent', border:'1px solid #C43B3B',
              color:'#C43B3B', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit',
            }}>
              Scan again
            </button>
          </div>
        )}

        {/* Tips */}
        {scanState === 'scanning' && (
          <div style={{ display:'flex', flexDirection:'column', gap:8, maxWidth:300, width:'100%' }}>
            {[
              'Hold steady — keep the barcode centred',
              'Make sure there\'s enough light',
              'Try moving closer or further away',
            ].map(tip => (
              <div key={tip} style={{ display:'flex', alignItems:'center', gap:10, fontSize:12, color:'rgba(255,255,255,.35)' }}>
                <div style={{ width:4, height:4, borderRadius:'50%', background:'#C17B2F', flexShrink:0 }} />
                {tip}
              </div>
            ))}
          </div>
        )}

        {/* Manual barcode entry fallback */}
        {(scanState === 'scanning' || scanState === 'error') && (
          <ManualBarcodeEntry onSubmit={navigateToProduct} resolving={resolving} />
        )}
      </div>
    </div>
  )
}

function ManualBarcodeEntry({ onSubmit, resolving }: { onSubmit: (b: string) => Promise<void>, resolving: boolean }) {
  const [value, setValue] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (value.trim() && !resolving) onSubmit(value.trim())
  }

  return (
    <form onSubmit={handleSubmit} style={{ width:'100%', maxWidth:320 }}>
      <p style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,.3)', letterSpacing:'.08em', textTransform:'uppercase', marginBottom:8 }}>
        Or enter barcode manually
      </p>
      <div style={{ display:'flex', gap:8 }}>
        <input
          type="text" value={value} onChange={e => setValue(e.target.value)}
          placeholder="e.g. 3017620422003"
          inputMode="numeric"
          style={{
            flex:1, padding:'12px 16px', borderRadius:12,
            background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.1)',
            color:'white', fontSize:14, fontFamily:'monospace', outline:'none',
          }}
        />
        <button type="submit" disabled={!value.trim() || resolving} style={{
          padding:'12px 18px', borderRadius:12, background:'#C17B2F',
          border:'none', color:'white', fontSize:13, fontWeight:700,
          cursor: value.trim() && !resolving ? 'pointer' : 'not-allowed',
          opacity: value.trim() && !resolving ? 1 : 0.5, fontFamily:'inherit',
          display:'flex', alignItems:'center', gap:6,
        }}>
          {resolving ? <div style={{ width:14, height:14, borderRadius:'50%', border:'2px solid rgba(255,255,255,.3)', borderTopColor:'white', animation:'spin .7s linear infinite' }} /> : <Zap size={14} />}
          Go
        </button>
      </div>
    </form>
  )
}