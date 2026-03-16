import { ThumbsUp, ThumbsDown, Minus, Sparkles } from 'lucide-react'

interface AnalysisSectionProps {
  analysis: {
    positives: string[]
    negatives: string[]
    neutral: string[]
  }
}

export function AnalysisSection({ analysis }: AnalysisSectionProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-blue-600" />
        Product Analysis
      </h2>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Positives */}
        <div className="bg-green-50 rounded-xl p-4 border border-green-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-green-100 rounded-lg">
              <ThumbsUp className="w-4 h-4 text-green-600" />
            </div>
            <h3 className="font-semibold text-green-700">
              Positives
            </h3>
          </div>
          <ul className="space-y-2">
            {analysis.positives.length > 0 ? (
              analysis.positives.map((positive, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="text-green-600 mt-0.5 font-bold">✓</span>
                  <span className="text-green-800">{positive}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-green-600 italic">
                No positive indicators identified
              </li>
            )}
          </ul>
        </div>

        {/* Negatives */}
        <div className="bg-red-50 rounded-xl p-4 border border-red-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-red-100 rounded-lg">
              <ThumbsDown className="w-4 h-4 text-red-600" />
            </div>
            <h3 className="font-semibold text-red-700">
              Concerns
            </h3>
          </div>
          <ul className="space-y-2">
            {analysis.negatives.length > 0 ? (
              analysis.negatives.map((negative, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="text-red-600 mt-0.5 font-bold">✗</span>
                  <span className="text-red-800">{negative}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-red-600 italic">
                No major concerns identified
              </li>
            )}
          </ul>
        </div>

        {/* Neutral */}
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-gray-200 rounded-lg">
              <Minus className="w-4 h-4 text-gray-600" />
            </div>
            <h3 className="font-semibold text-gray-700">
              Neutral Points
            </h3>
          </div>
          <ul className="space-y-2">
            {analysis.neutral.length > 0 ? (
              analysis.neutral.map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="text-gray-500 mt-0.5">—</span>
                  <span className="text-gray-700">{item}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-gray-500 italic">
                No neutral points
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
