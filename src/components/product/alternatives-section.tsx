import Link from 'next/link'
import { ArrowRight, Package, TrendingUp } from 'lucide-react'

interface Alternative {
  id: string
  reason: string
  score_improvement: number
  alternative_product: {
    id: string
    name: string
    brand: string | null
    image_url: string | null
    barcode: string
  }
}

interface AlternativesSectionProps {
  alternatives: Alternative[]
}

export function AlternativesSection({ alternatives }: AlternativesSectionProps) {
  if (!alternatives || alternatives.length === 0) return null

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-blue-600" />
        Better Alternatives
      </h2>

      <div className="grid md:grid-cols-3 gap-4">
        {alternatives.map((alt) => (
          <Link
            key={alt.id}
            href={`/products/${alt.alternative_product.id}`}
            className="group bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded-xl p-4 transition-all"
          >
            <div className="flex items-start gap-3">
              {alt.alternative_product.image_url ? (
                <img
                  src={alt.alternative_product.image_url}
                  alt={alt.alternative_product.name}
                  className="w-16 h-16 object-contain rounded-lg bg-white border border-gray-200"
                />
              ) : (
                <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                  <Package className="w-6 h-6 text-gray-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 group-hover:text-blue-700 truncate transition-colors">
                  {alt.alternative_product.name}
                </h3>
                {alt.alternative_product.brand && (
                  <p className="text-sm text-gray-500 truncate">{alt.alternative_product.brand}</p>
                )}
                {alt.score_improvement > 0 && (
                  <div className="flex items-center gap-1 mt-2">
                    <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-200">
                      +{alt.score_improvement} score
                    </span>
                  </div>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
            </div>
            {alt.reason && (
              <p className="text-xs text-gray-500 mt-3 line-clamp-2">{alt.reason}</p>
            )}
          </Link>
        ))}
      </div>
    </div>
  )
}
