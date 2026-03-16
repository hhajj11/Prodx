// FILE: src/components/scanner/manual-input.tsx
'use client'

import { useState } from 'react'
import { Keyboard, Search } from 'lucide-react'

interface ManualInputProps {
  onSubmit: (barcode: string) => void
}

export function ManualInput({ onSubmit }: ManualInputProps) {
  const [barcode, setBarcode] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmed = barcode.trim()

    if (!trimmed) {
      setError('Please enter a barcode')
      return
    }

    if (trimmed.length < 8) {
      setError('Barcode must be at least 8 digits')
      return
    }

    if (!/^\d+$/.test(trimmed)) {
      setError('Barcode must contain only numbers')
      return
    }

    onSubmit(trimmed)
    setBarcode('')
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="barcode" className="block text-sm font-medium mb-2">
            Enter Barcode Manually
          </label>
          <div className="relative">
            <Keyboard className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              id="barcode"
              type="text"
              inputMode="numeric"
              pattern="\d*"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g., 3017620422003"
              className="w-full pl-11 pr-4 py-3 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring text-lg"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Enter 8-13 digit barcode (EAN-8, EAN-13, UPC-A, or UPC-E)
          </p>
        </div>

        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
        >
          <Search className="w-5 h-5" />
          Look Up Product
        </button>
      </form>

      {/* Common Barcodes Examples */}
      <div className="mt-6 p-4 bg-muted/50 rounded-lg">
        <h3 className="font-semibold mb-2 text-sm">Try these examples:</h3>
        <div className="space-y-2">
          {[
            { code: '6111000283015', name: 'Sidi Ali Water 1.5L' },
            { code: '3017620422003', name: 'Nutella' },
            { code: '5449000000996', name: 'Coca-Cola' },
          ].map((example) => (
            <button
              key={example.code}
              onClick={() => setBarcode(example.code)}
              className="w-full text-left px-3 py-2 bg-background border border-border rounded-md hover:bg-secondary transition-colors"
            >
              <span className="font-mono text-sm">{example.code}</span>
              <span className="text-xs text-muted-foreground ml-2">
                - {example.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}