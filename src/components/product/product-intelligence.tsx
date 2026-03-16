// FILE: src/components/product/product-intelligence.tsx
// FIXED VERSION - resolves "undefined/api/products" URL error
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Package, MapPin, Factory, Loader2, AlertTriangle, Sparkles } from 'lucide-react'
import { TrustScoreDisplay } from './trust-score-display'
import { CounterfeitRiskBadge } from './counterfeit-risk-badge'
import { SafetySection } from './safety-section'
import { AnalysisSection } from './analysis-section'
import { AlternativesSection } from './alternatives-section'
import { AddToFavouritesButton } from './add-to-favourites'
import { useAuth } from '@/components/providers/auth-provider'
import { createClient } from '@/lib/supabase/client'

interface ProductIntelligenceProps {
  productId: string
}

export function ProductIntelligence({ productId }: ProductIntelligenceProps) {
  const [intelligence, setIntelligence] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isFavourited, setIsFavourited] = useState(false)
  const { user } = useAuth()
  const [mounted, setMounted] = useState(false)

  // Ensure we're client-side
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    // Only run on client-side
    if (!mounted || !productId) return

    const fetchData = async () => {
      try {
        setLoading(true)
        setError('')
        
        console.log('Fetching product intelligence for:', productId)
        
        // FIX: Use absolute URL or ensure proper relative URL
        // The fetch should use a relative URL starting with /
        const response = await fetch(`/api/products/${productId}/intelligence`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })
        
        console.log('Response status:', response.status)
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Product not found')
          }
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
          throw new Error(errorData.error || `HTTP ${response.status}`)
        }

        const data = await response.json()
        console.log('Intelligence data received')
        setIntelligence(data)

        // Check if favourited
        if (user) {
          const supabase = createClient()
          const { data: fav } = await supabase
            .from('favourites')
            .select('id')
            .eq('user_id', user.id)
            .eq('product_id', productId)
            .single()
          
          setIsFavourited(!!fav)
        }
      } catch (err: any) {
        console.error('Error loading product:', err)
        setError(err.message || 'Failed to load product')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [productId, user, mounted])

  // Show nothing during SSR
  if (!mounted) {
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative inline-block mb-6">
            <Loader2 className="w-16 h-16 animate-spin text-blue-600 dark:text-blue-400" />
            <div className="absolute inset-0 bg-blue-600 dark:bg-blue-400 blur-2xl opacity-30"></div>
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            Analyzing Product
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Calculating trust scores and safety data...
          </p>
        </div>
      </div>
    )
  }

  if (error || !intelligence) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900">
        {/* Header */}
        <header className="border-b border-white/20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
                ProdX
              </span>
            </Link>
          </div>
        </header>

        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center max-w-md px-4">
            <div className="inline-flex p-6 bg-red-100 dark:bg-red-900/20 rounded-full mb-6">
              <Package className="w-16 h-16 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-3xl font-bold mb-3 text-gray-900 dark:text-white">
              Product Not Found
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              {error || "We couldn't load this product."}
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/search"
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg hover:scale-105 transition-all"
              >
                Search Products
              </Link>
              <Link
                href="/scan"
                className="px-6 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-xl font-medium hover:shadow-lg hover:scale-105 transition-all text-gray-900 dark:text-white"
              >
                Scan Barcode
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const { product, country_data, trust_score, counterfeit, safety, analysis, alternatives } = intelligence

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900">
      {/* Header */}
      <header className="border-b border-white/20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              ProdX
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/scan" className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Scan
            </Link>
            <Link href="/search" className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Search
            </Link>
            {user && (
              <Link href="/dashboard" className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Dashboard
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/search"
          className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to search
        </Link>

        {/* Product Header */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-white/20 dark:border-gray-700 rounded-2xl p-8 mb-6 animate-fade-in shadow-xl">
          <div className="flex gap-6 flex-col md:flex-row">
            {/* Product Image */}
            <div className="flex-shrink-0">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-48 h-48 object-contain rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4"
                />
              ) : (
                <div className="w-48 h-48 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-xl border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  <Package className="w-16 h-16 text-gray-400 dark:text-gray-500" />
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-4xl font-black mb-2 text-gray-900 dark:text-white">
                    {product.name}
                  </h1>
                  {product.brand && (
                    <p className="text-xl text-gray-600 dark:text-gray-400 mb-2 font-medium">
                      by {product.brand}
                    </p>
                  )}
                  {product.category && (
                    <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-medium">
                      {product.category}
                    </span>
                  )}
                </div>
                {user && (
                  <AddToFavouritesButton
                    productId={productId}
                    initialFavourited={isFavourited}
                  />
                )}
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-mono bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg text-gray-900 dark:text-gray-100 font-medium">
                    {product.barcode}
                  </span>
                </div>

                {product.origin_country && (
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="font-medium">Origin:</span> {product.origin_country}
                    {country_data && ` (${country_data.country_name})`}
                  </div>
                )}

                {product.manufacturing_country && (
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Factory className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    <span className="font-medium">Manufactured in:</span> {product.manufacturing_country}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Trust Score & Counterfeit Risk */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <TrustScoreDisplay scoreData={trust_score} />
          <CounterfeitRiskBadge assessment={counterfeit} />
        </div>

        {/* Analysis: Positives vs Negatives */}
        <AnalysisSection analysis={analysis} />

        {/* Safety & Suitability */}
        <SafetySection safety={safety} />

        {/* Alternatives */}
        {alternatives && alternatives.length > 0 && (
          <AlternativesSection alternatives={alternatives} />
        )}

        {/* Disclaimer */}
        <div className="mt-8 p-6 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800 rounded-2xl">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-yellow-900 dark:text-yellow-200">
            <AlertTriangle className="w-6 h-6" />
            Important Disclaimer
          </h3>
          <div className="text-sm text-yellow-800 dark:text-yellow-300 space-y-2">
            <p>
              <strong>Informational purposes only:</strong> This intelligence is generated based on available data and statistical models.
            </p>
            <p>
              <strong>Not medical or legal advice:</strong> Consult professionals for medical or legal decisions.
            </p>
            <p>
              <strong>Verify independently:</strong> Always verify product authenticity through official channels.
            </p>
            <p>
              <strong>Data accuracy:</strong> Data may be incomplete or outdated. Check product labels and official sources.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
