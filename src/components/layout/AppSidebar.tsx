"use client"
// FILE: src/components/layout/AppSidebar.tsx
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Scan, Search, History, Heart, Settings,
  LogOut, Package, BarChart3, Flag, Menu, X,
} from 'lucide-react'

interface NavItem { href: string; label: string; icon: React.ElementType; desc?: string }

const NAV_ITEMS: NavItem[] = [
  { href: '/scan',                 label: 'Scan',       icon: Scan,    desc: 'Scan a barcode' },
  { href: '/search',               label: 'Search',     icon: Search,  desc: 'Find any product' },
  { href: '/dashboard/history',    label: 'History',    icon: History, desc: 'Your past scans' },
  { href: '/dashboard/favourites', label: 'Favourites', icon: Heart,   desc: 'Saved products' },
  { href: '/dashboard/settings',   label: 'Settings',   icon: Settings,desc: 'Account settings' },
]

const ADMIN_ITEMS: NavItem[] = [
  { href: '/admin',          label: 'Dashboard', icon: BarChart3, desc: 'Admin overview' },
  { href: '/admin/products', label: 'Products',  icon: Package,   desc: 'Manage products' },
  { href: '/admin/reports',  label: 'Reports',   icon: Flag,      desc: 'Counterfeit reports' },
]

export default function AppSidebar({
  isAdmin = false,
  userEmail = '',
}: {
  isAdmin?: boolean
  userEmail?: string
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Close on route change
  useEffect(() => { setOpen(false) }, [pathname])

  // Close on Escape
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const displayName = userEmail?.split('@')[0] ?? 'User'
  const initials = displayName.slice(0, 2).toUpperCase()

  const isActive = (href: string) =>
    href === '/scan' || href === '/search'
      ? pathname === href
      : pathname.startsWith(href)

  return (
    <>
      <style>{`
        /* ── Hamburger button ─────────────────────────────── */
        .sb-trigger {
          position: fixed;
          top: 80px; left: 14px;          /* ← below global navbar (was 14px) */
          z-index: 60;
          width: 40px; height: 40px;
          border-radius: 12px;
          background: rgba(247,245,242,0.92);
          border: 1.5px solid rgba(13,13,13,.1);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 12px rgba(0,0,0,.08);
          transition: background .15s, border-color .15s, transform .12s;
          color: #444;
          font-family: 'DM Sans', system-ui, sans-serif;
        }
        .sb-trigger:hover {
          background: #EDEAE4;
          border-color: rgba(13,13,13,.18);
          transform: scale(1.04);
        }
        .sb-trigger:active { transform: scale(0.97); }

        /* ── Backdrop ─────────────────────────────────────── */
        .sb-backdrop {
          position: fixed; inset: 0; z-index: 70;
          background: rgba(13,13,13,.32);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          animation: bdIn .22s ease forwards;
        }
        @keyframes bdIn { from { opacity: 0; } to { opacity: 1; } }

        /* ── Drawer ───────────────────────────────────────── */
        .sb-drawer {
          position: fixed;
          top: 0; left: 0; bottom: 0;
          width: 288px;
          z-index: 80;
          background: #F7F5F2;
          border-right: 1.5px solid rgba(13,13,13,.08);
          display: flex; flex-direction: column;
          font-family: 'DM Sans', system-ui, sans-serif;
          box-shadow: 6px 0 48px rgba(0,0,0,.14);
          animation: drawerIn .26s cubic-bezier(.4,0,.2,1) forwards;
          overflow: hidden;
        }
        @keyframes drawerIn {
          from { transform: translateX(-100%); opacity: 0.6; }
          to   { transform: translateX(0);    opacity: 1; }
        }

        /* ── Header row ───────────────────────────────────── */
        .sb-head {
          display: flex; align-items: center;
          padding: 16px 16px 14px;
          border-bottom: 1px solid rgba(13,13,13,.07);
          flex-shrink: 0;
          gap: 10px;
        }
        .sb-logo-mark {
          width: 38px; height: 38px; border-radius: 11px;
          background: #0D0D0D; color: white;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 900; letter-spacing: -.5px;
          flex-shrink: 0;
        }
        .sb-logo-text { font-size: 17px; font-weight: 900; color: #0D0D0D; letter-spacing: -.4px; }
        .sb-logo-sub  { font-size: 10px; color: #bbb; font-weight: 500; }
        .sb-close {
          margin-left: auto;
          width: 30px; height: 30px; border-radius: 9px;
          background: rgba(13,13,13,.06); border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #888; flex-shrink: 0; transition: all .15s;
        }
        .sb-close:hover { background: rgba(13,13,13,.12); color: #0D0D0D; }

        /* ── Nav ──────────────────────────────────────────── */
        .sb-nav { flex: 1; padding: 12px 12px; overflow-y: auto; scrollbar-width: none; }
        .sb-nav::-webkit-scrollbar { display: none; }

        .sb-sec {
          font-size: 9.5px; font-weight: 800; letter-spacing: .1em;
          text-transform: uppercase; color: #ccc;
          padding: 0 10px; display: block; margin: 12px 0 5px;
        }
        .sb-sec.admin { color: rgba(43,91,224,.45); }

        .sb-link {
          display: flex; align-items: center; gap: 13px;
          padding: 10px 12px; border-radius: 13px; margin-bottom: 3px;
          text-decoration: none; color: #777;
          font-size: 14px; font-weight: 500;
          transition: background .14s, color .14s;
          position: relative;
        }
        .sb-link:hover { background: rgba(13,13,13,.055); color: #0D0D0D; }
        .sb-link.active {
          background: rgba(13,13,13,.09);
          color: #0D0D0D; font-weight: 700;
        }
        .sb-link.admin-lnk:hover { background: rgba(43,91,224,.06); color: #2B5BE0; }
        .sb-link.admin-lnk.active { background: rgba(43,91,224,.1); color: #2B5BE0; font-weight: 700; }

        .sb-link-ico {
          width: 34px; height: 34px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          background: rgba(13,13,13,.04);
          transition: background .14s;
        }
        .sb-link:hover .sb-link-ico { background: rgba(13,13,13,.08); }
        .sb-link.active .sb-link-ico { background: rgba(13,13,13,.1); }
        .sb-link.admin-lnk .sb-link-ico { background: rgba(43,91,224,.06); }
        .sb-link.admin-lnk:hover .sb-link-ico,
        .sb-link.admin-lnk.active .sb-link-ico { background: rgba(43,91,224,.12); }

        .sb-link-body { flex: 1; min-width: 0; }
        .sb-link-label { font-size: 14px; font-weight: inherit; color: inherit; line-height: 1.2; }
        .sb-link-desc  { font-size: 11px; color: #bbb; font-weight: 400; margin-top: 1px; }
        .sb-link.active .sb-link-desc { color: rgba(13,13,13,.4); }
        .sb-link.admin-lnk.active .sb-link-desc { color: rgba(43,91,224,.4); }

        .sb-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: currentColor; flex-shrink: 0;
        }

        /* ── Divider ──────────────────────────────────────── */
        .sb-div { height: 1px; background: rgba(13,13,13,.07); margin: 10px 12px; }

        /* ── Footer ───────────────────────────────────────── */
        .sb-footer {
          border-top: 1px solid rgba(13,13,13,.07);
          padding: 12px 12px; flex-shrink: 0;
        }
        .sb-user {
          display: flex; align-items: center; gap: 11px;
          padding: 10px 12px; border-radius: 13px;
          background: rgba(13,13,13,.04); margin-bottom: 6px;
        }
        .sb-avatar {
          width: 34px; height: 34px; border-radius: 10px;
          background: #0D0D0D; color: white;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 800; flex-shrink: 0; letter-spacing: -.3px;
        }
        .sb-uname  { font-size: 13px; font-weight: 700; color: #0D0D0D; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sb-uemail { font-size: 11px; color: #bbb; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .sb-out {
          display: flex; align-items: center; gap: 12px;
          padding: 9px 12px; border-radius: 11px;
          color: #aaa; font-size: 13px; font-weight: 600;
          text-decoration: none; transition: all .15s;
        }
        .sb-out:hover { background: rgba(184,50,50,.08); color: #B83232; }
        .sb-out-ico {
          width: 30px; height: 30px; border-radius: 9px;
          background: rgba(13,13,13,.05);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: background .15s;
        }
        .sb-out:hover .sb-out-ico { background: rgba(184,50,50,.1); }
      `}</style>

      {/* ── Hamburger trigger ──────────────────────────────── */}
      <button
        className="sb-trigger"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
      >
        <Menu size={18} strokeWidth={2} />
      </button>

      {/* ── Backdrop + Drawer (only when open) ─────────────── */}
      {open && (
        <>
          <div className="sb-backdrop" onClick={() => setOpen(false)} />

          <nav className="sb-drawer" aria-label="Navigation">
            {/* Header */}
            <div className="sb-head">
              <div className="sb-logo-mark">PX</div>
              <div>
                <div className="sb-logo-text">ProdX</div>
                <div className="sb-logo-sub">Product Intelligence</div>
              </div>
              <button className="sb-close" onClick={() => setOpen(false)} aria-label="Close menu">
                <X size={15} />
              </button>
            </div>

            {/* Nav items */}
            <div className="sb-nav">
              <span className="sb-sec">Main</span>

              {NAV_ITEMS.map(item => {
                const active = isActive(item.href)
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`sb-link${active ? ' active' : ''}`}
                  >
                    <span className="sb-link-ico">
                      <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                    </span>
                    <span className="sb-link-body">
                      <div className="sb-link-label">{item.label}</div>
                      {item.desc && <div className="sb-link-desc">{item.desc}</div>}
                    </span>
                    {active && <span className="sb-dot" />}
                  </Link>
                )
              })}

              {isAdmin && (
                <>
                  <div className="sb-div" />
                  <span className="sb-sec admin">Admin</span>

                  {ADMIN_ITEMS.map(item => {
                    const active = isActive(item.href)
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`sb-link admin-lnk${active ? ' active' : ''}`}
                      >
                        <span className="sb-link-ico">
                          <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                        </span>
                        <span className="sb-link-body">
                          <div className="sb-link-label">{item.label}</div>
                          {item.desc && <div className="sb-link-desc">{item.desc}</div>}
                        </span>
                        {active && <span className="sb-dot" />}
                      </Link>
                    )
                  })}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="sb-footer">
              <div className="sb-user">
                <div className="sb-avatar">{initials}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="sb-uname">{displayName}</div>
                  <div className="sb-uemail">{userEmail}</div>
                </div>
              </div>

              <Link href="/auth/signout" className="sb-out">
                <span className="sb-out-ico">
                  <LogOut size={14} />
                </span>
                Sign out
              </Link>
            </div>
          </nav>
        </>
      )}
    </>
  )
}