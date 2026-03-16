import { Users, AlertTriangle, Info, Heart, CheckCircle, XCircle } from 'lucide-react'

interface SafetySectionProps {
  safety: {
    suitable_for: string[]
    not_recommended_for: string[]
    allergen_warnings: string[]
    special_considerations: string[]
  }
}

export function SafetySection({ safety }: SafetySectionProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
        <Heart className="w-5 h-5 text-pink-600" />
        Safety & Suitability
      </h2>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Suitable For */}
        <div className="bg-green-50 rounded-xl p-4 border border-green-200">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-5 h-5 text-green-600" />
            <h3 className="font-semibold text-green-700">Suitable For</h3>
          </div>
          <ul className="space-y-2">
            {safety.suitable_for.map((item, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span className="text-green-800">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Not Recommended For */}
        <div className="bg-red-50 rounded-xl p-4 border border-red-200">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <h3 className="font-semibold text-red-700">Not Recommended For</h3>
          </div>
          {safety.not_recommended_for.length > 0 ? (
            <ul className="space-y-2">
              {safety.not_recommended_for.map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <XCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                  <span className="text-red-800">{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-red-600 italic">
              No specific restrictions identified
            </p>
          )}
        </div>
      </div>

      {/* Allergen Warnings */}
      {safety.allergen_warnings.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <h3 className="font-semibold text-orange-700">Allergen Warnings</h3>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <ul className="space-y-2">
              {safety.allergen_warnings.map((warning, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="text-orange-600 mt-0.5">⚠️</span>
                  <span className="font-medium text-orange-800">{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Special Considerations */}
      {safety.special_considerations.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-blue-700">Special Considerations</h3>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <ul className="space-y-2">
              {safety.special_considerations.map((consideration, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-blue-800">
                  <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span>{consideration}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
