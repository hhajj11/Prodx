"use client"

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Search, Loader2, Package, TrendingUp } from 'lucide-react'
import { useDebounce } from '@/lib/hooks/useDebounce'

interface SearchResult {
  id: string
  barcode: string
  name: string
  brand: string | null
  category: string | null
  image_url: string | null
  confidence_score: number
  external?: boolean
}

export default function SearchClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const debouncedQuery = useDebounce(query, 300)

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=20`
      )

      if (!response.ok) {
        throw new Error('Search failed')
      }

      const data = await response.json()
      setResults(data.results || [])
    } catch (err) {
      setError('Failed to search. Please try again.')
      console.error('Search error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debouncedQuery) {
      performSearch(debouncedQuery)
      router.push(`/search?q=${encodeURIComponent(debouncedQuery)}`, {
        scroll: false,
      })
    }
  }, [debouncedQuery, performSearch, router])

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery)
    }
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    performSearch(query)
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
            <Link href="/scan" className="text-sm font-medium hover:text-primary transition-colors">
              Scan
            </Link>
            <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Search Header */}
        <div className="max-w-3xl mx-auto mb-12">
          <h1 className="text-4xl font-bold mb-4 text-center">Search Products</h1>
          <p className="text-muted-foreground text-center mb-8">
            Search by product name, brand, or barcode
          </p>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="relative">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try 'Coca Cola', 'Sidi Ali', or a barcode..."
                className="w-full pl-12 pr-4 py-4 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring text-lg"
                autoFocus
              />
              {loading && (
                <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 animate-spin text-primary" />
              )}
            </div>
          </form>

          {error && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>

        {query && (
          <div className="max-w-4xl mx-auto">
            {results.length > 0 ? (
              <>
                <div className="mb-6 flex items-center justify-between">
                  <p className="text-muted-foreground">
                    Found {results.length} result{results.length !== 1 ? 's' : ''}
                  </p>
                </div>

                <div className="space-y-4">
                  {results.map((result) => (
                    <SearchResultCard key={result.id} result={result} />
                  ))}
                </div>
              </>
            ) : !loading && debouncedQuery ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No results found</h3>
                <p className="text-muted-foreground mb-6">
                  Try a different search term or scan a barcode instead
                </p>
                <Link
                  href="/scan"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  <Search className="w-5 h-5" />
                  Scan Product
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </main>
    </div>
  )
}

function SearchResultCard({ result }: { result: SearchResult }) {
  const getConfidenceColor = (score: number) => {
    if (score >= 90) return 'text-green-600 dark:text-green-400'
    if (score >= 70) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-orange-600 dark:text-orange-400'
  }

  const getConfidenceLabel = (score: number) => {
    if (score >= 90) return 'Excellent Match'
    if (score >= 70) return 'Good Match'
    return 'Partial Match'
  }

  return (
    <Link
      href={`/products/${result.id}`}
      className="block p-6 border border-border rounded-lg bg-card hover:shadow-lg transition-all hover:-translate-y-1"
    >
      <div className="flex gap-4">
        <div className="flex-shrink-0">
          {result.image_url ? (
            <img
              src={result.image_url}
              alt={result.name}
              className="w-20 h-20 object-cover rounded-md border border-border"
            />
          ) : (
            <div className="w-20 h-20 bg-secondary rounded-md border border-border flex items-center justify-center">
              <Package className="w-8 h-8 text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-2">
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-1 truncate">
                {result.name}
              </h3>
              {result.brand && (
                <p className="text-muted-foreground text-sm mb-1">
                  {result.brand}
                </p>
              )}
              {result.category && (
                <p className="text-xs text-muted-foreground">
                  {result.category}
                </p>
              )}
            </div>

            <div className="flex-shrink-0 text-right">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className={`text-2xl font-bold ${getConfidenceColor(result.confidence_score)}`}>
                  {result.confidence_score}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {getConfidenceLabel(result.confidence_score)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="font-mono">{result.barcode}</span>
            {result.external && (
              <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
                External Source
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}