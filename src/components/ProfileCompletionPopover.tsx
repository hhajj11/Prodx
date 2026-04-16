'use client'
// FILE: src/components/ProfileCompletionPopover.tsx

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, X, ArrowRight, Sparkles } from 'lucide-react'
import type { ProfileCompleteness } from '@/lib/profile-completeness'

const DISMISS_KEY_PREFIX = 'prodx:profile-popover-dismissed:'
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000 // 24 h

/**
 * Returns true if the popover should be shown for this user, i.e. either:
 *   - they have never dismissed it, or
 *   - the 24-hour dismiss window has elapsed.
 */
export function shouldShowPopoverForUser(userId: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = localStorage.getItem(DISMISS_KEY_PREFIX + userId)
    if (!raw) return true
    const ts = Number(raw)
    if (!Number.isFinite(ts)) return true
    return Date.now() - ts > DISMISS_TTL_MS
  } catch {
    return true
  }
}

interface Props {
  open: boolean
  onClose: () => void
  userId: string
  completeness: ProfileCompleteness | null
  anchorRef: React.RefObject<HTMLAnchorElement | null>
}

export default function ProfileCompletionPopover({
  open,
  onClose,
  userId,
  completeness,
  anchorRef,
}: Props) {
  const popoverRef = useRef<HTMLDivElement | null>(null)

  // ── Outside-click to close ───────────────────────────────────
  useEffect(() => {
    if (!open) return
    function handle(e: MouseEvent) {
      const target = e.target as Node
      if (popoverRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open, onClose, anchorRef])

  // ── Escape key to close ──────────────────────────────────────
  useEffect(() => {
    if (!open) return
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [open, onClose])

  // ── Dismiss: write timestamp to localStorage, then close ────
  function handleDismiss() {
    try {
      localStorage.setItem(DISMISS_KEY_PREFIX + userId, String(Date.now()))
    } catch {
      // Ignore quota / private-mode errors
    }
    onClose()
  }

  // Never render if profile is already complete
  if (!completeness || completeness.isComplete) return null

  const { percentage, completedCount, totalCount, sections } = completeness

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0,  scale: 1 }}
          exit={{    opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          style={{
            position: 'absolute',
            top: 'calc(100% + 12px)',
            right: 0,
            width: 340,
            background: 'white',
            borderRadius: 18,
            border: '1px solid rgba(0,0,0,.08)',
            boxShadow: '0 24px 64px rgba(0,0,0,.14), 0 4px 16px rgba(0,0,0,.06)',
            padding: 20,
            zIndex: 100,
            fontFamily: "'DM Sans', system-ui, sans-serif",
          }}
          role="dialog"
          aria-label="Complete your profile"
        >
          {/* ── Header ── */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'linear-gradient(135deg, #C17B2F, #92400e)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Sparkles size={17} color="white" />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0D0D0D', letterSpacing: '-0.2px' }}>
                  Complete your profile
                </div>
                <div style={{ fontSize: 11, color: '#9a8f82', marginTop: 1 }}>
                  {completedCount} of {totalCount} sections done
                </div>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              aria-label="Dismiss"
              style={{
                width: 26, height: 26, borderRadius: 8,
                background: 'rgba(0,0,0,.04)', border: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#888', flexShrink: 0,
                transition: 'all .15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.08)'; e.currentTarget.style.color = '#0D0D0D' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,0,0,.04)'; e.currentTarget.style.color = '#888' }}
            >
              <X size={13} />
            </button>
          </div>

          {/* ── Description ── */}
          <p style={{ fontSize: 12.5, color: '#6b6059', lineHeight: 1.55, margin: '0 0 14px' }}>
            Personalized safety verdicts need a few details about your health, diet, and goals.
          </p>

          {/* ── Progress bar ── */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6059', textTransform: 'uppercase', letterSpacing: '.05em' }}>
                Profile {percentage}% complete
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 100, background: 'rgba(0,0,0,.06)', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
                style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, #C17B2F, #92400e)',
                  borderRadius: 100,
                }}
              />
            </div>
          </div>

          {/* ── Section checklist ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
            {sections.map(section => (
              <div
                key={section.key}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 10px', borderRadius: 10,
                  background: section.complete ? 'rgba(26,107,60,.04)' : 'rgba(0,0,0,.02)',
                }}
              >
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  background: section.complete ? '#1A6B3C' : 'rgba(0,0,0,.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {section.complete
                    ? <Check size={12} color="white" strokeWidth={3} />
                    : <X size={11} color="#888" strokeWidth={2.5} />
                  }
                </div>
                <span style={{
                  fontSize: 13,
                  fontWeight: section.complete ? 600 : 500,
                  color: section.complete ? '#1A6B3C' : '#4a4540',
                }}>
                  {section.label}
                </span>
              </div>
            ))}
          </div>

          {/* ── CTA ── */}
          <Link
            href="/profile/health"
            onClick={onClose}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              width: '100%', padding: '12px 16px', borderRadius: 12,
              background: '#0D0D0D', color: 'white',
              fontSize: 13, fontWeight: 700, textDecoration: 'none',
              transition: 'all .2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,.18)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
          >
            Complete now <ArrowRight size={14} />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}