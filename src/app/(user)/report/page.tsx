'use client'

// FILE: src/app/(user)/report/page.tsx

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, Package, MapPin, Calendar, CheckCircle2, Loader2, ArrowLeft, Hash } from 'lucide-react'

const SEVERITY_OPTIONS = [
  { value: 'low',      label: 'Low',      desc: 'Slightly suspicious, minor concerns',   color: '#4ade80', bg: '#f0fdf4', border: '#bbf7d0' },
  { value: 'medium',   label: 'Medium',   desc: 'Likely counterfeit, moderate risk',     color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
  { value: 'high',     label: 'High',     desc: 'Almost certainly fake, high risk',      color: '#f97316', bg: '#fff7ed', border: '#fed7aa' },
  { value: 'critical', label: 'Critical', desc: 'Dangerous fake, immediate safety risk', color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
]

function ReportFormInner() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const prefillBarcode     = searchParams.get('barcode')      || ''
  const prefillProductId   = searchParams.get('product_id')   || ''
  const prefillProductName = searchParams.get('product_name') || ''

  const [form, setForm] = useState({
    title: '',
    description: '',
    purchase_location: '',
    purchase_date: '',
    severity: 'medium',
    barcode_scanned: prefillBarcode,
    product_id: prefillProductId,
  })

  const [barcodeSearching, setBarcodeSearching] = useState(false)
  const [barcodeResult, setBarcodeResult] = useState<{ found: boolean; name?: string; id?: string } | null>(
    prefillProductId ? { found: true, name: prefillProductName, id: prefillProductId } : null
  )
  const [submitting, setSubmitting] = useState(false)
  const [submitted,  setSubmitted]  = useState(false)
  const [error,      setError]      = useState('')

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function lookupBarcode() {
    if (!form.barcode_scanned.trim()) return
    setBarcodeSearching(true)
    setBarcodeResult(null)
    try {
      const res = await fetch(`/api/products/lookup?barcode=${encodeURIComponent(form.barcode_scanned.trim())}`)
      if (res.ok) {
        const data = await res.json()
        if (data.product) {
          setBarcodeResult({ found: true, name: data.product.name, id: data.product.id })
          setForm(f => ({ ...f, product_id: data.product.id }))
        } else {
          setBarcodeResult({ found: false })
          setForm(f => ({ ...f, product_id: '' }))
        }
      } else {
        setBarcodeResult({ found: false })
      }
    } catch {
      setBarcodeResult({ found: false })
    } finally {
      setBarcodeSearching(false)
    }
  }

  async function handleSubmit() {
    setError('')
    if (!form.title.trim())                    { setError('Please enter a report title.');                    return }
    if (form.description.trim().length < 20)   { setError('Description must be at least 20 characters.');    return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/reports/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Submission failed.'); return }
      setSubmitted(true)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div style={s.successWrap}>
        <div style={s.successCard}>
          <div style={s.successIcon}><CheckCircle2 size={40} color="#22c55e" /></div>
          <h2 style={s.successTitle}>Report Submitted</h2>
          <p style={s.successDesc}>
            Thank you for helping protect consumers. Our team will review your report and take action.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => router.push('/')} style={s.btnSecondary}>Go Home</button>
            <button onClick={() => {
              setSubmitted(false)
              setForm({ title: '', description: '', purchase_location: '', purchase_date: '', severity: 'medium', barcode_scanned: '', product_id: '' })
              setBarcodeResult(null)
            }} style={s.btnPrimary}>
              Submit Another
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={s.page}>
      <div style={s.container}>

        {/* Back */}
        <button onClick={() => router.back()} style={s.backBtn}>
          <ArrowLeft size={16} /> Back
        </button>

        {/* Header */}
        <div style={s.header}>
          <div style={s.headerIcon}><AlertTriangle size={24} color="#f97316" /></div>
          <div>
            <h1 style={s.title}>Report Counterfeit Product</h1>
            <p style={s.subtitle}>Help protect other consumers by reporting suspected fakes</p>
          </div>
        </div>

        {/* Product / Barcode */}
        <Section label="Product Information" icon={<Package size={15} color="#f97316" />}>
          {prefillProductName && (
            <div style={s.prefillBadge}>
              <Package size={13} color="#f97316" />
              <span>Reporting: <strong>{prefillProductName}</strong></span>
            </div>
          )}

          <label style={s.label}>Barcode <span style={s.optional}>(optional)</span></label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              style={s.input}
              placeholder="e.g. 3017620422003"
              value={form.barcode_scanned}
              onChange={e => { set('barcode_scanned', e.target.value); setBarcodeResult(null) }}
            />
            <button
              onClick={lookupBarcode}
              disabled={barcodeSearching || !form.barcode_scanned.trim()}
              style={{
                ...s.lookupBtn,
                opacity: (!form.barcode_scanned.trim() || barcodeSearching) ? 0.5 : 1,
                cursor: (!form.barcode_scanned.trim() || barcodeSearching) ? 'not-allowed' : 'pointer',
              }}
            >
              {barcodeSearching
                ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                : 'Look Up'}
            </button>
          </div>

          {barcodeResult && (
            <div style={{
              marginTop: 8, padding: '8px 12px', borderRadius: 10,
              fontSize: 12, fontWeight: 600,
              background: barcodeResult.found ? '#f0fdf4' : '#fef2f2',
              color:      barcodeResult.found ? '#16a34a' : '#dc2626',
              border:    `1px solid ${barcodeResult.found ? '#bbf7d0' : '#fecaca'}`,
            }}>
              {barcodeResult.found
                ? `✓ Found: ${barcodeResult.name}`
                : '✗ Product not found — report will still be submitted'}
            </div>
          )}
        </Section>

        {/* Report Details */}
        <Section label="Report Details" icon={<AlertTriangle size={15} color="#f97316" />}>
          <label style={s.label}>
            Title <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            style={s.input}
            placeholder="e.g. Fake Nike shoes purchased from street vendor"
            value={form.title}
            onChange={e => set('title', e.target.value)}
            maxLength={120}
          />
          <div style={s.charCount}>{form.title.length}/120</div>

          <label style={{ ...s.label, marginTop: 14 }}>
            Description <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <textarea
            style={{ ...s.input, minHeight: 120, resize: 'vertical', lineHeight: 1.6 }}
            placeholder="Describe why you think this product is counterfeit — packaging quality, smell, texture, price, where purchased, any other suspicious signs…"
            value={form.description}
            onChange={e => set('description', e.target.value)}
          />
          <div style={{ ...s.charCount, color: form.description.length < 20 ? '#f97316' : '#a0aec0' }}>
            {form.description.length} chars (min 20)
          </div>
        </Section>

        {/* Severity */}
        <Section label="Severity" icon={<AlertTriangle size={15} color="#f97316" />}>
          <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10, marginTop: 0 }}>
            How serious do you think this counterfeit issue is?
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {SEVERITY_OPTIONS.map(sev => (
              <button
                key={sev.value}
                onClick={() => set('severity', sev.value)}
                style={{
                  padding: '10px 12px', borderRadius: 12, textAlign: 'left', cursor: 'pointer',
                  background: form.severity === sev.value ? sev.bg    : '#fff',
                  border:    `2px solid ${form.severity === sev.value ? sev.color : '#e2e8f0'}`,
                  transition: 'all .15s',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: sev.color, marginBottom: 2 }}>{sev.label}</div>
                <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>{sev.desc}</div>
              </button>
            ))}
          </div>
        </Section>

        {/* Purchase Info */}
        <Section label="Purchase Information" icon={<MapPin size={15} color="#f97316" />}>
          <label style={s.label}>Where did you buy it? <span style={s.optional}>(optional)</span></label>
          <input
            style={s.input}
            placeholder="e.g. Street market, online marketplace, specific store name…"
            value={form.purchase_location}
            onChange={e => set('purchase_location', e.target.value)}
          />

          <label style={{ ...s.label, marginTop: 14 }}>
            Purchase Date <span style={s.optional}>(optional)</span>
          </label>
          <input
            type="date"
            style={s.input}
            value={form.purchase_date}
            onChange={e => set('purchase_date', e.target.value)}
            max={new Date().toISOString().split('T')[0]}
          />
        </Section>

        {error && (
          <div style={{
            padding: '12px 16px', borderRadius: 12,
            background: '#fef2f2', border: '1px solid #fecaca',
            color: '#dc2626', fontSize: 13, fontWeight: 600,
          }}>
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            ...s.btnPrimary,
            width: '100%', padding: '14px',
            fontSize: 15, fontWeight: 800,
            opacity: submitting ? 0.7 : 1,
            cursor:  submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting
            ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite', marginRight: 8 }} />Submitting…</>
            : <><AlertTriangle size={16} style={{ marginRight: 8 }} />Submit Report</>}
        </button>

        <p style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 8 }}>
          False reports may result in account suspension. Reports are reviewed by our moderation team.
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  )
}

function Section({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={s.section}>
      <div style={s.sectionHeader}>
        {icon}
        <span style={s.sectionLabel}>{label}</span>
      </div>
      {children}
    </div>
  )
}

// ── Styles ────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 50%, #fff7ed 100%)',
    padding: '24px 16px 60px',
    fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
  },
  container: {
    maxWidth: 560, margin: '0 auto',
    display: 'flex', flexDirection: 'column', gap: 16,
  },
  backBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#94a3b8', fontSize: 13, fontWeight: 600, padding: '4px 0',
    fontFamily: 'inherit',
  },
  header: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 },
  headerIcon: {
    width: 52, height: 52, borderRadius: 16, flexShrink: 0,
    background: '#fff7ed', border: '2px solid #fed7aa',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title:    { fontSize: 22, fontWeight: 900, color: '#1e293b', margin: 0, letterSpacing: '-0.5px' },
  subtitle: { fontSize: 13, color: '#64748b', margin: '3px 0 0' },
  section: {
    background: '#fff', borderRadius: 18, padding: '18px 18px',
    border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
  },
  sectionHeader: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 },
  sectionLabel:  { fontSize: 13, fontWeight: 800, color: '#334155', letterSpacing: '-0.2px' },
  label:    { display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 },
  optional: { fontWeight: 400, color: '#94a3b8' },
  charCount: { textAlign: 'right', fontSize: 11, color: '#a0aec0', marginTop: 3 },
  input: {
    width: '100%', padding: '10px 13px', borderRadius: 11,
    border: '1.5px solid #e2e8f0', background: '#f8fafc',
    fontSize: 13, color: '#1e293b', outline: 'none',
    fontFamily: 'inherit', transition: 'border-color .15s',
  },
  lookupBtn: {
    flexShrink: 0, padding: '10px 14px', borderRadius: 11,
    background: '#fff7ed', border: '1.5px solid #fed7aa',
    color: '#ea580c', fontSize: 12, fontWeight: 700,
    whiteSpace: 'nowrap', fontFamily: 'inherit',
  },
  prefillBadge: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 12px', borderRadius: 10,
    background: '#fff7ed', border: '1px solid #fed7aa',
    fontSize: 12, color: '#92400e', marginBottom: 12,
  },
  btnPrimary: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, #f97316, #ea580c)',
    color: '#fff', border: 'none', borderRadius: 14,
    fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer',
    boxShadow: '0 4px 16px rgba(249,115,22,0.3)',
    padding: '11px 22px', fontSize: 14,
  },
  btnSecondary: {
    padding: '11px 22px', borderRadius: 14,
    background: '#f8fafc', border: '1.5px solid #e2e8f0',
    color: '#475569', fontSize: 14, fontWeight: 700,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  successWrap: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 24,
    fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
  },
  successCard: {
    background: '#fff', borderRadius: 24, padding: '40px 32px',
    maxWidth: 400, width: '100%', textAlign: 'center',
    boxShadow: '0 8px 40px rgba(0,0,0,0.08)', border: '1.5px solid #bbf7d0',
  },
  successIcon: {
    width: 72, height: 72, borderRadius: 20,
    background: '#f0fdf4', border: '2px solid #bbf7d0',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    margin: '0 auto 20px',
  },
  successTitle: { fontSize: 22, fontWeight: 900, color: '#1e293b', margin: '0 0 10px' },
  successDesc:  { fontSize: 14, color: '#64748b', lineHeight: 1.6, margin: '0 0 24px' },
}

export default function ReportPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} color="#f97316" />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    }>
      <ReportFormInner />
    </Suspense>
  )
}