'use client'

import { useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AlertTriangle, X, Loader2, CheckCircle } from 'lucide-react'

interface ReportCounterfeitFormProps {
  productId: string
  productName: string
  barcode?: string
}

export function ReportCounterfeitForm({ productId, productName, barcode }: ReportCounterfeitFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    // Check auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Please sign in to submit a report')
      setIsSubmitting(false)
      return
    }

    const evidenceUrls = formData.get('evidence_urls')?.toString()
      ? formData.get('evidence_urls')?.toString().split(',').map(u => u.trim()).filter(Boolean)
      : []

    const payload = {
      // FIX: reporter_id must be explicitly set so the RLS policy
      // (which checks reporter_id = auth.uid()) allows the insert.
      // Without this the row is rejected before it reaches the DB.
      reporter_id: user.id,
      product_id: productId,
      barcode_scanned: barcode || null,
      title: formData.get('title'),
      description: formData.get('description'),
      purchase_location: formData.get('purchase_location') || null,
      purchase_date: formData.get('purchase_date') || null,
      severity: formData.get('severity') || 'medium',
      evidence_urls: evidenceUrls,
    }

    const { error: submitError } = await supabase
      .from('counterfeit_reports')
      .insert(payload)

    if (submitError) {
      setError(submitError.message)
      setIsSubmitting(false)
      return
    }

    setSuccess(true)
    setIsSubmitting(false)
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '8px 14px', borderRadius: 10, fontSize: 13,
          fontWeight: 600, border: '1.5px solid #dc2626',
          background: '#fef2f2', color: '#dc2626', cursor: 'pointer',
        }}
      >
        <AlertTriangle size={14} />
        Report Counterfeit
      </button>
    )
  }

  return (
    <>
      {/* Backdrop
          FIX: zIndex raised to 9999 so it sits above the fixed navbar (which
          is typically z-index 100–1000). alignItems changed to flex-start with
          paddingTop so the modal header is never hidden behind the navbar on
          short viewports, while still centering on tall screens via margin:auto. */}
      <div
        onClick={() => !isSubmitting && setIsOpen(false)}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 9999,
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: 80,   // clears the navbar height
          paddingBottom: 24,
          paddingLeft: 16,
          paddingRight: 16,
          overflowY: 'auto',
        }}
      >
        {/* Modal */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            background: '#fffef8', borderRadius: 20, width: '100%', maxWidth: 480,
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            // margin: auto vertically centres on tall screens
            margin: 'auto',
          }}
        >
          {/* Header */}
          <div style={{
            padding: '20px 24px', borderBottom: '1px solid #e5e0d8',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, background: '#fef2f2',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <AlertTriangle size={18} color="#dc2626" />
              </div>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1a1814', margin: 0 }}>
                  Report Counterfeit
                </h2>
                <p style={{ fontSize: 12, color: '#6b6059', margin: '2px 0 0' }}>
                  {productName}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              disabled={isSubmitting}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
            >
              <X size={20} color="#6b6059" />
            </button>
          </div>

          {success ? (
            <div style={{ padding: '40px 24px', textAlign: 'center' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%', background: '#f0fdf4',
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
              }}>
                <CheckCircle size={32} color="#16a34a" />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#1a1814', margin: '0 0 8px' }}>
                Report Submitted
              </h3>
              <p style={{ fontSize: 13, color: '#6b6059', margin: '0 0 20px' }}>
                Thank you! Our team will review your report.
              </p>
              <button
                onClick={() => { setIsOpen(false); setSuccess(false) }}
                style={{
                  padding: '10px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                  background: '#1a1814', color: '#fffef8', border: 'none', cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ padding: 24 }}>
              {error && (
                <div style={{
                  padding: '12px 16px', borderRadius: 10, background: '#fef2f2',
                  border: '1px solid #fecaca', color: '#dc2626', fontSize: 13, marginBottom: 16,
                }}>
                  {error}
                </div>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Title *</label>
                <input
                  name="title"
                  required
                  placeholder="e.g., Suspicious packaging"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Description *</label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  placeholder="Describe what made you suspect this product..."
                  style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={labelStyle}>Severity</label>
                  <select name="severity" defaultValue="medium" style={inputStyle}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Purchase Date</label>
                  <input
                    type="date"
                    name="purchase_date"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Purchase Location</label>
                <input
                  name="purchase_location"
                  placeholder="e.g., Local supermarket, Online store..."
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Evidence URLs (comma-separated)</label>
                <input
                  name="evidence_urls"
                  placeholder="https://example.com/photo1, https://example.com/photo2"
                  style={inputStyle}
                />
              </div>

              {barcode && (
                <input type="hidden" name="barcode" value={barcode} />
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isSubmitting}
                  style={{
                    flex: 1, padding: '12px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600,
                    background: '#e5e0d8', color: '#1a1814', border: 'none', cursor: 'pointer',
                    opacity: isSubmitting ? 0.6 : 1,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    flex: 1, padding: '12px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600,
                    background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    opacity: isSubmitting ? 0.6 : 1,
                  }}
                >
                  {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin .7s linear infinite' }} /> : null}
                  {isSubmitting ? 'Submitting...' : 'Submit Report'}
                  <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12, fontWeight: 700, color: '#6b6059',
  marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.05em',
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 14px', borderRadius: 10, fontSize: 14,
  border: '1.5px solid #e5e0d8', background: '#fff', color: '#1a1814',
  fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
}