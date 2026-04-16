// FILE: src/lib/admin/theme.ts
//
// Shared creamy-premium design tokens for the admin surface.
// Keep in sync with UsersTable.tsx (source of truth for the visual language).

export const adminTheme = {
  // ── Base surfaces ───────────────────────────────────
  bg:          '#F5F1EA',   // page background
  card:        '#FFFFFF',   // primary card
  cardMuted:   '#FAFAF9',   // subtle row / table header
  cardWarm:    '#FBF7F0',   // warm variant for highlight cards

  // ── Borders ────────────────────────────────────────
  border:      'rgba(0,0,0,.07)',
  borderStrong:'rgba(0,0,0,.1)',
  borderSoft:  'rgba(0,0,0,.05)',

  // ── Text ───────────────────────────────────────────
  text:        '#0D0D0D',
  textBody:    '#4a4540',
  textMuted:   '#6b6059',
  textFaint:   '#9a8f82',
  textGhost:   '#c9c2b8',

  // ── Semantic accents ───────────────────────────────
  success:     '#1A6B3C',
  successBg:   'rgba(26,107,60,.06)',
  successBorder:'rgba(26,107,60,.2)',

  warning:     '#C17B2F',
  warningBg:   'rgba(193,123,47,.08)',
  warningBorder:'rgba(193,123,47,.2)',

  danger:      '#C43B3B',
  dangerBg:    'rgba(196,59,59,.06)',
  dangerBorder:'rgba(196,59,59,.2)',

  info:        '#2563EB',
  infoBg:      'rgba(37,99,235,.06)',
  infoBorder:  'rgba(37,99,235,.2)',

  purple:      '#7C3AED',
  purpleBg:    'rgba(124,58,237,.08)',
  purpleBorder:'rgba(124,58,237,.2)',

  // ── Shadows ────────────────────────────────────────
  shadowSm:    '0 1px 3px rgba(0,0,0,.04)',
  shadowMd:    '0 1px 4px rgba(0,0,0,.04)',
  shadowLg:    '0 16px 40px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.06)',

  // ── Typography ─────────────────────────────────────
  font:        "'DM Sans', system-ui, -apple-system, sans-serif",

  // ── Radii ──────────────────────────────────────────
  radiusSm:    8,
  radius:      12,
  radiusLg:    16,
  radiusXl:    18,
  radius2xl:   22,
} as const

// Severity / status badge classes — CREAMY versions
// (replaces the old Tailwind gray-100/red-100 bundles from utils.ts
//  for pages that want inline style cohesion.)
export const severityStyles: Record<string, { bg: string; text: string; border: string }> = {
  low:      { bg: 'rgba(0,0,0,.04)',      text: '#6b6059', border: 'rgba(0,0,0,.08)' },
  medium:   { bg: 'rgba(193,123,47,.08)', text: '#C17B2F', border: 'rgba(193,123,47,.2)' },
  high:     { bg: 'rgba(217,119,6,.1)',   text: '#B45309', border: 'rgba(217,119,6,.25)' },
  critical: { bg: 'rgba(196,59,59,.08)',  text: '#C43B3B', border: 'rgba(196,59,59,.25)' },
}

export const statusStyles: Record<string, { bg: string; text: string; border: string }> = {
  pending:       { bg: 'rgba(193,123,47,.08)', text: '#C17B2F', border: 'rgba(193,123,47,.2)' },
  investigating: { bg: 'rgba(37,99,235,.06)',  text: '#2563EB', border: 'rgba(37,99,235,.2)' },
  confirmed:     { bg: 'rgba(196,59,59,.08)',  text: '#C43B3B', border: 'rgba(196,59,59,.25)' },
  dismissed:     { bg: 'rgba(0,0,0,.04)',      text: '#6b6059', border: 'rgba(0,0,0,.08)' },
  resolved:      { bg: 'rgba(26,107,60,.06)',  text: '#1A6B3C', border: 'rgba(26,107,60,.2)' },
}