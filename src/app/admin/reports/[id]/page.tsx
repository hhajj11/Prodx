// FILE: src/app/admin/reports/[id]/page.tsx

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  AlertTriangle, ArrowLeft, Package, User,
  Calendar, MapPin, Hash, ExternalLink, Clock
} from 'lucide-react'
import { adminTheme as t, severityStyles, statusStyles } from '@/lib/admin/theme'
import { formatRelativeTime } from '@/lib/admin/utils'
import { ReportStatusActions } from './ReportStatusActions'

interface Props { params: Promise<{ id: string }> }

export default async function ReportDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()

  const { data: report, error } = await supabase
    .from('counterfeit_reports')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !report) notFound()

  // Fetch linked product
  const { data: product } = report.product_id
    ? await supabase
        .from('products')
        .select('id, name, barcode, brand, category, image_url')
        .eq('id', report.product_id)
        .single()
    : { data: null }

  // Fetch reporter profile
  const { data: reporter } = report.reporter_id
    ? await supabase
        .from('profiles')
        .select('username, full_name, avatar_url, trust_score')
        .eq('id', report.reporter_id)
        .single()
    : { data: null }

  const sev  = severityStyles[report.severity] ?? severityStyles.low
  const stat = statusStyles[report.status]     ?? statusStyles.pending

  return (
    <div style={{ fontFamily: t.font, maxWidth: 900, margin: '0 auto' }}>

      {/* Back */}
      <Link href="/admin/reports" style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        color: t.textFaint, fontSize: 13, fontWeight: 600,
        textDecoration: 'none', marginBottom: 20,
      }}>
        <ArrowLeft size={14} /> All Reports
      </Link>

      {/* Title Row */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        gap: 16, marginBottom: 24, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14, flexShrink: 0,
            background: t.warningBg, border: `1.5px solid ${t.warningBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <AlertTriangle size={22} color={t.warning} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.6px' }}>
              {report.title}
            </h1>
            <p style={{ fontSize: 12, color: t.textFaint, margin: '4px 0 0' }}>
              Report ID: {report.id.slice(0, 8).toUpperCase()}…
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <Badge bg={sev.bg}  color={sev.text}  border={sev.border}>{report.severity}</Badge>
          <Badge bg={stat.bg} color={stat.text} border={stat.border}>{report.status}</Badge>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, alignItems: 'start' }}>

        {/* ── Left column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          <Card title="Description">
            <p style={{ fontSize: 14, color: t.textBody, lineHeight: 1.7, margin: 0 }}>
              {report.description}
            </p>
          </Card>

          {(report.purchase_location || report.purchase_date) && (
            <Card title="Purchase Information">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {report.purchase_location && (
                  <InfoRow icon={<MapPin size={14} color={t.textFaint} />} label="Location">
                    {report.purchase_location}
                  </InfoRow>
                )}
                {report.purchase_date && (
                  <InfoRow icon={<Calendar size={14} color={t.textFaint} />} label="Date">
                    {new Date(report.purchase_date).toLocaleDateString('en-US', {
                      year: 'numeric', month: 'long', day: 'numeric',
                    })}
                  </InfoRow>
                )}
              </div>
            </Card>
          )}

          {report.barcode_scanned && (
            <Card title="Scanned Barcode">
              <InfoRow icon={<Hash size={14} color={t.textFaint} />} label="Barcode">
                <code style={{
                  fontFamily: 'monospace', fontSize: 13,
                  background: t.cardMuted, padding: '2px 8px', borderRadius: 6,
                }}>
                  {report.barcode_scanned}
                </code>
              </InfoRow>
            </Card>
          )}

          {report.evidence_urls?.length > 0 && (
            <Card title={`Evidence (${report.evidence_urls.length})`}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {report.evidence_urls.map((url: string, i: number) => (
                  <a key={i} href={url} target="_blank" rel="noopener noreferrer" style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    color: t.info, fontSize: 13, textDecoration: 'none',
                    padding: '6px 10px', borderRadius: 8, background: t.cardMuted,
                  }}>
                    <ExternalLink size={12} />
                    {url.length > 60 ? url.slice(0, 60) + '…' : url}
                  </a>
                ))}
              </div>
            </Card>
          )}

          {report.resolution_notes && (
            <Card title="Resolution Notes">
              <p style={{ fontSize: 13, color: t.textBody, lineHeight: 1.6, margin: 0 }}>
                {report.resolution_notes}
              </p>
              {report.resolved_at && (
                <p style={{ fontSize: 11, color: t.textFaint, marginTop: 8, marginBottom: 0 }}>
                  Resolved {formatRelativeTime(report.resolved_at)}
                </p>
              )}
            </Card>
          )}
        </div>

        {/* ── Right column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          <ReportStatusActions
            reportId={report.id}
            currentStatus={report.status}
            currentNotes={report.resolution_notes || ''}
          />

          <Card title="Linked Product">
            {product ? (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                  {product.image_url ? (
                    <img
                      src={product.image_url} alt={product.name}
                      style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: `1px solid ${t.border}` }}
                    />
                  ) : (
                    <div style={{
                      width: 44, height: 44, borderRadius: 10,
                      background: t.cardMuted,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Package size={18} color={t.textFaint} />
                    </div>
                  )}
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: t.text, margin: 0 }}>{product.name}</p>
                    {product.brand && (
                      <p style={{ fontSize: 11, color: t.textFaint, margin: '2px 0 0' }}>{product.brand}</p>
                    )}
                  </div>
                </div>
                <InfoRow icon={<Hash size={12} color={t.textFaint} />} label="Barcode">
                  <code style={{ fontSize: 11 }}>{product.barcode}</code>
                </InfoRow>
                {product.category && (
                  <InfoRow icon={<Package size={12} color={t.textFaint} />} label="Category">
                    {product.category}
                  </InfoRow>
                )}
                <Link href={`/admin/products/${product.id}`} style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  marginTop: 10, fontSize: 12, fontWeight: 700,
                  color: t.info, textDecoration: 'none',
                }}>
                  View product <ExternalLink size={11} />
                </Link>
              </div>
            ) : (
              <p style={{ fontSize: 12, color: t.textFaint, margin: 0 }}>
                No product linked to this report.
              </p>
            )}
          </Card>

          <Card title="Reporter">
            {reporter ? (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                  {reporter.avatar_url ? (
                    <img
                      src={reporter.avatar_url} alt="avatar"
                      style={{ width: 36, height: 36, borderRadius: 50, objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{
                      width: 36, height: 36, borderRadius: 50,
                      background: t.cardMuted,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <User size={16} color={t.textFaint} />
                    </div>
                  )}
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: t.text, margin: 0 }}>
                      {reporter.full_name || reporter.username || 'Anonymous'}
                    </p>
                    {reporter.username && reporter.full_name && (
                      <p style={{ fontSize: 11, color: t.textFaint, margin: 0 }}>@{reporter.username}</p>
                    )}
                  </div>
                </div>
                {reporter.trust_score !== null && (
                  <div style={{ fontSize: 11, color: t.textFaint }}>
                    Trust Score: <strong style={{ color: t.text }}>{reporter.trust_score}</strong>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: 12, color: t.textFaint, margin: 0 }}>
                Reporter information unavailable.
              </p>
            )}
          </Card>

          <Card title="Timeline">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <InfoRow icon={<Clock size={12} color={t.textFaint} />} label="Submitted">
                {formatRelativeTime(report.created_at)}
              </InfoRow>
              <InfoRow icon={<Clock size={12} color={t.textFaint} />} label="Updated">
                {formatRelativeTime(report.updated_at)}
              </InfoRow>
            </div>
          </Card>

        </div>
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: t.card, borderRadius: 16,
      border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
      padding: '16px 18px',
    }}>
      <p style={{
        fontSize: 11, fontWeight: 700, color: t.textFaint,
        textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 12px',
      }}>
        {title}
      </p>
      {children}
    </div>
  )
}

function InfoRow({ icon, label, children }: {
  icon: React.ReactNode; label: string; children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
      <span style={{ flexShrink: 0, marginTop: 1 }}>{icon}</span>
      <span style={{ color: t.textFaint, flexShrink: 0, minWidth: 70 }}>{label}</span>
      <span style={{ color: t.textBody, wordBreak: 'break-word' }}>{children}</span>
    </div>
  )
}

function Badge({ bg, color, border, children }: {
  bg: string; color: string; border: string; children: React.ReactNode
}) {
  return (
    <span style={{
      fontSize: 11, fontWeight: 700, padding: '4px 12px',
      borderRadius: 100, background: bg, color,
      border: `1px solid ${border}`, textTransform: 'capitalize',
    }}>
      {children}
    </span>
  )
}