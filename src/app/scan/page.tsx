// FILE: src/app/scan/page.tsx
'use client'

import { useState, useEffect } from 'react' 
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BarcodeScanner } from '@/components/scanner/barcode-scanner'
import { ManualInput } from '@/components/scanner/manual-input'
import { Camera, Keyboard, Loader2, Package } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/auth-provider'

type ScanMode = 'camera' | 'manual'

export default function ScanPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [mode, setMode] = useState<ScanMode>('camera')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const handleBarcodeScan = async (barcode: string) => {
    setProcessing(true)
    setError('')

    try {
      // Save to scan history if user is logged in
     const supabase = createClient()

     if (user) {
     await supabase.from('scan_history').insert({
     user_id: user.id,
     barcode,
     scan_method: mode,
  })
}

// Look up product in database
      const { data: product, error: dbError } = await supabase
        .from('products')
        .select('*')
        .eq('barcode', barcode)
        .single()

      if (product) {
        // Product found - redirect to product page
        router.push(`/products/${product.id}`)
        return
      }

      const response = await fetch(`/api/products/lookup?barcode=${barcode}`)

      if (!response.ok) {
       throw new Error("External lookup failed")
      }

      const data = await response.json()

      if (data.product) {
        // External product found
        router.push(`/products/${data.product.id}`)
      } else {
        // Product not found anywhere
        setError(`Product with barcode ${barcode} not found in our database.`)
        setProcessing(false)
      }
    } catch (err) {
      console.error('Scan error:', err)
      setError('Failed to process barcode. Please try again.')
      setProcessing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            ProdX
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/search" className="text-sm font-medium hover:text-primary transition-colors">
              Search
            </Link>
            <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Scan Product</h1>
          <p className="text-muted-foreground mb-8">
            Use your camera to scan a barcode or enter it manually
          </p>

          {/* Mode Toggle */}
          <div className="inline-flex rounded-lg border border-border p-1 bg-muted">
            <button
              onClick={() => setMode('camera')}
              className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center gap-2 ${
                mode === 'camera'
                  ? 'bg-background shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Camera className="w-4 h-4" />
              Camera
            </button>
            <button
              onClick={() => setMode('manual')}
              className={`px-4 py-2 rounded-md font-medium transition-colors flex items-center gap-2 ${
                mode === 'manual'
                  ? 'bg-background shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              Manual
            </button>
          </div>
        </div>

        {/* Processing Overlay */}
        {processing && (
          <div className="mb-6 p-4 bg-primary/10 border border-primary/20 rounded-lg">
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <p className="text-sm font-medium">Looking up product...</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-destructive mt-0.5" />
              <div>
                <p className="text-sm font-medium text-destructive mb-2">{error}</p>
                <Link
                  href="/search"
                  className="text-sm text-primary hover:underline"
                >
                  Try searching by name instead →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Scanner or Manual Input */}
        <div className="max-w-4xl mx-auto">
          {mode === 'camera' ? (
            <BarcodeScanner
              onScan={handleBarcodeScan}
              onError={setError}
            />
          ) : (
            <ManualInput onSubmit={handleBarcodeScan} />
          )}
        </div>

        {/* Recent Scans */}
        {user && (
          <div className="mt-12 max-w-4xl mx-auto">
            <RecentScans userId={user.id} />
          </div>
        )}
      </main>
    </div>
  )
}

function RecentScans({ userId }: { userId: string }) {
  const [scans, setScans] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { // Changed from useState to useEffect
    const fetchScans = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('scan_history')
        .select('*, products(*)')
        .eq('user_id', userId)
        .order('scanned_at', { ascending: false })
        .limit(5)

      setScans(data || [])
      setLoading(false)
    }

    fetchScans()
  }, [userId]) // Add userId as dependency

  if (loading) return null
  if (scans.length === 0) return null

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Recent Scans</h2>
      <div className="space-y-3">
        {scans.map((scan) => (
          <Link
            key={scan.id}
            href={scan.product_id ? `/products/${scan.product_id}` : '#'}
            className="block p-4 border border-border rounded-lg bg-card hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {scan.products?.name || 'Unknown Product'}
                </p>
                <p className="text-sm text-muted-foreground font-mono">
                  {scan.barcode}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                {new Date(scan.scanned_at).toLocaleDateString()}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
