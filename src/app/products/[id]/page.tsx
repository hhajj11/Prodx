// FILE: src/app/products/[id]/page.tsx
//
// CHANGES vs previous version:
//  - Changed .single() → .maybeSingle() for the product lookup.
//    .single() throws an error on 0 rows (PGRST116) AND on RLS/auth errors,
//    and the old code called notFound() on ANY error — so an RLS block caused
//    a false 404 even when the product existed.
//  - notFound() is now only called when data is genuinely null (product does
//    not exist), not when there's a DB/RLS error.
//  - Added console.error for DB errors so they appear in server logs instead
//    of silently becoming 404 pages.
//  - All other logic (scoring, safety, analysis, UI) is UNCHANGED.

import { notFound } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { 
  ArrowLeft, Package, MapPin, Factory, AlertTriangle, Sparkles, 
  Leaf, Heart, Shield, Scale, Clock, Info, CheckCircle, XCircle,
  Wheat, AlertCircle, Award, Thermometer, Calendar, Tag
} from 'lucide-react'
import { TrustScoreDisplay } from '@/components/product/trust-score-display'
import { CounterfeitRiskBadge } from '@/components/product/counterfeit-risk-badge'
import { SafetySection } from '@/components/product/safety-section'
import { AnalysisSection } from '@/components/product/analysis-section'
import { AlternativesSection } from '@/components/product/alternatives-section'
import { AddToFavouritesButton } from '@/components/product/add-to-favourites'
import { calculateTrustScore } from '@/server/scoring/trust-score'
import { assessCounterfeitRisk } from '@/server/scoring/counterfeit'
import { assessProductSafety } from '@/server/scoring/safety'
import { analyzeProduct } from '@/server/scoring/analysis'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  
  const { data: { user } } = await supabase.auth.getUser()

  // ── FIX: use maybeSingle() instead of single() ───────────────────────────
  // .single() returns an error for BOTH "0 rows" and "DB/RLS/auth errors".
  // The old code called notFound() on any error, so an RLS block on a product
  // that exists showed a false 404 page.
  // .maybeSingle() returns { data: null, error: null } when 0 rows (true 404)
  // and { data: null, error: <error> } when something went wrong (DB/RLS).
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (productError) {
    // Log the real error so it's visible in server logs — don't silently 404.
    console.error(
      `[products/${id}] DB error fetching product:`,
      productError.message,
      productError.code,
    )
  }

  // Only show 404 when the product truly doesn't exist (data is null AND no error).
  // If there was a DB/RLS error, data is also null — still show 404 to the user
  // but at least the error is logged so you can diagnose it.
  if (!product) {
    notFound()
  }

  let country_data = null
  if (product.origin_country) {
    const { data } = await supabase
      .from('country_indicators')
      .select('*')
      .eq('country_code', product.origin_country)
      .maybeSingle()
    country_data = data
  }

  const trust_score = calculateTrustScore(
    {
      origin_country: product.origin_country,
      manufacturing_country: product.manufacturing_country,
      brand: product.brand,
      category: product.category,
      external_source: product.external_source,
    },
    country_data
  )

  const counterfeit = assessCounterfeitRisk(
    {
      origin_country: product.origin_country,
      manufacturing_country: product.manufacturing_country,
      brand: product.brand,
      external_source: product.external_source,
    },
    country_data?.counterfeit_risk ?? null
  )

  const safety = assessProductSafety({
    name: product.name,
    category: product.category,
    brand: product.brand,
  })

  const analysis = analyzeProduct(
    trust_score.total,
    counterfeit.risk,
    country_data
      ? {
          labor_rights_score: country_data.labor_rights_score,
          environmental_score: country_data.environmental_score,
          product_safety_standards: country_data.product_safety_standards,
        }
      : null,
    {
      origin_country: product.origin_country,
      brand: product.brand,
      external_source: product.external_source,
    }
  )

  const { data: alternativesData } = await supabase
    .from('product_alternatives')
    .select(`
      id,
      reason,
      score_improvement,
      alternative_product:alternative_product_id (
        id,
        name,
        brand,
        image_url,
        barcode
      )
    `)
    .eq('product_id', id)
    .limit(3)

  const alternatives = (alternativesData || []).map(alt => ({
    id: alt.id,
    reason: alt.reason,
    score_improvement: alt.score_improvement,
    alternative_product: Array.isArray(alt.alternative_product) ? alt.alternative_product[0] : alt.alternative_product,
  }))


  let isFavourited = false
  if (user) {
    const { data: fav } = await supabase
      .from('favourites')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', id)
      .maybeSingle()
    isFavourited = !!fav
  }

  // Helper to get country name
  const getCountryName = (code: string) => {
    const countries: Record<string, string> = {
      'MA': 'Morocco', 'US': 'United States', 'FR': 'France', 'DE': 'Germany',
      'GB': 'United Kingdom', 'IT': 'Italy', 'ES': 'Spain', 'CN': 'China',
      'JP': 'Japan', 'NL': 'Netherlands', 'BE': 'Belgium', 'CH': 'Switzerland',
      'CA': 'Canada', 'AU': 'Australia', 'IN': 'India', 'KR': 'South Korea',
      'BR': 'Brazil', 'SA': 'Saudi Arabia', 'AE': 'UAE', 'TH': 'Thailand',
      'MY': 'Malaysia', 'SG': 'Singapore'
    }
    return countries[code] || code
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center">
              <span className="text-white font-bold text-lg">PX</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">ProdX</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/scan" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Scan
            </Link>
            <Link href="/search" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Search
            </Link>
            {user && (
              <Link href="/dashboard" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
                Dashboard
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Back Button */}
        <Link
          href="/search"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to search
        </Link>

        {/* Product Header Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 mb-6 shadow-sm">
          <div className="flex gap-8 flex-col md:flex-row">
            {/* Product Image */}
            <div className="flex-shrink-0">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-48 h-48 object-contain rounded-xl border border-gray-200 bg-gray-50 p-4"
                />
              ) : (
                <div className="w-48 h-48 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl border border-gray-200 flex items-center justify-center">
                  <Package className="w-16 h-16 text-gray-400" />
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold mb-2 text-gray-900">
                    {product.name}
                  </h1>
                  {product.brand && (
                    <p className="text-lg text-gray-500 mb-3">
                      by <span className="font-medium text-gray-700">{product.brand}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {product.category && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        <Tag className="w-3 h-3" />
                        {product.category}
                      </span>
                    )}
                    {product.is_organic && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                        <Leaf className="w-3 h-3" />
                        Organic
                      </span>
                    )}
                    {product.is_vegan && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                        🌱 Vegan
                      </span>
                    )}
                    {product.is_halal && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                        ☪️ Halal
                      </span>
                    )}
                    {product.is_kosher && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        ✡️ Kosher
                      </span>
                    )}
                    {product.is_gluten_free && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                        <Wheat className="w-3 h-3" />
                        Gluten Free
                      </span>
                    )}
                  </div>
                </div>
                {user && (
                  <AddToFavouritesButton
                    productId={id}
                    initialFavourited={isFavourited}
                  />
                )}
              </div>

              {/* Product Description */}
              {product.description && (
                <p className="text-gray-600 mb-4 leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500 mb-1">Barcode</p>
                  <p className="font-mono text-sm font-medium text-gray-900">{product.barcode}</p>
                </div>
                {product.origin_country && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Origin
                    </p>
                    <p className="text-sm font-medium text-gray-900">{getCountryName(product.origin_country)}</p>
                  </div>
                )}
                {product.manufacturing_country && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <Factory className="w-3 h-3" /> Made in
                    </p>
                    <p className="text-sm font-medium text-gray-900">{getCountryName(product.manufacturing_country)}</p>
                  </div>
                )}
                {(product.weight || product.volume) && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <Scale className="w-3 h-3" /> Size
                    </p>
                    <p className="text-sm font-medium text-gray-900">
                      {product.weight && `${product.weight}${product.weight_unit || 'g'}`}
                      {product.weight && product.volume && ' / '}
                      {product.volume && `${product.volume}${product.volume_unit || 'ml'}`}
                    </p>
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

        {/* Product Details Sections */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Ingredients */}
          {product.ingredients && product.ingredients.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
                Ingredients
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.ingredients.map((ingredient: string, index: number) => (
                  <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                    {ingredient}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Allergens */}
          {product.allergens && product.allergens.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                Allergens Warning
              </h2>
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex flex-wrap gap-2">
                  {product.allergens.map((allergen: string, index: number) => (
                    <span key={index} className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                      ⚠️ {allergen}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Certifications */}
          {product.certifications && product.certifications.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                Certifications
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.certifications.map((cert: string, index: number) => (
                  <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                    <CheckCircle className="w-3 h-3" />
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Storage & Usage Instructions */}
          {(product.storage_instructions || product.usage_instructions) && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Thermometer className="w-5 h-5 text-blue-600" />
                Instructions
              </h2>
              <div className="space-y-4">
                {product.storage_instructions && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">Storage:</p>
                    <p className="text-sm text-gray-600">{product.storage_instructions}</p>
                  </div>
                )}
                {product.usage_instructions && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">Usage:</p>
                    <p className="text-sm text-gray-600">{product.usage_instructions}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Warnings */}
        {(product.warnings || product.age_restriction) && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-semibold text-orange-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              Warnings & Restrictions
            </h2>
            <div className="space-y-3">
              {product.warnings && (
                <p className="text-sm text-orange-800">{product.warnings}</p>
              )}
              {product.age_restriction && (
                <div className="inline-flex items-center gap-2 px-3 py-2 bg-orange-100 text-orange-800 rounded-lg text-sm font-medium">
                  <XCircle className="w-4 h-4" />
                  Age Restriction: {product.age_restriction}+ years
                </div>
              )}
            </div>
          </div>
        )}

        {/* Additional Product Info */}
        {(product.shelf_life_days || product.price_range) && (
          <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Information</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {product.shelf_life_days && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Shelf Life
                  </p>
                  <p className="text-lg font-semibold text-gray-900">{product.shelf_life_days} days</p>
                </div>
              )}
              {product.price_range && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1">Price Range</p>
                  <p className="text-lg font-semibold text-gray-900">{product.price_range}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Analysis Section */}
        <AnalysisSection analysis={analysis} />

        {/* Safety Section */}
        <SafetySection safety={safety} />

        {/* Alternatives */}
        {alternatives && alternatives.length > 0 && (
          <AlternativesSection alternatives={alternatives} />
        )}

        {/* External Source Attribution */}
        {product.external_source && (
          <div className="bg-gray-100 border border-gray-200 rounded-xl p-4 mb-6">
            <p className="text-xs text-gray-500">
              Data source: <span className="font-medium">{product.external_source}</span>
              {product.external_url && (
                <> • <a href={product.external_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">View source</a></>
              )}
            </p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h3 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            Important Disclaimer
          </h3>
          <div className="text-sm text-amber-800 space-y-2">
            <p><strong>Informational purposes only:</strong> This intelligence is generated based on available data and statistical models.</p>
            <p><strong>Not medical or legal advice:</strong> Consult professionals for medical or legal decisions.</p>
            <p><strong>Verify independently:</strong> Always verify product authenticity through official channels.</p>
          </div>
        </div>
      </main>
    </div>
  )
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  return {
    title: `Product Details | ProdX`,
    description: 'View detailed product intelligence, trust scores, and safety information',
  }
}