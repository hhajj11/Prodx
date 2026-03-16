// FILE: src/app/admin/audit-logs/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { FileText, ChevronLeft, ChevronRight, Filter } from 'lucide-react'
import { formatDateTime, formatNumber, getActionColor, getEntityIcon } from '@/lib/admin/utils'

interface SearchParams { page?: string; action?: string; entity_type?: string }

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createServerSupabaseClient()
  const page = parseInt(params.page || '1')
  const limit = 30

  let query = supabase.from('audit_logs').select('*', { count: 'exact' })
  if (params.action) query = query.eq('action', params.action)
  if (params.entity_type) query = query.eq('entity_type', params.entity_type)

  const { data: logs, count, error } = await query.order('created_at', { ascending: false }).range((page - 1) * limit, page * limit - 1)
  const totalPages = Math.ceil((count || 0) / limit)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-slate-400 text-sm">{formatNumber(count || 0)} total entries</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select name="action" defaultValue={params.action} className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none appearance-none cursor-pointer">
          <option value="">All Actions</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
          <option value="login">Login</option>
        </select>
        <select name="entity_type" defaultValue={params.entity_type} className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none appearance-none cursor-pointer">
          <option value="">All Types</option>
          <option value="product">Product</option>
          <option value="user">User</option>
          <option value="report">Report</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-left text-xs text-slate-500 bg-white/5"><th className="px-6 py-4 font-medium">Action</th><th className="px-6 py-4 font-medium">Entity</th><th className="px-6 py-4 font-medium">Details</th><th className="px-6 py-4 font-medium">Time</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {(logs || []).map((log: any) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <span className={`text-sm font-medium ${getActionColor(log.action)}`}>
                      {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getEntityIcon(log.entity_type)}</span>
                      <span className="text-sm text-slate-300">{log.entity_type}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {log.entity_name ? (
                      <span className="text-sm text-white">"{log.entity_name}"</span>
                    ) : (
                      <span className="text-xs text-slate-500">ID: {log.entity_id?.slice(0, 8)}...</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-500">{formatDateTime(log.created_at)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(!logs || logs.length === 0) && (
          <div className="text-center py-16">
            <FileText className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <h3 className="text-lg font-medium text-white mb-2">No audit logs found</h3>
            <p className="text-slate-500">Admin activities will be logged here.</p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
            <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <a href={`/admin/audit-logs?page=${page - 1}${params.action ? `&action=${params.action}` : ''}`} className={`p-2 rounded-lg ${page <= 1 ? 'text-slate-600' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}><ChevronLeft className="w-5 h-5" /></a>
              <a href={`/admin/audit-logs?page=${page + 1}${params.action ? `&action=${params.action}` : ''}`} className={`p-2 rounded-lg ${page >= totalPages ? 'text-slate-600' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}><ChevronRight className="w-5 h-5" /></a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
