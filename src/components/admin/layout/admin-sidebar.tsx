'use client'

// FILE: src/components/admin/layout/admin-sidebar.tsx

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, Users, BarChart3,
  AlertTriangle, Settings, Shield, ChevronLeft,
  LogOut, FileText
} from 'lucide-react'
import { useState } from 'react'
import { AdminRoleType } from '@/lib/admin/types'
import { getRoleDisplayName, getRoleBadgeClasses } from '@/lib/admin/utils'

interface AdminSidebarProps { role: AdminRoleType; userEmail: string }

const navigation = [
  { name: 'Dashboard',   href: '/admin',            icon: LayoutDashboard },
  { name: 'Products',    href: '/admin/products',   icon: Package },
  { name: 'Users',       href: '/admin/users',      icon: Users },
  { name: 'Reports',     href: '/admin/reports',    icon: AlertTriangle },
  { name: 'Analytics',   href: '/admin/analytics',  icon: BarChart3 },
  { name: 'Audit Logs',  href: '/admin/audit-logs', icon: FileText,  minRole: 'admin'       as AdminRoleType },
  { name: 'Settings',    href: '/admin/settings',   icon: Settings,  minRole: 'super_admin' as AdminRoleType },
]

const roleHierarchy: Record<AdminRoleType, number> = { moderator: 1, admin: 2, super_admin: 3 }

export function AdminSidebar({ role, userEmail }: AdminSidebarProps) {
  const pathname     = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const filteredNav  = navigation.filter(
    item => !item.minRole || roleHierarchy[role] >= roleHierarchy[item.minRole]
  )

  return (
    <aside className={`${collapsed ? 'w-20' : 'w-64'} transition-all duration-300 border-r border-gray-200 bg-white flex flex-col shadow-sm`}>

      {/* ── Top bar — collapse toggle only, no logo ── */}
      <div className="h-16 flex items-center justify-end px-4 border-b border-gray-200">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft className={`w-4 h-4 text-gray-500 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* ── Nav links ── */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {filteredNav.map(item => {
          const isActive = pathname === item.href ||
            (item.href !== '/admin' && pathname.startsWith(item.href))
          const Icon = item.icon
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group
                ${isActive
                  ? 'bg-black text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0
                ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-gray-700'}`}
              />
              {!collapsed && (
                <span className="font-medium text-sm">{item.name}</span>
              )}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* ── User card ── */}
      <div className="p-4 border-t border-gray-200">
        {!collapsed ? (
          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                <Shield className="w-5 h-5 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {userEmail.split('@')[0]}
                </p>
                <span className={`inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getRoleBadgeClasses(role)}`}>
                  {getRoleDisplayName(role)}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                href="/dashboard"
                className="flex-1 px-3 py-1.5 text-xs text-center text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors"
              >
                User View
              </Link>
              <Link
                href="/auth/signout"
                className="px-3 py-1.5 text-gray-600 hover:text-red-600 bg-white hover:bg-red-50 border border-gray-200 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <Link
            href="/auth/signout"
            className="flex items-center justify-center p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </Link>
        )}
      </div>
    </aside>
  )
}