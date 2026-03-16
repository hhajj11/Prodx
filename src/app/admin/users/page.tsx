// FILE: src/app/admin/users/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Users, Shield, Search, ChevronLeft, ChevronRight, Clock, Scan, Heart, Mail } from 'lucide-react'
import { formatDate, formatNumber, getRoleBadgeClasses, getRoleDisplayName } from '@/lib/admin/utils'

interface SearchParams { page?: string; search?: string }

export default async function UsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createServerSupabaseClient()
  const page = parseInt(params.page || '1')
  const limit = 20

  // Get all unique users from scan_history and favourites
  const [{ data: scanData }, { data: favData }] = await Promise.all([
    supabase.from('scan_history').select('user_id, scanned_at').order('scanned_at', { ascending: false }),
    supabase.from('favourites').select('user_id, created_at').order('created_at', { ascending: false })
  ])

  // Combine and get unique user IDs with their latest activity
  const userActivityMap = new Map<string, { lastActivity: string }>()
  
  scanData?.forEach(scan => {
    const existing = userActivityMap.get(scan.user_id)
    if (!existing || new Date(scan.scanned_at) > new Date(existing.lastActivity)) {
      userActivityMap.set(scan.user_id, { lastActivity: scan.scanned_at })
    }
  })
  
  favData?.forEach(fav => {
    const existing = userActivityMap.get(fav.user_id)
    if (!existing || new Date(fav.created_at) > new Date(existing.lastActivity)) {
      userActivityMap.set(fav.user_id, { lastActivity: fav.created_at })
    }
  })

  // Convert to array and sort by last activity
  const allUserIds = Array.from(userActivityMap.entries())
    .sort((a, b) => new Date(b[1].lastActivity).getTime() - new Date(a[1].lastActivity).getTime())
  
  const totalUsers = allUserIds.length
  const totalPages = Math.ceil(totalUsers / limit)
  
  // Paginate
  const paginatedUserIds = allUserIds.slice((page - 1) * limit, page * limit)
  const userIds = paginatedUserIds.map(([id]) => id)

  // Get admin roles for these users
  const { data: adminRoles } = await supabase.from('admin_roles').select('*').in('user_id', userIds)
  
  // Get scan counts and favourite counts for each user
  const usersWithStats = await Promise.all(userIds.map(async (userId) => {
    const [{ count: scanCount }, { count: favCount }] = await Promise.all([
      supabase.from('scan_history').select('*', { count: 'exact', head: true }).eq('user_id', userId),
      supabase.from('favourites').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    ])
    const adminRole = adminRoles?.find(ar => ar.user_id === userId)
    const lastActivity = userActivityMap.get(userId)?.lastActivity
    return { 
      id: userId, 
      scan_count: scanCount || 0, 
      favourite_count: favCount || 0, 
      admin_role: adminRole?.role || null,
      last_activity: lastActivity
    }
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-gray-600 text-sm">{formatNumber(totalUsers)} active users</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <form className="flex-1 min-w-[200px] max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" name="search" defaultValue={params.search} placeholder="Search users..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300" />
          </div>
        </form>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 font-medium">User ID</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium text-center">Scans</th>
                <th className="px-6 py-4 font-medium text-center">Favourites</th>
                <th className="px-6 py-4 font-medium">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {usersWithStats.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                        <Users className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <code className="text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded font-mono">{user.id.slice(0, 8)}...</code>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {user.admin_role ? (
                      <span className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeClasses(user.admin_role)}`}>{getRoleDisplayName(user.admin_role)}</span>
                    ) : (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">User</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Scan className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-900 font-medium">{user.scan_count}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Heart className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-900 font-medium">{user.favourite_count}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      {user.last_activity ? formatDate(user.last_activity) : 'Never'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {usersWithStats.length === 0 && (
          <div className="text-center py-16">
            <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
            <p className="text-gray-500">Users will appear here when they start using the app.</p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <a href={`/admin/users?page=${Math.max(1, page - 1)}`} className={`p-2 rounded-lg ${page <= 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'}`}>
                <ChevronLeft className="w-5 h-5" />
              </a>
              <a href={`/admin/users?page=${Math.min(totalPages, page + 1)}`} className={`p-2 rounded-lg ${page >= totalPages ? 'text-gray-300 cursor-not-allowed' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'}`}>
                <ChevronRight className="w-5 h-5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
