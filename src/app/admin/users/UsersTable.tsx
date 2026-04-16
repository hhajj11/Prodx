'use client'
// FILE: src/app/admin/users/UsersTable.tsx
//
// UPDATED:
//  • AdminUserRow now carries allergies, diets, ethical_priorities,
//    has_notes, notes_preview.
//  • New "Profile Preview" column surfaces allergy tags + notes badge.
//  • Each user row is clickable → /admin/users/[id] for the full detail view.
//  • Stops propagation on the action menu so clicks don't navigate.

import { useState, useTransition, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Search, Shield, ShieldOff, User, ChevronDown,
  CheckCircle2, MapPin, Calendar, Scan,
  Heart, Clock, Filter, Loader2, AlertCircle,
  ChevronLeft, ChevronRight, StickyNote, AlertTriangle,
} from 'lucide-react'
import { promoteUser, demoteUser } from './actions'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface AdminUserRow {
  id: string
  email: string
  full_name: string | null
  country: string | null
  country_code: string | null
  age: number | null
  interests: string[] | null
  health_completed: boolean
  profile_pct: number
  admin_role: string | null
  scan_count: number
  favourite_count: number
  last_activity: string | null
  joined_at: string

  // Data-alignment fields
  allergies: string[]
  diets: string[]
  ethical_priorities: string[]
  has_notes: boolean
  notes_preview: string | null
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const ROLE_STYLES: Record<string, { bg: string; text: string; border: string; label: string }> = {
  super_admin: { bg: 'rgba(124,58,237,.08)', text: '#7C3AED', border: 'rgba(124,58,237,.2)', label: 'Super Admin' },
  admin:       { bg: 'rgba(59,130,246,.08)', text: '#2563EB', border: 'rgba(59,130,246,.2)', label: 'Admin' },
  moderator:   { bg: 'rgba(16,185,129,.08)', text: '#059669', border: 'rgba(16,185,129,.2)', label: 'Moderator' },
}

function RoleBadge({ role }: { role: string | null }) {
  if (!role) return (
    <span style={{ fontSize: 11, fontWeight: 600, color: '#9a8f82',
      background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)',
      padding: '3px 8px', borderRadius: 100 }}>
      User
    </span>
  )
  const s = ROLE_STYLES[role] ?? ROLE_STYLES.admin
  return (
    <span style={{ fontSize: 11, fontWeight: 700, color: s.text,
      background: s.bg, border: `1px solid ${s.border}`,
      padding: '3px 8px', borderRadius: 100,
      display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <Shield size={9} /> {s.label}
    </span>
  )
}

function ProfileBar({ pct }: { pct: number }) {
  const color = pct === 100 ? '#1A6B3C' : pct >= 60 ? '#C17B2F' : '#C43B3B'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <div style={{ width: 56, height: 4, borderRadius: 100,
        background: 'rgba(0,0,0,.07)', overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color,
          borderRadius: 100, transition: 'width .4s' }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 700, color,
        minWidth: 28, textAlign: 'right' }}>{pct}%</span>
    </div>
  )
}

function Initials({ name, email }: { name: string | null; email: string }) {
  const text = name ?? email
  const parts = text.split(/[\s@]+/)
  const initials = parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : text.slice(0, 2).toUpperCase()
  const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#EF4444']
  const idx = text.charCodeAt(0) % colors.length
  return (
    <div style={{
      width: 36, height: 36, borderRadius: '50%',
      background: colors[idx], flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <span style={{ color: 'white', fontWeight: 800, fontSize: 13, letterSpacing: '-0.3px' }}>
        {initials}
      </span>
    </div>
  )
}

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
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

// ─────────────────────────────────────────────────────────────
// Profile Preview cell — allergies + notes indicator
// ─────────────────────────────────────────────────────────────

function ProfilePreview({ user }: { user: AdminUserRow }) {
  const hasAny = user.allergies.length > 0 || user.diets.length > 0 || user.has_notes

  if (!hasAny) {
    return <span style={{ fontSize: 12, color: '#c9c2b8' }}>No preferences</span>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 180 }}>
      {user.allergies.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'center' }}>
          <AlertTriangle size={9} color="#C43B3B" />
          {user.allergies.slice(0, 3).map(a => (
            <span key={a} style={{
              fontSize: 9.5, fontWeight: 700, padding: '2px 6px',
              borderRadius: 100, background: 'rgba(196,59,59,.06)',
              color: '#C43B3B', border: '1px solid rgba(196,59,59,.15)',
              whiteSpace: 'nowrap', textTransform: 'capitalize',
            }}>{a}</span>
          ))}
          {user.allergies.length > 3 && (
            <span style={{ fontSize: 9.5, color: '#C43B3B', fontWeight: 700 }}>
              +{user.allergies.length - 3}
            </span>
          )}
        </div>
      )}

      {user.diets.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {user.diets.slice(0, 2).map(d => (
            <span key={d} style={{
              fontSize: 9.5, fontWeight: 600, padding: '2px 6px',
              borderRadius: 100, background: 'rgba(26,107,60,.06)',
              color: '#1A6B3C', border: '1px solid rgba(26,107,60,.15)',
              whiteSpace: 'nowrap', textTransform: 'capitalize',
            }}>{d}</span>
          ))}
          {user.diets.length > 2 && (
            <span style={{ fontSize: 9.5, color: '#1A6B3C', fontWeight: 700 }}>
              +{user.diets.length - 2}
            </span>
          )}
        </div>
      )}

      {user.has_notes && (
        <div title={user.notes_preview ?? ''} style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 10, fontWeight: 700,
          color: '#C17B2F', background: 'rgba(193,123,47,.08)',
          padding: '2px 7px', borderRadius: 100,
          border: '1px solid rgba(193,123,47,.2)',
          width: 'fit-content',
        }}>
          <StickyNote size={9} /> Notes available
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Action dropdown (per-row) — unchanged behavior, stops bubbling
// ─────────────────────────────────────────────────────────────

function ActionMenu({ user, currentAdminId }: { user: AdminUserRow; currentAdminId: string }) {
  const [open,       setOpen]   = useState(false)
  const [confirming, setConf]   = useState<'promote' | 'demote' | null>(null)
  const [roleTarget, setRole]   = useState<'admin' | 'moderator'>('admin')
  const [feedback,   setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const [pending,    startT]    = useTransition()

  const isSelf = user.id === currentAdminId

  function reset() { setOpen(false); setConf(null); setFeedback(null) }

  async function doPromote() {
    startT(async () => {
      const res = await promoteUser(user.id, roleTarget)
      setFeedback({ ok: res.success, msg: res.error ?? `Promoted to ${roleTarget}` })
      if (res.success) setTimeout(reset, 1800)
    })
  }

  async function doDemote() {
    startT(async () => {
      const res = await demoteUser(user.id)
      setFeedback({ ok: res.success, msg: res.error ?? 'Admin role removed' })
      if (res.success) setTimeout(reset, 1800)
    })
  }

  return (
    <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
      <button
        onClick={e => { e.stopPropagation(); setOpen(o => !o); setConf(null); setFeedback(null) }}
        style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '6px 12px', borderRadius: 8,
          background: open ? 'rgba(0,0,0,.06)' : 'white',
          border: '1.5px solid rgba(0,0,0,.1)',
          fontSize: 12, fontWeight: 600, color: '#4a4540',
          cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
        }}
      >
        Actions <ChevronDown size={12} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={reset} />

          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            width: 220, background: 'white', borderRadius: 14,
            border: '1px solid rgba(0,0,0,.09)',
            boxShadow: '0 16px 40px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.06)',
            padding: 8, zIndex: 50,
            fontFamily: "'DM Sans', system-ui, sans-serif",
          }}>
            {feedback && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '8px 10px', borderRadius: 8, marginBottom: 6,
                background: feedback.ok ? 'rgba(26,107,60,.06)' : 'rgba(196,59,59,.06)',
                border: `1px solid ${feedback.ok ? 'rgba(26,107,60,.15)' : 'rgba(196,59,59,.15)'}`,
                fontSize: 12, fontWeight: 600,
                color: feedback.ok ? '#1A6B3C' : '#C43B3B',
              }}>
                {feedback.ok
                  ? <CheckCircle2 size={13} color="#1A6B3C" />
                  : <AlertCircle size={13} color="#C43B3B" />}
                {feedback.msg}
              </div>
            )}

            {confirming === 'promote' && !feedback && (
              <div style={{ padding: '10px 10px 8px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0D0D0D', marginBottom: 8 }}>
                  Promote to:
                </div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                  {(['admin', 'moderator'] as const).map(r => (
                    <button key={r} onClick={() => setRole(r)}
                      style={{
                        flex: 1, padding: '5px 0', borderRadius: 7, fontSize: 11,
                        fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                        background: roleTarget === r ? '#0D0D0D' : 'white',
                        color: roleTarget === r ? 'white' : '#4a4540',
                        border: `1.5px solid ${roleTarget === r ? '#0D0D0D' : 'rgba(0,0,0,.1)'}`,
                        textTransform: 'capitalize', transition: 'all .15s',
                      }}>
                      {r}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => setConf(null)}
                    style={{ flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 11,
                      fontWeight: 600, background: 'white',
                      border: '1px solid rgba(0,0,0,.1)',
                      color: '#6b6059', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Cancel
                  </button>
                  <button onClick={doPromote} disabled={pending}
                    style={{ flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 11,
                      fontWeight: 700, background: '#0D0D0D',
                      border: 'none', color: 'white',
                      cursor: pending ? 'default' : 'pointer',
                      opacity: pending ? 0.6 : 1,
                      fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    {pending ? <Loader2 size={11} style={{ animation: 'spin .8s linear infinite' }} /> : null}
                    Confirm
                  </button>
                </div>
              </div>
            )}

            {confirming === 'demote' && !feedback && (
              <div style={{ padding: '10px 10px 8px' }}>
                <div style={{ fontSize: 12, color: '#6b6059', marginBottom: 10, lineHeight: 1.5 }}>
                  Remove admin role from <strong style={{ color: '#0D0D0D' }}>
                    {user.full_name ?? user.email.split('@')[0]}
                  </strong>?
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => setConf(null)}
                    style={{ flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 11,
                      fontWeight: 600, background: 'white',
                      border: '1px solid rgba(0,0,0,.1)',
                      color: '#6b6059', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Cancel
                  </button>
                  <button onClick={doDemote} disabled={pending}
                    style={{ flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 11,
                      fontWeight: 700, background: '#B83232',
                      border: 'none', color: 'white',
                      cursor: pending ? 'default' : 'pointer',
                      opacity: pending ? 0.6 : 1, fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    {pending ? <Loader2 size={11} style={{ animation: 'spin .8s linear infinite' }} /> : null}
                    Remove
                  </button>
                </div>
              </div>
            )}

            {!confirming && !feedback && (
              <>
                <Link href={`/admin/users/${user.id}`}
                  style={{ ...menuItemStyle, textDecoration: 'none', display: 'flex' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.04)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                  <User size={13} color="#4a4540" /> View full profile
                </Link>

                {!user.admin_role && (
                  <button
                    onClick={() => setConf('promote')}
                    style={menuItemStyle}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,.05)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <Shield size={13} color="#2563EB" /> Promote to Admin
                  </button>
                )}

                {user.admin_role && !isSelf && (
                  <button
                    onClick={() => setConf('demote')}
                    style={menuItemStyle}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(184,50,50,.05)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <ShieldOff size={13} color="#B83232" />
                    <span style={{ color: '#B83232' }}>Remove Admin Role</span>
                  </button>
                )}

                {isSelf && (
                  <div style={{ padding: '8px 10px', fontSize: 11, color: '#9a8f82' }}>
                    You cannot modify your own role.
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

const menuItemStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 9,
  width: '100%', padding: '9px 10px', borderRadius: 9,
  fontSize: 13, fontWeight: 600, color: '#0D0D0D',
  background: 'transparent', border: 'none',
  cursor: 'pointer', fontFamily: 'inherit',
  textAlign: 'left', transition: 'background .12s',
}

// ─────────────────────────────────────────────────────────────
// Stat cards
// ─────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: {
  label: string; value: string | number; sub?: string; color?: string
}) {
  return (
    <div style={{
      background: 'white', borderRadius: 16,
      border: '1px solid rgba(0,0,0,.07)',
      padding: '18px 22px',
      boxShadow: '0 1px 3px rgba(0,0,0,.04)',
    }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#9a8f82',
        textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, color: color ?? '#0D0D0D',
        letterSpacing: '-1px', lineHeight: 1 }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: '#9a8f82', marginTop: 4 }}>{sub}</div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Main table component
// ─────────────────────────────────────────────────────────────

const PAGE_SIZE = 25

export default function UsersTable({
  users,
  currentAdminId,
}: {
  users: AdminUserRow[]
  currentAdminId: string
}) {
  const router = useRouter()
  const [query,      setQuery]  = useState('')
  const [roleFilter, setRole]   = useState<'all' | 'admin' | 'user'>('all')
  const [page,       setPage]   = useState(1)

  const filtered = useMemo(() => {
    let rows = users
    if (roleFilter === 'admin') rows = rows.filter(u => !!u.admin_role)
    if (roleFilter === 'user')  rows = rows.filter(u => !u.admin_role)
    if (query.trim()) {
      const q = query.toLowerCase()
      rows = rows.filter(u =>
        u.email.toLowerCase().includes(q) ||
        (u.full_name ?? '').toLowerCase().includes(q) ||
        (u.country ?? '').toLowerCase().includes(q),
      )
    }
    return rows
  }, [users, query, roleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages)
  const paginated  = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleQuery = (v: string) => { setQuery(v); setPage(1) }
  const handleRole  = (v: typeof roleFilter) => { setRole(v); setPage(1) }

  const adminCount    = users.filter(u => !!u.admin_role).length
  const completedPct  = users.length
    ? Math.round((users.filter(u => u.health_completed).length / users.length) * 100)
    : 0
  const recentlyActive = users.filter(u => {
    if (!u.last_activity) return false
    return Date.now() - new Date(u.last_activity).getTime() < 7 * 24 * 60 * 60 * 1000
  }).length

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@keyframes spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }`}</style>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        <StatCard label="Total Users"     value={users.length}    sub="all time" />
        <StatCard label="Admins"          value={adminCount}      sub="with elevated roles" color="#7C3AED" />
        <StatCard label="Active (7d)"     value={recentlyActive}  sub="had activity" color="#2563EB" />
        <StatCard label="Profile completion" value={`${completedPct}%`} sub="health profile done" color="#1A6B3C" />
      </div>

      {/* Search + filter bar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} color="#9a8f82" style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={query}
            onChange={e => handleQuery(e.target.value)}
            placeholder="Search by name, email, or country…"
            style={{
              width: '100%', padding: '10px 14px 10px 36px',
              borderRadius: 12, border: '1.5px solid rgba(0,0,0,.1)',
              fontSize: 13, color: '#0D0D0D',
              background: 'white', fontFamily: 'inherit',
              outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <Filter size={13} color="#9a8f82" />
          {(['all', 'admin', 'user'] as const).map(r => (
            <button key={r} onClick={() => handleRole(r)}
              style={{
                padding: '8px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600,
                cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
                background: roleFilter === r ? '#0D0D0D' : 'white',
                color: roleFilter === r ? 'white' : '#6b6059',
                border: `1.5px solid ${roleFilter === r ? '#0D0D0D' : 'rgba(0,0,0,.1)'}`,
                textTransform: 'capitalize',
              }}>
              {r === 'all' ? `All (${users.length})` : r === 'admin' ? `Admins (${adminCount})` : `Users (${users.length - adminCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{
        background: 'white', borderRadius: 18,
        border: '1px solid rgba(0,0,0,.07)',
        boxShadow: '0 1px 4px rgba(0,0,0,.04)',
        overflow: 'hidden',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fafaf9', borderBottom: '1px solid rgba(0,0,0,.07)' }}>
                {['User', 'Role', 'Location & Age', 'Profile', 'Preview', 'Activity', 'Joined', 'Actions'].map(h => (
                  <th key={h} style={{
                    padding: '13px 18px', textAlign: 'left',
                    fontSize: 10.5, fontWeight: 700, color: '#9a8f82',
                    textTransform: 'uppercase', letterSpacing: '.07em',
                    whiteSpace: 'nowrap',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((user, i) => (
                <tr key={user.id}
                  onClick={() => router.push(`/admin/users/${user.id}`)}
                  style={{
                    borderBottom: i < paginated.length - 1 ? '1px solid rgba(0,0,0,.05)' : 'none',
                    transition: 'background .12s',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#fafaf9' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'transparent' }}
                >
                  {/* User */}
                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <Initials name={user.full_name} email={user.email} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0D0D0D',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180 }}>
                          {user.full_name ?? <span style={{ color: '#9a8f82', fontWeight: 500 }}>No name set</span>}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#9a8f82', marginTop: 1,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180 }}>
                          {user.email}
                        </div>
                        <code style={{ fontSize: 9.5, color: '#c9c2b8',
                          background: 'rgba(0,0,0,.04)', padding: '1px 5px', borderRadius: 4, marginTop: 2, display: 'inline-block' }}>
                          {user.id.slice(0, 8)}…
                        </code>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <RoleBadge role={user.admin_role} />
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {user.country ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5,
                          fontSize: 12.5, fontWeight: 600, color: '#0D0D0D' }}>
                          <MapPin size={11} color="#9a8f82" />
                          {user.country_code && (
                            <img
                              src={`https://flagcdn.com/16x12/${user.country_code.toLowerCase()}.png`}
                              alt=""
                              style={{ width: 16, height: 12, borderRadius: 2, flexShrink: 0 }}
                              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          )}
                          {user.country}
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: '#c9c2b8' }}>No location</span>
                      )}
                      {user.age != null && (
                        <span style={{ fontSize: 11, color: '#9a8f82' }}>{user.age} years old</span>
                      )}
                    </div>
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <ProfileBar pct={user.profile_pct} />
                      <span style={{ fontSize: 10.5, color: user.health_completed ? '#1A6B3C' : '#9a8f82', fontWeight: 600 }}>
                        {user.health_completed ? '✓ Complete' : 'Incomplete'}
                      </span>
                    </div>
                  </td>

                  {/* NEW: preview column */}
                  <td style={{ padding: '14px 18px' }}>
                    <ProfilePreview user={user} />
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4,
                          fontSize: 12, fontWeight: 600, color: '#0D0D0D' }}>
                          <Scan size={11} color="#9a8f82" /> {user.scan_count}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4,
                          fontSize: 12, fontWeight: 600, color: '#0D0D0D' }}>
                          <Heart size={11} color="#9a8f82" /> {user.favourite_count}
                        </span>
                      </div>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 11, color: '#9a8f82' }}>
                        <Clock size={10} /> {timeAgo(user.last_activity)}
                      </span>
                    </div>
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5,
                      fontSize: 12, color: '#6b6059', whiteSpace: 'nowrap' }}>
                      <Calendar size={11} color="#9a8f82" />
                      {formatDate(user.joined_at)}
                    </div>
                  </td>

                  <td style={{ padding: '14px 18px' }}>
                    <ActionMenu user={user} currentAdminId={currentAdminId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {paginated.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 24px' }}>
            <User size={40} color="#e8e3db" style={{ margin: '0 auto 14px' }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0D0D0D', marginBottom: 6 }}>
              No users found
            </div>
            <div style={{ fontSize: 13, color: '#9a8f82' }}>
              {query ? 'Try a different search term.' : 'Users will appear here once they register.'}
            </div>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px', borderTop: '1px solid rgba(0,0,0,.06)',
            background: '#fafaf9',
          }}>
            <span style={{ fontSize: 12, color: '#9a8f82' }}>
              Showing {((safePage - 1) * PAGE_SIZE) + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                style={{
                  width: 32, height: 32, borderRadius: 9,
                  background: 'white', border: '1.5px solid rgba(0,0,0,.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: safePage <= 1 ? 'default' : 'pointer',
                  opacity: safePage <= 1 ? 0.35 : 1, transition: 'all .15s',
                }}
              >
                <ChevronLeft size={14} color="#4a4540" />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  const p = totalPages <= 7 ? i + 1
                    : safePage <= 4 ? i + 1
                    : safePage >= totalPages - 3 ? totalPages - 6 + i
                    : safePage - 3 + i
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      style={{
                        minWidth: 32, height: 32, borderRadius: 9,
                        background: p === safePage ? '#0D0D0D' : 'white',
                        border: `1.5px solid ${p === safePage ? '#0D0D0D' : 'rgba(0,0,0,.1)'}`,
                        fontSize: 12, fontWeight: p === safePage ? 800 : 600,
                        color: p === safePage ? 'white' : '#4a4540',
                        cursor: 'pointer', transition: 'all .15s', fontFamily: 'inherit',
                      }}>
                      {p}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                style={{
                  width: 32, height: 32, borderRadius: 9,
                  background: 'white', border: '1.5px solid rgba(0,0,0,.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: safePage >= totalPages ? 'default' : 'pointer',
                  opacity: safePage >= totalPages ? 0.35 : 1, transition: 'all .15s',
                }}
              >
                <ChevronRight size={14} color="#4a4540" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}