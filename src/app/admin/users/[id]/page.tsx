// FILE: src/app/admin/users/[id]/page.tsx
//
// FULL USER DETAIL VIEW
// ────────────────────────────────────────────────────────────
// Five sections as requested:
//   1. Profile Info     — name, email, role, demographics
//   2. Health Profile   — allergies, diet, conditions, goals, prefs
//   3. Behavior         — scan summary + most-scanned categories
//   4. Additional Notes — health_notes (formatted, never raw-hidden)
//   5. System Info      — created_at, last_active, profile completion
//
// Every value comes straight from the DB. Nothing is placeholder.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Mail, MapPin, Phone, Calendar, User as UserIcon,
  Shield, AlertTriangle, Leaf, Target, Activity, StickyNote,
  Clock, Scan, Heart, BarChart3, Package, CheckCircle2, XCircle,
  Hash, Globe, Cake,
} from 'lucide-react'
import { adminTheme as t } from '@/lib/admin/theme'
import { computeProfileCompleteness } from '@/lib/profile-completeness'
import type { ProfileForCompleteness } from '@/lib/profile-completeness'

export const dynamic = 'force-dynamic'

interface PageProps { params: Promise<{ id: string }> }

// ── Server helper: fetch everything about one user ────────────
async function getUserDetail(id: string) {
  const supabase = await createServerSupabaseClient()

  const [
    { data: profile },
    { data: prefs },
    { data: adminRole },
    { data: scans },
    { data: favs },
    { data: reports },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', id).maybeSingle(),
    supabase.from('admin_roles').select('role, granted_at').eq('user_id', id).maybeSingle(),
    supabase.from('scan_history').select('id, scanned_at, product_id, trust_score, counterfeit_risk').eq('user_id', id).order('scanned_at', { ascending: false }).limit(500),
    supabase.from('favourites').select('id, created_at, product_id').eq('user_id', id),
    supabase.from('counterfeit_reports').select('id, title, status, severity, created_at').eq('reporter_id', id).order('created_at', { ascending: false }).limit(20),
  ])

  if (!profile) return null

  // Fetch product details for top scans → compute top category
  const productIds = Array.from(new Set(
    (scans ?? []).map(s => s.product_id).filter(Boolean) as string[],
  ))
  const { data: products } = productIds.length
    ? await supabase.from('products').select('id, name, brand, category, barcode, image_url').in('id', productIds)
    : { data: [] as any[] }

  const productMap = new Map((products ?? []).map(p => [p.id, p]))

  // Category aggregation
  const categoryCounts: Record<string, number> = {}
  ;(scans ?? []).forEach(s => {
    const p = s.product_id ? productMap.get(s.product_id) : null
    const cat = p?.category ?? 'Uncategorized'
    categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1
  })
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  // Recent scans with product info
  const recentScans = (scans ?? []).slice(0, 10).map(s => ({
    ...s,
    product: s.product_id ? productMap.get(s.product_id) : null,
  }))

  return {
    profile,
    prefs,
    adminRole,
    scansTotal: scans?.length ?? 0,
    favsTotal: favs?.length ?? 0,
    reports: reports ?? [],
    topCategories,
    recentScans,
    lastScanAt: scans?.[0]?.scanned_at ?? null,
    lastFavAt: favs?.[0]?.created_at ?? null,
  }
}

// ─────────────────────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────────────────────

export default async function UserDetailPage({ params }: PageProps) {
  const { id } = await params
  const detail = await getUserDetail(id)
  if (!detail) notFound()

  const { profile, prefs, adminRole, scansTotal, favsTotal, reports, topCategories, recentScans, lastScanAt, lastFavAt } = detail

  const completeness = computeProfileCompleteness(profile as unknown as ProfileForCompleteness)

  // Collect allergies
  const profileAllergies = [
    profile.allergy_gluten    && 'gluten',
    profile.allergy_lactose   && 'lactose',
    profile.allergy_nuts      && 'nuts',
    profile.allergy_eggs      && 'eggs',
    profile.allergy_soy       && 'soy',
    profile.allergy_shellfish && 'shellfish',
  ].filter(Boolean) as string[]
  const allergies = Array.from(new Set([
    ...profileAllergies,
    ...((prefs?.allergens ?? []) as string[]),
  ]))

  const profileDiets = [
    profile.diet_vegan      && 'vegan',
    profile.diet_vegetarian && 'vegetarian',
    profile.diet_halal      && 'halal',
    profile.diet_kosher     && 'kosher',
    profile.diet_keto       && 'keto',
  ].filter(Boolean) as string[]
  const diets = Array.from(new Set([
    ...profileDiets,
    ...((prefs?.dietary_restrictions ?? []) as string[]),
  ]))

  const conditions = [
    profile.has_diabetes      && 'Diabetes',
    profile.has_hypertension  && 'Hypertension',
    profile.has_heart_disease && 'Heart disease',
    profile.is_pregnant       && 'Pregnancy',
  ].filter(Boolean) as string[]

  const goals = [
    profile.goal_weight_loss    && 'Weight loss',
    profile.goal_muscle         && 'Muscle gain',
    profile.goal_heart_health   && 'Heart health',
    profile.goal_diabetes_mgmt  && 'Diabetes management',
    profile.goal_general        && 'General wellness',
  ].filter(Boolean) as string[]

  const displayName = profile.full_name
    ?? (profile.first_name && profile.last_name ? `${profile.first_name} ${profile.last_name}` : profile.first_name)
    ?? 'Unnamed user'

  const email = profile.username ?? profile.phone ?? `user-${profile.id.slice(0, 8)}`

  const lastActivity = lastScanAt && lastFavAt
    ? (new Date(lastScanAt) > new Date(lastFavAt) ? lastScanAt : lastFavAt)
    : lastScanAt ?? lastFavAt ?? null

  return (
    <div style={{ fontFamily: t.font, maxWidth: 1100, margin: '0 auto' }}>
      {/* Back link */}
      <Link href="/admin/users" style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontSize: 13, fontWeight: 600, color: t.textMuted,
        textDecoration: 'none', marginBottom: 18,
      }}>
        <ArrowLeft size={14} /> Back to users
      </Link>

      {/* ── Hero card ───────────────────────────────────── */}
      <div style={{
        background: t.card, borderRadius: t.radius2xl,
        border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
        padding: '28px 32px', marginBottom: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 22, flexWrap: 'wrap' }}>
          <BigAvatar name={displayName} email={email} />
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
              <h1 style={{
                fontSize: 28, fontWeight: 900, color: t.text,
                letterSpacing: '-0.8px', margin: 0,
              }}>
                {displayName}
              </h1>
              {adminRole && <AdminPill role={adminRole.role} />}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 13, color: t.textMuted, marginTop: 8 }}>
              <InfoLine icon={<Mail size={12} />}>{email}</InfoLine>
              {profile.country && <InfoLine icon={<MapPin size={12} />}>{profile.country}</InfoLine>}
              {profile.age != null && <InfoLine icon={<Cake size={12} />}>{profile.age} years</InfoLine>}
              {profile.phone && <InfoLine icon={<Phone size={12} />}>{profile.phone}</InfoLine>}
            </div>
          </div>

          {/* Completion ring */}
          <CompletionRing pct={completeness.percentage} complete={completeness.isComplete} />
        </div>
      </div>

      {/* ── Stat strip ──────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        <MiniStat icon={<Scan size={14} />} label="Total scans" value={scansTotal} />
        <MiniStat icon={<Heart size={14} />} label="Favourites" value={favsTotal} />
        <MiniStat icon={<AlertTriangle size={14} />} label="Reports filed" value={reports.length} />
        <MiniStat icon={<Clock size={14} />} label="Last active" value={lastActivity ? timeAgo(lastActivity) : 'Never'} small />
      </div>

      {/* ── Two-column grid ─────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>

        {/* 1. Profile Info */}
        <Section title="Profile Information" icon={<UserIcon size={15} />}>
          <FieldRow label="Full name"   value={displayName} />
          <FieldRow label="Username"    value={profile.username ?? '—'} />
          <FieldRow label="Email"       value={email} />
          <FieldRow label="Phone"       value={profile.phone ?? '—'} />
          <FieldRow label="Gender"      value={profile.gender ?? '—'} />
          <FieldRow label="Date of birth" value={profile.dob ? formatDate(profile.dob) : '—'} />
          <FieldRow label="City"        value={profile.city ?? '—'} />
          <FieldRow label="Country"     value={profile.country ?? '—'} />
          <FieldRow label="Admin role"  value={adminRole?.role ?? 'User'} />
          <FieldRow label="Newsletter"  value={profile.newsletter ? 'Subscribed' : 'Not subscribed'} />
        </Section>

        {/* 2. Health Profile */}
        <Section title="Health Profile" icon={<Activity size={15} />}>
          <TagGroup
            icon={<AlertTriangle size={12} color={t.danger} />}
            label="Allergies"
            tags={allergies}
            tone="danger"
            emptyText={profile.allergy_none ? 'None (confirmed)' : 'Not specified'}
          />
          <TagGroup
            icon={<Leaf size={12} color={t.success} />}
            label="Dietary preferences"
            tags={diets}
            tone="success"
            emptyText={profile.diet_none ? 'None (confirmed)' : 'Not specified'}
          />
          <TagGroup
            icon={<Activity size={12} color={t.info} />}
            label="Conditions"
            tags={conditions}
            tone="info"
            emptyText={profile.health_none ? 'None (confirmed)' : 'Not specified'}
          />
          <TagGroup
            icon={<Target size={12} color={t.purple} />}
            label="Health goals"
            tags={goals}
            tone="purple"
            emptyText={profile.goal_none ? 'None (confirmed)' : 'Not specified'}
          />
          {prefs?.ethical_priorities && prefs.ethical_priorities.length > 0 && (
            <TagGroup
              icon={<Globe size={12} color={t.warning} />}
              label="Ethical priorities"
              tags={prefs.ethical_priorities as string[]}
              tone="warning"
              emptyText="None"
            />
          )}
          {profile.interests && profile.interests.length > 0 && (
            <TagGroup
              icon={<Hash size={12} color={t.textMuted} />}
              label="Interests"
              tags={profile.interests}
              tone="neutral"
              emptyText="None"
            />
          )}
        </Section>

        {/* 3. Behavior */}
        <Section title="Behavior & Activity" icon={<BarChart3 size={15} />}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: t.textFaint,
              textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 8 }}>
              Most scanned categories
            </div>
            {topCategories.length === 0 ? (
              <EmptyLine text="No scan data yet" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {topCategories.map(([cat, count]) => {
                  const pct = Math.round((count / topCategories[0][1]) * 100)
                  return (
                    <div key={cat}>
                      <div style={{ display: 'flex', justifyContent: 'space-between',
                        fontSize: 12, color: t.text, fontWeight: 600, marginBottom: 3 }}>
                        <span>{cat}</span>
                        <span style={{ color: t.textFaint }}>{count}</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 100,
                        background: 'rgba(0,0,0,.06)', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%',
                          background: t.text, borderRadius: 100 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, color: t.textFaint,
            textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 8 }}>
            Recent scans
          </div>
          {recentScans.length === 0 ? (
            <EmptyLine text="No scans yet" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {recentScans.slice(0, 5).map(s => (
                <div key={s.id} style={{
                  display: 'flex', alignItems: 'center', gap: 9,
                  padding: '7px 10px', borderRadius: 10,
                  background: t.cardMuted, border: `1px solid ${t.borderSoft}`,
                }}>
                  <Package size={12} color={t.textFaint} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: t.text,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.product?.name ?? <span style={{ color: t.textFaint }}>Unknown product</span>}
                    </div>
                    <div style={{ fontSize: 10, color: t.textFaint }}>
                      {timeAgo(s.scanned_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* 4. Additional Notes — always visible even if empty */}
        <Section title="Additional Notes" icon={<StickyNote size={15} />} highlight>
          {profile.health_notes && profile.health_notes.trim().length > 0 ? (
            <div style={{
              background: t.cardWarm,
              border: `1px solid ${t.warningBorder}`,
              borderRadius: 12,
              padding: '14px 16px',
              fontSize: 13.5,
              lineHeight: 1.65,
              color: t.textBody,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}>
              {profile.health_notes}
            </div>
          ) : (
            <div style={{
              padding: '18px', borderRadius: 12,
              background: t.cardMuted, border: `1px dashed ${t.borderStrong}`,
              textAlign: 'center', fontSize: 12.5, color: t.textFaint,
            }}>
              No notes provided by this user.
            </div>
          )}
        </Section>
      </div>

      {/* ── 5. System Info (full-width) ─────────────────── */}
      <div style={{ marginTop: 18 }}>
        <Section title="System Information" icon={<Shield size={15} />}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
            <SysField label="User ID"    value={profile.id} mono />
            <SysField label="Created"    value={formatDateTime(profile.created_at)} />
            <SysField label="Last updated" value={profile.updated_at ? formatDateTime(profile.updated_at) : '—'} />
            <SysField label="Last active" value={lastActivity ? formatDateTime(lastActivity) : 'Never'} />
            <SysField label="Health completed" value={profile.health_completed ? 'Yes' : 'No'}
              valueColor={profile.health_completed ? t.success : t.textFaint} />
            <SysField label="Completion %" value={`${completeness.percentage}%`}
              valueColor={completeness.isComplete ? t.success : t.warning} />
            <SysField label="Completed at"
              value={profile.profile_completed_at ? formatDateTime(profile.profile_completed_at) : '—'} />
            <SysField label="Trust score" value={profile.trust_score ?? 0} />
          </div>
        </Section>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Building blocks
// ─────────────────────────────────────────────────────────────

function Section({
  title, icon, children, highlight = false,
}: {
  title: string; icon: React.ReactNode; children: React.ReactNode; highlight?: boolean
}) {
  return (
    <div style={{
      background: highlight ? t.cardWarm : t.card,
      borderRadius: t.radiusXl,
      border: `1px solid ${highlight ? t.warningBorder : t.border}`,
      boxShadow: t.shadowSm,
      padding: '20px 22px',
    }}>
      <h2 style={{
        display: 'flex', alignItems: 'center', gap: 8,
        fontSize: 13, fontWeight: 800, color: t.text,
        textTransform: 'uppercase', letterSpacing: '.06em',
        margin: '0 0 16px', paddingBottom: 12,
        borderBottom: `1px solid ${t.borderSoft}`,
      }}>
        {icon} {title}
      </h2>
      {children}
    </div>
  )
}

function FieldRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '7px 0',
      borderBottom: `1px solid ${t.borderSoft}`,
      fontSize: 13,
    }}>
      <span style={{ color: t.textFaint, fontWeight: 600 }}>{label}</span>
      <span style={{ color: t.text, fontWeight: 600, textAlign: 'right', maxWidth: '60%',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value || '—'}
      </span>
    </div>
  )
}

function SysField({ label, value, mono = false, valueColor }: {
  label: string; value: React.ReactNode; mono?: boolean; valueColor?: string
}) {
  return (
    <div>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: t.textFaint,
        textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{
        fontSize: mono ? 11 : 13, fontWeight: 600,
        color: valueColor ?? t.text,
        fontFamily: mono ? 'ui-monospace, monospace' : 'inherit',
        wordBreak: 'break-all',
      }}>
        {value}
      </div>
    </div>
  )
}

const TAG_TONES = {
  danger:  { bg: 'rgba(196,59,59,.06)',  text: '#C43B3B', border: 'rgba(196,59,59,.2)' },
  success: { bg: 'rgba(26,107,60,.06)',  text: '#1A6B3C', border: 'rgba(26,107,60,.2)' },
  info:    { bg: 'rgba(37,99,235,.06)',  text: '#2563EB', border: 'rgba(37,99,235,.2)' },
  purple:  { bg: 'rgba(124,58,237,.06)', text: '#7C3AED', border: 'rgba(124,58,237,.2)' },
  warning: { bg: 'rgba(193,123,47,.06)', text: '#C17B2F', border: 'rgba(193,123,47,.2)' },
  neutral: { bg: 'rgba(0,0,0,.04)',      text: '#4a4540', border: 'rgba(0,0,0,.08)' },
} as const

function TagGroup({
  icon, label, tags, tone, emptyText,
}: {
  icon: React.ReactNode
  label: string
  tags: string[]
  tone: keyof typeof TAG_TONES
  emptyText: string
}) {
  const style = TAG_TONES[tone]
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 5,
        fontSize: 11, fontWeight: 700, color: t.textFaint,
        textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6,
      }}>
        {icon} {label}
      </div>
      {tags.length === 0 ? (
        <span style={{ fontSize: 12, color: t.textGhost, fontStyle: 'italic' }}>{emptyText}</span>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {tags.map(tag => (
            <span key={tag} style={{
              fontSize: 11, fontWeight: 700, padding: '3px 9px',
              borderRadius: 100,
              background: style.bg, color: style.text,
              border: `1px solid ${style.border}`,
              textTransform: 'capitalize',
            }}>
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function MiniStat({ icon, label, value, small }: {
  icon: React.ReactNode; label: string; value: string | number; small?: boolean
}) {
  return (
    <div style={{
      background: t.card, borderRadius: t.radiusLg,
      border: `1px solid ${t.border}`, padding: '14px 18px',
      boxShadow: t.shadowSm,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6,
        fontSize: 10.5, fontWeight: 700, color: t.textFaint,
        textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
        {icon} {label}
      </div>
      <div style={{ fontSize: small ? 15 : 22, fontWeight: 900, color: t.text, letterSpacing: '-0.5px' }}>
        {value}
      </div>
    </div>
  )
}

function InfoLine({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
      {icon} {children}
    </span>
  )
}

function EmptyLine({ text }: { text: string }) {
  return (
    <div style={{ fontSize: 12, color: t.textGhost, fontStyle: 'italic', padding: '6px 0' }}>
      {text}
    </div>
  )
}

function BigAvatar({ name, email }: { name: string; email: string }) {
  const text = name ?? email
  const parts = text.split(/[\s@]+/)
  const initials = parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : text.slice(0, 2).toUpperCase()
  const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#EF4444']
  const idx = text.charCodeAt(0) % colors.length
  return (
    <div style={{
      width: 72, height: 72, borderRadius: '50%',
      background: colors[idx], flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: '0 4px 12px rgba(0,0,0,.08)',
    }}>
      <span style={{ color: 'white', fontWeight: 900, fontSize: 26, letterSpacing: '-1px' }}>
        {initials}
      </span>
    </div>
  )
}

function AdminPill({ role }: { role: string }) {
  const styles: Record<string, { bg: string; text: string; border: string }> = {
    super_admin: { bg: t.purpleBg, text: t.purple, border: t.purpleBorder },
    admin:       { bg: t.infoBg,   text: t.info,   border: t.infoBorder },
    moderator:   { bg: t.successBg, text: t.success, border: t.successBorder },
  }
  const s = styles[role] ?? styles.admin
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontSize: 11, fontWeight: 800,
      padding: '4px 11px', borderRadius: 100,
      background: s.bg, color: s.text,
      border: `1px solid ${s.border}`,
      textTransform: 'capitalize',
    }}>
      <Shield size={10} /> {role.replace('_', ' ')}
    </span>
  )
}

function CompletionRing({ pct, complete }: { pct: number; complete: boolean }) {
  const size = 80
  const stroke = 7
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const color = complete ? t.success : pct >= 60 ? t.warning : t.danger

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="rgba(0,0,0,.07)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ fontSize: 18, fontWeight: 900, color, letterSpacing: '-0.5px' }}>
          {pct}%
        </div>
        <div style={{ fontSize: 9, fontWeight: 700, color: t.textFaint,
          textTransform: 'uppercase', letterSpacing: '.05em' }}>
          profile
        </div>
      </div>
    </div>
  )
}

// ── Formatters ────────────────────────────────────────────────
function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
function formatDateTime(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}
function timeAgo(d: string | null) {
  if (!d) return 'Never'
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 2)   return 'Just now'
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7)   return `${days}d ago`
  return formatDate(d)
}