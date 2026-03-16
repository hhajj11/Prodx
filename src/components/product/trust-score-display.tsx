'use client'

import { TrendingUp, Info, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

interface TrustScoreProps {
  scoreData: {
    total: number
    components: {
      origin: { score: number; weight: number; description: string }
      safety: { score: number; weight: number; description: string }
      authenticity: { score: number; weight: number; description: string }
      environmental: { score: number; weight: number; description: string }
      ethical: { score: number; weight: number; description: string }
    }
    reasons: string[]
  }
}

export function TrustScoreDisplay({ scoreData }: TrustScoreProps) {
  const [showBreakdown, setShowBreakdown] = useState(false)

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-amber-600'
    return 'text-red-600'
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-50 border-green-300'
    if (score >= 60) return 'bg-amber-50 border-amber-300'
    return 'bg-red-50 border-red-300'
  }

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-green-500'
    if (score >= 60) return 'bg-amber-500'
    return 'bg-red-500'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 85) return 'Excellent'
    if (score >= 70) return 'Good'
    if (score >= 50) return 'Moderate'
    return 'Low'
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-blue-600" />
        Trust Score
      </h2>

      {/* Main Score */}
      <div className="text-center mb-6">
        <div className={`inline-flex items-center justify-center w-32 h-32 rounded-full border-4 ${getScoreBgColor(scoreData.total)}`}>
          <div>
            <div className={`text-5xl font-bold ${getScoreColor(scoreData.total)}`}>
              {scoreData.total}
            </div>
            <div className="text-xs text-gray-500 font-medium">out of 100</div>
          </div>
        </div>
        <p className={`text-lg font-semibold mt-3 ${getScoreColor(scoreData.total)}`}>
          {getScoreLabel(scoreData.total)} Trust Level
        </p>
      </div>

      {/* Reasons */}
      <div className="space-y-2 mb-4">
        {scoreData.reasons.slice(0, 3).map((reason, index) => (
          <div key={index} className="flex items-start gap-2 text-sm">
            <span className="text-blue-600 mt-0.5">•</span>
            <span className="text-gray-600">{reason}</span>
          </div>
        ))}
      </div>

      {/* Toggle Breakdown */}
      <button
        onClick={() => setShowBreakdown(!showBreakdown)}
        className="w-full py-2.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-colors flex items-center justify-center gap-2 border border-gray-200"
      >
        <Info className="w-4 h-4" />
        {showBreakdown ? 'Hide' : 'Show'} Score Breakdown
        {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {/* Breakdown Details */}
      {showBreakdown && (
        <div className="mt-4 pt-4 border-t border-gray-200 space-y-4">
          {Object.entries(scoreData.components).map(([key, component]) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-gray-700 capitalize">{key}</span>
                <span className={`text-sm font-bold ${getScoreColor(component.score)}`}>
                  {component.score}/100
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 mb-1.5">
                <div
                  className={`${getScoreBarColor(component.score)} h-2 rounded-full transition-all`}
                  style={{ width: `${component.score}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">{component.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
