'use client'
// FILE: src/components/Navbar.tsx
//
// FIX #3: Profile completion notification appears during registration.
//
// ROOT CAUSE: The auto-open popover effect fires whenever
// user + completeness + sessionStorage flag are all truthy. But the Navbar
// renders on ALL pages including /auth/register and /auth/callback. When
// Supabase auto-confirms the user (no email verification), the user becomes
// authenticated while still on the auth page, triggering the popover.
//
// SOLUTION: Add a pathname check — only auto-open the popover when the user
// is on the /dashboard route (first arrival after registration). Never on
// /auth/* routes.

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import {
  ArrowRight, Home, LayoutDashboard, LogOut,
  ShieldCheck, User, UserCircle2,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/auth-provider'
import {
  computeProfileCompleteness,
  type ProfileForCompleteness,
  type ProfileCompleteness,
} from '@/lib/profile-completeness'
import ProfileCompletionPopover, {
  shouldShowPopoverForUser,
} from '@/components/ProfileCompletionPopover'

// Written by register/page.tsx after a successful sign-up.
// Navbar reads and clears it to fire the auto-open exactly once.
const POST_REGISTER_KEY = 'prodx:just-registered'

// Routes where we should NEVER auto-open the popover
const AUTH_ROUTES = ['/auth/login', '/auth/register', '/auth/callback', '/auth/forgot-password', '/auth/reset-password']

type Role = 'guest' | 'user' | 'admin'

export default function Navbar() {
  const { user, loading, signOut } = useAuth()
  const [role,        setRole]        = useState<Role>('guest')
  const [menuOpen,    setMenu]        = useState(false)
  const [completeness, setCompleteness] = useState<ProfileCompleteness | null>(null)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const profileBtnRef = useRef<HTMLAnchorElement | null>(null)
  const router   = useRouter()
  const pathname = usePathname()

  // ── Resolve admin role ───────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    if (!user) { setRole('guest'); setCompleteness(null); return }

    const supabase = createClient()
    supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setRole(data ? 'admin' : 'user')
      })

    return () => { cancelled = true }
  }, [user])

  // ── Fetch profile completeness ───────────────────────────────
  useEffect(() => {
    let cancelled = false
    if (!user) return

    const supabase = createClient()
    supabase
      .from('profiles')
      .select(`
        full_name, country, age, health_completed,
        has_diabetes, has_hypertension, has_heart_disease, is_pregnant,
        health_none,
        allergy_gluten, allergy_lactose, allergy_nuts, allergy_eggs, allergy_soy, allergy_shellfish,
        allergy_none,
        diet_vegan, diet_vegetarian, diet_halal, diet_kosher, diet_keto,
        diet_none,
        goal_weight_loss, goal_muscle, goal_heart_health, goal_diabetes_mgmt, goal_general,
        goal_none
      `)
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setCompleteness(computeProfileCompleteness(data as ProfileForCompleteness | null))
      })

    return () => { cancelled = true }
  }, [user, pathname])

  // ── Auto-open popover after registration ─────────────────────
  //
  // register/page.tsx sets sessionStorage[POST_REGISTER_KEY] = userId
  // immediately after a successful sign-up. When the user subsequently
  // logs in and the Navbar has both a resolved user AND freshly-fetched
  // completeness data, we read the flag exactly once, clear it, and open
  // the popover — giving them a smooth post-onboarding nudge.
  //
  // FIX: Only auto-open when on /dashboard, NEVER on auth routes.
  // This prevents the popover from appearing during registration.
  useEffect(() => {
    if (!user || !completeness) return
    if (completeness.isComplete) return
    if (!shouldShowPopoverForUser(user.id)) return

    // ── FIX: Block auto-open on auth routes ──────────────────
    const isOnAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route))
    if (isOnAuthRoute) return

    // Only auto-open on dashboard (first arrival after registration)
    if (!pathname.startsWith('/dashboard')) return

    try {
      const storedId = sessionStorage.getItem(POST_REGISTER_KEY)
      if (storedId === user.id) {
        sessionStorage.removeItem(POST_REGISTER_KEY)
        // Short delay so the navbar fully renders before the popover appears
        const t = setTimeout(() => setPopoverOpen(true), 450)
        return () => clearTimeout(t)
      }
    } catch {
      // sessionStorage unavailable (private browsing, etc.) — skip silently
    }
  }, [user?.id, completeness, pathname])

  // ── Sign-out handler ─────────────────────────────────────────
  async function handleSignOut() {
    setMenu(false)
    setPopoverOpen(false)
    await signOut()
    router.push('/')
    router.refresh()
  }

  const NAV_LINKS: [string, string, string?][] = [
    ['Scan',      '/scan'],
    ['Search',    '/search'],
    ['Dashboard', '/dashboard'],
  ]

  const isActive = (href: string) => pathname === href
  const showIncompleteDot = !!completeness && !completeness.isComplete

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50"
      style={{
        background: 'rgba(240,237,232,.9)',
        backdropFilter: 'blur(22px)',
        borderBottom: '1px solid rgba(0,0,0,.07)',
      }}
    >
      <div style={{
        maxWidth: 1200, margin: '0 auto',
        padding: '14px 28px',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 16,
      }}>
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', flexShrink: 0 }}>
          <div style={{ width: 38, height: 38, background: '#0D0D0D', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: 'white', fontWeight: 800, fontSize: 15, letterSpacing: '-0.5px' }}>PX</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#0D0D0D', letterSpacing: '-0.3px' }}>ProdX</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: -2 }}>Product Intelligence</div>
          </div>
        </Link>

        {/* Nav links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 100, fontSize: 14,
              fontWeight: isActive('/') ? 700 : 500,
              color: isActive('/') ? '#0D0D0D' : '#444',
              textDecoration: 'none',
              background: isActive('/') ? 'rgba(0,0,0,.07)' : 'transparent',
              transition: 'all .2s',
            }}
            onMouseEnter={e => { if (!isActive('/')) e.currentTarget.style.background = 'rgba(0,0,0,.07)' }}
            onMouseLeave={e => { if (!isActive('/')) e.currentTarget.style.background = 'transparent' }}
          >
            <Home size={14} /> Home
          </Link>

          {NAV_LINKS.map(([label, href, accent]) => (
            <Link
              key={href}
              href={href}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 100, fontSize: 14,
                fontWeight: isActive(href) ? 700 : 500,
                color: isActive(href) ? (accent ?? '#0D0D0D') : '#444',
                textDecoration: 'none',
                background: isActive(href) ? 'rgba(0,0,0,.07)' : 'transparent',
                transition: 'all .2s',
              }}
              onMouseEnter={e => { if (!isActive(href)) e.currentTarget.style.background = 'rgba(0,0,0,.07)' }}
              onMouseLeave={e => { if (!isActive(href)) e.currentTarget.style.background = 'transparent' }}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Right section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {loading ? (
            // Reserve space to prevent layout shift during auth resolution
            <div style={{ width: 260, height: 40 }} aria-hidden="true" />
          ) : user ? (
            <>
              {/* ── Profile pill + popover ─────────────────────── */}
              <div style={{ position: 'relative' }}>
                <Link
                  ref={profileBtnRef}
                  href="/profile/health"
                  onClick={e => {
                    // If popover is closed AND profile is incomplete:
                    // intercept the click to open the popover first.
                    // A second click (or the "Complete now" CTA) navigates.
                    if (!popoverOpen && showIncompleteDot) {
                      e.preventDefault()
                      setPopoverOpen(true)
                    }
                  }}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '8px 16px', borderRadius: 100, fontSize: 14,
                    fontWeight: isActive('/profile/health') ? 700 : 600,
                    color: '#0D0D0D', textDecoration: 'none',
                    background: isActive('/profile/health') || popoverOpen ? 'rgba(0,0,0,.07)' : 'white',
                    border: '1.5px solid rgba(0,0,0,.1)',
                    transition: 'all .2s', position: 'relative',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.07)' }}
                  onMouseLeave={e => {
                    if (!popoverOpen && !isActive('/profile/health')) {
                      e.currentTarget.style.background = 'white'
                    }
                  }}
                >
                  <UserCircle2 size={15} />
                  Profile
                  {showIncompleteDot && (
                    <span
                      aria-label="Profile incomplete"
                      style={{
                        position: 'absolute', top: 4, right: 6,
                        width: 9, height: 9, borderRadius: '50%',
                        background: '#C17B2F',
                        border: '2px solid #F0EDE8',
                        boxShadow: '0 0 0 1px rgba(193,123,47,.4)',
                      }}
                    />
                  )}
                </Link>

                <ProfileCompletionPopover
                  open={popoverOpen}
                  onClose={() => setPopoverOpen(false)}
                  userId={user.id}
                  completeness={completeness}
                  anchorRef={profileBtnRef}
                />
              </div>

              {/* ── User dropdown ──────────────────────────────── */}
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setMenu(m => !m)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 16px', borderRadius: 100,
                    background: menuOpen ? 'rgba(0,0,0,.08)' : 'white',
                    border: '1.5px solid rgba(0,0,0,.1)',
                    cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#0D0D0D',
                    transition: 'all .2s', fontFamily: 'DM Sans, sans-serif',
                  }}
                >
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%',
                    background: role === 'admin'
                      ? 'linear-gradient(135deg,#7C3AED,#4F46E5)'
                      : '#0D0D0D',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {role === 'admin'
                      ? <ShieldCheck size={13} color="white" />
                      : <User size={13} color="white" />
                    }
                  </div>
                  {user.email?.split('@')[0]}
                </button>

                {menuOpen && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                    minWidth: 220, background: 'white', borderRadius: 16,
                    border: '1px solid rgba(0,0,0,.09)',
                    boxShadow: '0 16px 48px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.06)',
                    padding: '8px', zIndex: 100,
                  }}>
                    <div style={{ padding: '10px 12px', marginBottom: 4, borderBottom: '1px solid rgba(0,0,0,.06)' }}>
                      <div style={{ fontSize: 12, color: '#aaa', marginBottom: 2 }}>Signed in as</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0D0D0D', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user.email}
                      </div>
                      {role === 'admin' && (
                        <div style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700, color: '#7C3AED', background: 'rgba(124,58,237,.08)', padding: '2px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                          <ShieldCheck size={9} /> Admin
                        </div>
                      )}
                    </div>

                    {[
                      { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={14} /> },
                      ...(role === 'admin' ? [{ label: 'Admin Dashboard', href: '/admin', icon: <ShieldCheck size={14} />, accent: '#7C3AED' }] : []),
                    ].map(({ label, href, icon, accent }) => (
                      <Link key={href} href={href} onClick={() => setMenu(false)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '10px 12px', borderRadius: 10, fontSize: 14,
                          fontWeight: 600, color: accent ?? '#0D0D0D',
                          textDecoration: 'none', transition: 'background .15s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = accent ? 'rgba(124,58,237,.06)' : 'rgba(0,0,0,.04)' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                      >
                        {icon} {label}
                      </Link>
                    ))}

                    <button
                      onClick={handleSignOut}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        width: '100%', padding: '10px 12px', borderRadius: 10,
                        fontSize: 14, fontWeight: 600, color: '#B83232',
                        background: 'none', border: 'none', cursor: 'pointer',
                        fontFamily: 'DM Sans, sans-serif', marginTop: 4,
                        borderTop: '1px solid rgba(0,0,0,.06)',
                        transition: 'background .15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(184,50,50,.06)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                )}

                {menuOpen && (
                  <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setMenu(false)} />
                )}
              </div>
            </>
          ) : (
            // ── Guest buttons ──────────────────────────────────
            <>
              <Link href="/auth/login"
                style={{ padding: '8px 18px', borderRadius: 100, fontSize: 14, fontWeight: 500, color: '#444', textDecoration: 'none', transition: 'all .2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.07)'; e.currentTarget.style.color = '#000' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#444' }}
              >
                Sign In
              </Link>
              <Link href="/auth/register"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px', borderRadius: 100, background: '#0D0D0D', color: 'white', fontWeight: 700, fontSize: 14, textDecoration: 'none', transition: 'all .25s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,.2)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
              >
                Start Free <ArrowRight size={14} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )}