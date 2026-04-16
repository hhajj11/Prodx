'use client'
// FILE: src/components/auth/Steps.tsx
// Visual step indicator for the 2-step register flow.

import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'

const STEP_LABELS = ['Account', 'Preferences']

export default function Steps({ step, total }: { step: number; total: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 28 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, flex: 0 }}>
            <motion.div
              animate={{
                background: i <= step - 1 ? '#0D0D0D' : '#FEFDFB',
                borderColor: i <= step - 1 ? '#0D0D0D' : '#e8e3db',
              }}
              style={{
                width: 30, height: 30, borderRadius: '50%',
                border: '2px solid #e8e3db',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}
            >
              {i < step - 1
                ? <CheckCircle size={14} color="white" strokeWidth={2.5} />
                : <span style={{
                    fontSize: 11, fontWeight: 800,
                    color: i === step - 1 ? 'white' : '#c9c2b8',
                  }}>{i + 1}</span>
              }
            </motion.div>
            <span style={{
              fontSize: 10, fontWeight: 700,
              color: i === step - 1 ? '#0D0D0D' : '#c9c2b8',
              transition: 'color .3s', whiteSpace: 'nowrap',
            }}>
              {STEP_LABELS[i]}
            </span>
          </div>
          {i < total - 1 && (
            <motion.div
              animate={{ background: i < step - 1 ? '#0D0D0D' : '#ede8e0' }}
              transition={{ duration: 0.4 }}
              style={{
                flex: 1, height: 2, borderRadius: 1,
                marginBottom: 16, marginLeft: 3, marginRight: 3,
              }}
            />
          )}
        </div>
      ))}
    </div>
  )
}