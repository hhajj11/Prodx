// FILE: src/components/admin/layout/admin-header.tsx
'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Bell, Search, Plus, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { User } from '@supabase/supabase-js'
import { AdminRoleType } from '@/lib/admin/types'

interface AdminHeaderProps { user: User; role: AdminRoleType }

const pageTitles: Record<string, { title: string; description: string }> = {
  '/admin': { title: 'Dashboard', description: 'Overview of your platform' },
  '/admin/products': { title: 'Products', description: 'Manage product catalog' },
  '/admin/products/new': { title: 'Add Product', description: 'Create a new product entry' },
  '/admin/users': { title: 'Users', description: 'Manage user accounts' },
  '/admin/reports': { title: 'Reports', description: 'Review counterfeit reports' },
  '/admin/analytics': { title: 'Analytics', description: 'Platform statistics and insights' },
  '/admin/audit-logs': { title: 'Audit Logs', description: 'Track admin activities' },
  '/admin/settings': { title: 'Settings', description: 'System configuration' },
}

export function AdminHeader({ user, role }: AdminHeaderProps) {
  const pathname = usePathname()
  const [searchOpen, setSearchOpen] = useState(false)
  const pageInfo = Object.entries(pageTitles).find(([path]) => pathname === path || (pathname.startsWith(path) && path !== '/admin'))?.[1] || { title: 'Admin', description: '' }

  return (
    <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{pageInfo.title}</h1>
        {pageInfo.description && <p className="text-sm text-gray-500">{pageInfo.description}</p>}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          {searchOpen ? (
            <div className="flex items-center gap-2 bg-gray-100 border border-gray-200 rounded-xl px-4 py-2">
              <Search className="w-4 h-4 text-gray-500" />
              <input type="text" placeholder="Search..." className="bg-transparent border-none outline-none text-sm text-gray-900 placeholder:text-gray-500 w-64" autoFocus onBlur={() => setSearchOpen(false)} />
              <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono bg-gray-200 rounded text-gray-600">ESC</kbd>
            </div>
          ) : (
            <button onClick={() => setSearchOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-colors">
              <Search className="w-4 h-4" /><span className="hidden sm:inline">Search</span><kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono bg-gray-200 rounded">⌘K</kbd>
            </button>
          )}
        </div>

        {pathname === '/admin/products' && (
          <Link href="/admin/products/new" className="flex items-center gap-2 px-4 py-2 bg-black rounded-xl text-sm font-medium text-white hover:bg-gray-800 transition-colors shadow-sm">
            <Plus className="w-4 h-4" /><span className="hidden sm:inline">Add Product</span>
          </Link>
        )}

        <button className="relative p-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-colors">
          <Bell className="w-5 h-5" /><span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        <button onClick={() => window.location.reload()} className="p-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-colors">
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>
    </header>
  )
}
