'use client'
// FILE: src/components/Navbar.tsx

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { ArrowRight, LayoutDashboard, LogOut, ShieldCheck, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'

type Role = 'guest' | 'user' | 'admin'

export default function Navbar() {
  const [user, setUser]       = useState<SupabaseUser | null>(null)
  const [role, setRole]       = useState<Role>('guest')
  const [menuOpen, setMenu]   = useState(false)
  const [mounted, setMounted] = useState(false)
  const router   = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
    const supabase = createClient()

    // Initial session
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUser(user)
      if (user) await resolveRole(user.id)
    })

    // Listen for auth changes (login / logout / token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const u = session?.user ?? null
        setUser(u)
        if (u) {
          await resolveRole(u.id)
        } else {
          setRole('guest')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  async function resolveRole(userId: string) {
    const supabase = createClient()
    const { data } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()

    setRole(data ? 'admin' : 'user')
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setRole('guest')
    setMenu(false)
    router.push('/')
    router.refresh()
  }

  const NAV_LINKS: [string, string, string?][] = [
    ['Scan',      '/scan'],
    ['Search',    '/search'],
    ['Origins',   '/origins', '#C17B2F'],
    ['Dashboard', '/dashboard'],
  ]

  const isActive = (href: string) => pathname === href

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50"
      style={{
        background: 'rgba(240,237,232,.9)',
        backdropFilter: 'blur(22px)',
        borderBottom: '1px solid rgba(0,0,0,.07)',
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: '14px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
          <div style={{ width: 38, height: 38, background: '#0D0D0D', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: 'white', fontWeight: 800, fontSize: 15, letterSpacing: '-0.5px' }}>PX</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#0D0D0D', letterSpacing: '-0.3px' }}>ProdX</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: -2 }}>Product Intelligence</div>
          </div>
        </Link>

        {/* Nav links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {NAV_LINKS.map(([label, href, color]) => (
            <Link
              key={label}
              href={href}
              style={{
                padding: '8px 18px',
                borderRadius: 100,
                fontSize: 14,
                fontWeight: isActive(href) ? 700 : 500,
                color: isActive(href) ? '#0D0D0D' : (color ?? '#444'),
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

          {/* Admin button — only visible to admins */}
          {mounted && role === 'admin' && (
            <Link
              href="/admin"
              style={{
                padding: '8px 18px',
                borderRadius: 100,
                fontSize: 14,
                fontWeight: isActive('/admin') ? 700 : 600,
                color: '#7C3AED',
                textDecoration: 'none',
                background: isActive('/admin') ? 'rgba(124,58,237,.1)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                border: '1.5px solid rgba(124,58,237,.25)',
                transition: 'all .2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(124,58,237,.1)' }}
              onMouseLeave={e => { e.currentTarget.style.background = isActive('/admin') ? 'rgba(124,58,237,.1)' : 'transparent' }}
            >
              <ShieldCheck size={14} /> Admin
            </Link>
          )}
        </nav>

        {/* Right side — guest vs logged-in */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {!mounted ? (
            // Skeleton to avoid layout shift before client hydration
            <div style={{ width: 120, height: 36 }} />
          ) : user ? (
            // ── Logged-in user menu ──────────────────────────────
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setMenu(m => !m)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderRadius: 100,
                  background: menuOpen ? 'rgba(0,0,0,.08)' : 'white',
                  border: '1.5px solid rgba(0,0,0,.1)',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#0D0D0D',
                  transition: 'all .2s',
                  fontFamily: 'DM Sans, sans-serif',
                }}
              >
                <div style={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: role === 'admin' ? 'linear-gradient(135deg,#7C3AED,#4F46E5)' : '#0D0D0D',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {role === 'admin'
                    ? <ShieldCheck size={13} color="white" />
                    : <User size={13} color="white" />
                  }
                </div>
                {user.email?.split('@')[0]}
              </button>

              {/* Dropdown */}
              {menuOpen && (
                <div style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  minWidth: 200,
                  background: 'white',
                  borderRadius: 16,
                  border: '1px solid rgba(0,0,0,.09)',
                  boxShadow: '0 16px 48px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.06)',
                  padding: '8px',
                  zIndex: 100,
                }}>
                  {/* User info */}
                  <div style={{ padding: '10px 12px', marginBottom: 4, borderBottom: '1px solid rgba(0,0,0,.06)' }}>
                    <div style={{ fontSize: 12, color: '#aaa', marginBottom: 2 }}>Signed in as</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0D0D0D', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</div>
                    {role === 'admin' && (
                      <div style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700, color: '#7C3AED', background: 'rgba(124,58,237,.08)', padding: '2px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                        <ShieldCheck size={9} /> Admin
                      </div>
                    )}
                  </div>

                  {/* Menu items */}
                  {[
                    { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={14} /> },
                    ...(role === 'admin' ? [{ label: 'Admin Dashboard', href: '/admin', icon: <ShieldCheck size={14} />, accent: '#7C3AED' }] : []),
                  ].map(({ label, href, icon, accent }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenu(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 10,
                        fontSize: 14,
                        fontWeight: 600,
                        color: accent ?? '#0D0D0D',
                        textDecoration: 'none',
                        transition: 'background .15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = accent ? 'rgba(124,58,237,.06)' : 'rgba(0,0,0,.04)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                    >
                      {icon} {label}
                    </Link>
                  ))}

                  {/* Sign out */}
                  <button
                    onClick={handleSignOut}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 10,
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#B83232',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'DM Sans, sans-serif',
                      marginTop: 4,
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

              {/* Backdrop to close menu */}
              {menuOpen && (
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                  onClick={() => setMenu(false)}
                />
              )}
            </div>
          ) : (
            // ── Guest buttons ────────────────────────────────────
            <>
              <Link
                href="/auth/login"
                style={{ padding: '8px 18px', borderRadius: 100, fontSize: 14, fontWeight: 500, color: '#444', textDecoration: 'none', transition: 'all .2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,.07)'; e.currentTarget.style.color = '#000' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#444' }}
              >
                Sign In
              </Link>
              <Link
                href="/auth/register"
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
  )
}