"use client"
// FILE: src/app/scan/page.tsx
//
// Barcode scanner page.
// On a successful scan it calls useScanNavigate which:
//   1. POSTs /api/products/upsert-by-barcode to get (or create) a DB UUID
//   2. Navigates to /products/[uuid]  ← always a valid UUID, never 404s
//
// If you already have a scan page, replace ONLY the onScanSuccess handler
// with the navigateToProduct call shown below.  Everything else can stay.

import { Suspense } from 'react'
import ScanClient from './ScanClient'

export default function ScanPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh', background: '#0D0D0D',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            border: '3px solid rgba(255,255,255,.1)',
            borderTopColor: '#C17B2F',
            animation: 'spin .9s linear infinite',
          }} />
          <p style={{ fontSize: 13, color: '#555', fontWeight: 500 }}>Loading scanner…</p>
        </div>
        <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <ScanClient />
    </Suspense>
  )
}