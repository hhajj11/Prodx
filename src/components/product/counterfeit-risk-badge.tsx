import { Shield, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react'

interface CounterfeitRiskProps {
  assessment: {
    risk: 'low' | 'medium' | 'high'
    confidence: number
    indicators: string[]
    recommendation: string
  }
}

export function CounterfeitRiskBadge({ assessment }: CounterfeitRiskProps) {
  const getRiskConfig = (risk: 'low' | 'medium' | 'high') => {
    switch (risk) {
      case 'low':
        return {
          color: 'text-green-700',
          bgColor: 'bg-green-50 border-green-200',
          badgeBg: 'bg-green-100',
          barColor: 'bg-green-500',
          icon: CheckCircle,
          label: 'Low Risk',
          description: 'Likely Authentic'
        }
      case 'medium':
        return {
          color: 'text-amber-700',
          bgColor: 'bg-amber-50 border-amber-200',
          badgeBg: 'bg-amber-100',
          barColor: 'bg-amber-500',
          icon: AlertCircle,
          label: 'Medium Risk',
          description: 'Unverified'
        }
      case 'high':
        return {
          color: 'text-red-700',
          bgColor: 'bg-red-50 border-red-200',
          badgeBg: 'bg-red-100',
          barColor: 'bg-red-500',
          icon: AlertTriangle,
          label: 'High Risk',
          description: 'Potential Counterfeit'
        }
    }
  }

  const config = getRiskConfig(assessment.risk)
  const Icon = config.icon

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Shield className="w-5 h-5 text-blue-600" />
        Counterfeit Assessment
      </h2>

      {/* Risk Badge */}
      <div className={`${config.bgColor} border rounded-xl p-4 mb-4`}>
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-2.5 ${config.badgeBg} rounded-lg`}>
            <Icon className={`w-6 h-6 ${config.color}`} />
          </div>
          <div>
            <p className={`text-xl font-bold ${config.color}`}>
              {config.label}
            </p>
            <p className="text-sm text-gray-600">
              {config.description}
            </p>
          </div>
        </div>
        
        {/* Confidence Bar */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-500">Confidence Level</p>
            <p className="text-xs font-semibold text-gray-700">{assessment.confidence}%</p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${config.barColor}`}
              style={{ width: `${assessment.confidence}%` }}
            />
          </div>
        </div>
      </div>

      {/* Recommendation */}
      <div className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
        <p className="text-sm font-semibold text-gray-700 mb-1">Recommendation:</p>
        <p className="text-sm text-gray-600">
          {assessment.recommendation}
        </p>
      </div>

      {/* Indicators */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">Risk Indicators:</p>
        <ul className="space-y-2">
          {assessment.indicators.map((indicator, index) => (
            <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
              <span className="text-gray-400 mt-0.5">•</span>
              <span>{indicator}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
