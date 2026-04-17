// FILE: src/lib/hooks/useScanNavigate.ts
//
// Encapsulates the "scan barcode → navigate to product detail page" flow.
//
// Problem being solved:
//   After a barcode scan the app only has a barcode string.
//   The detail page at /products/[id] expects a Supabase UUID.
//   If we navigate with the barcode as the [id], the intelligence API returns 404
//   because it can't find a row by UUID.
//
// Solution:
//   1. POST /api/products/upsert-by-barcode  →  get back a real UUID
//   2. Navigate to /products/[uuid]
//
// Usage (in your scan page):
//   const { navigateToProduct, loading, error } = useScanNavigate()
//   ...
//   onScanSuccess={(barcode) => navigateToProduct(barcode)}

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { buildProductPath } from '@/lib/auth/routes'

interface UseScanNavigateReturn {
  navigateToProduct: (barcode: string) => Promise<void>
  loading: boolean
  error: string | null
}

export function useScanNavigate(): UseScanNavigateReturn {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  const navigateToProduct = useCallback(async (barcode: string) => {
    if (!barcode?.trim()) {
      setError('No barcode provided')
      return
    }

    setLoading(true)
    setError(null)

    console.log(`[useScanNavigate] resolving barcode=${barcode}`)

    try {
      const res = await fetch('/api/products/upsert-by-barcode', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ barcode: barcode.trim() }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        const msg  = body?.error ?? `Server error ${res.status}`
        console.error(`[useScanNavigate] upsert failed: ${msg}`)
        setError(msg)
        setLoading(false)
        return
      }

      const { id, source } = await res.json()

      if (!id) {
        console.error('[useScanNavigate] no id returned from upsert')
        setError('Could not resolve product — please try again')
        setLoading(false)
        return
      }

      console.log(`[useScanNavigate] resolved barcode=${barcode} → id=${id} source=${source}`)
      router.push(buildProductPath(id))
      // Keep loading=true while navigation is in flight so the button stays disabled
    } catch (err) {
      console.error('[useScanNavigate] unexpected error:', err)
      setError('Network error — please check your connection and try again')
      setLoading(false)
    }
  }, [router])

  return { navigateToProduct, loading, error }
}