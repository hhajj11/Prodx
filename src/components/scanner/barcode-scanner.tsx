'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff } from 'lucide-react'

interface BarcodeScannerProps {
  onScan: (barcode: string) => void
  onError?: (error: string) => void
}

export function BarcodeScanner({ onScan, onError }: BarcodeScannerProps) {

  const videoRef = useRef<HTMLVideoElement>(null)
  const readerRef = useRef<any>(null)
  const controlsRef = useRef<any>(null)

  const [isScanning, setIsScanning] = useState(false)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDevice, setSelectedDevice] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {

    const init = async () => {
      try {

        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true })
        tempStream.getTracks().forEach(t => t.stop())
        setHasPermission(true)

        await new Promise(r => setTimeout(r, 200))

        const allDevices = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = allDevices.filter(d => d.kind === 'videoinput')
        setDevices(videoDevices)

        if (videoDevices.length > 0) {
          const backCamera = videoDevices.find(d =>
            d.label.toLowerCase().includes('back') ||
            d.label.toLowerCase().includes('rear') ||
            d.label.toLowerCase().includes('environment')
          )
          setSelectedDevice(backCamera?.deviceId || videoDevices[0].deviceId)
        }

        const { BrowserMultiFormatReader } = await import('@zxing/library')
        readerRef.current = new BrowserMultiFormatReader()
        setReady(true)

      } catch (err: any) {
        console.error('[Scanner] init error:', err)
        setHasPermission(false)
        const msg = 'Camera permission denied. Please allow camera access.'
        setError(msg)
        onError?.(msg)
      }
    }

    init()

    return () => stopScanning()

  }, [])

  const startScanning = async () => {

    if (!videoRef.current || !readerRef.current) return

    try {

      setError('')
      readerRef.current.reset()

      // decodeFromVideoDevice manages the stream itself — do NOT set srcObject manually
      // It takes: deviceId | undefined, videoElement, callback
      controlsRef.current = await readerRef.current.decodeFromVideoDevice(
        selectedDevice || undefined,
        videoRef.current,
        (result: any, err: any) => {
          if (result) {
            const barcode = result.getText()
            console.log('[Scanner] Detected:', barcode)
            onScan(barcode)
            stopScanning()
          }
          // err fires every frame when no barcode — intentionally ignored
        }
      )

      setIsScanning(true)

    } catch (err: any) {
      console.error('[Scanner] start error:', err)

      let msg = 'Failed to start camera'
      if (err.name === 'NotAllowedError') msg = 'Camera permission denied'
      if (err.name === 'NotFoundError') msg = 'No camera found'
      if (err.name === 'NotReadableError') msg = 'Camera is already in use by another app'

      setError(msg)
      onError?.(msg)
    }
  }

  const stopScanning = () => {

    try { controlsRef.current?.stop() } catch {}
    controlsRef.current = null

    readerRef.current?.reset()

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setIsScanning(false)
  }

  const handleDeviceChange = (deviceId: string) => {
    setSelectedDevice(deviceId)
    if (isScanning) {
      stopScanning()
      setTimeout(startScanning, 300)
    }
  }

  return (

    <div className="w-full max-w-2xl mx-auto">

      <div className="mb-4 space-y-3">

        {devices.length > 1 && (
          <div>
            <label className="block text-sm font-medium mb-2">Select Camera</label>
            <select
              value={selectedDevice}
              onChange={(e) => handleDeviceChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
              disabled={isScanning}
            >
              {devices.map(d => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${d.deviceId.slice(0, 5)}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Button uses hardcoded colors to avoid bg-primary being invisible */}
        <button
          onClick={isScanning ? stopScanning : startScanning}
          disabled={!ready && !isScanning}
          style={{
            backgroundColor: isScanning ? '#ef4444' : ready ? '#111827' : '#d1d5db',
            color: '#ffffff',
            cursor: (!ready && !isScanning) ? 'not-allowed' : 'pointer',
          }}
          className="w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
        >
          {isScanning ? (
            <>
              <CameraOff className="w-5 h-5" />
              Stop Scanning
            </>
          ) : (
            <>
              <Camera className="w-5 h-5" />
              {ready ? 'Start Camera' : 'Initializing...'}
            </>
          )}
        </button>

      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-200 rounded">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="relative aspect-video bg-black rounded-lg overflow-hidden">

        {!isScanning && (
          <div className="absolute inset-0 flex items-center justify-center z-10"
            style={{ color: '#9ca3af' }}>
            {hasPermission === false
              ? 'Camera access denied'
              : ready
                ? 'Click "Start Camera" to begin scanning'
                : 'Initializing camera...'}
          </div>
        )}

        {/*
          Video is always in DOM and never display:none/hidden.
          Edge Windows fails to fire onloadedmetadata when video is hidden.
          opacity:0 hides it visually while keeping it active in the layout.
        */}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          style={{ opacity: isScanning ? 1 : 0 }}
          playsInline
          muted
        />

        {isScanning && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {/* Scanning target box */}
            <div style={{
              width: '66%',
              height: '50%',
              border: '2px solid rgba(255,255,255,0.7)',
              borderRadius: '8px',
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.3)',
            }} />
          </div>
        )}

      </div>

    </div>

  )
}