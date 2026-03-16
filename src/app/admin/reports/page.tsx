// FILE: src/app/admin/reports/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { AlertTriangle, Search, Plus, ChevronLeft, ChevronRight, Package, Clock, User } from 'lucide-react'
import { formatRelativeTime, formatNumber, getSeverityBadgeClasses, getStatusBadgeClasses } from '@/lib/admin/utils'

interface SearchParams { page?: string; status?: string; severity?: string }

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createServerSupabaseClient()
  const page = parseInt(params.page || '1')
  const limit = 20

  let query = supabase.from('counterfeit_reports').select(`
    id, title, description, status, severity, created_at, updated_at,
    product_id
  `, { count: 'exact' })

  if (params.status) query = query.eq('status', params.status)
  if (params.severity) query = query.eq('severity', params.severity)

  const { data: reports, count, error } = await query.order('created_at', { ascending: false }).range((page - 1) * limit, page * limit - 1)
  const totalPages = Math.ceil((count || 0) / limit)

  // Get product names for reports
  const productIds = reports?.map(r => r.product_id).filter(Boolean) || []
  const { data: products } = await supabase.from('products').select('id, name, barcode').in('id', productIds)
  const productMap = new Map(products?.map(p => [p.id, p]) || [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-slate-400 text-sm">{formatNumber(count || 0)} total reports</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select name="status" defaultValue={params.status} className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none appearance-none cursor-pointer">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="investigating">Investigating</option>
          <option value="confirmed">Confirmed</option>
          <option value="dismissed">Dismissed</option>
          <option value="resolved">Resolved</option>
        </select>
        <select name="severity" defaultValue={params.severity} className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white focus:outline-none appearance-none cursor-pointer">
          <option value="">All Severity</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-left text-xs text-slate-500 bg-white/5"><th className="px-6 py-4 font-medium">Report</th><th className="px-6 py-4 font-medium">Product</th><th className="px-6 py-4 font-medium">Status</th><th className="px-6 py-4 font-medium">Severity</th><th className="px-6 py-4 font-medium">Created</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {(reports || []).map((report: any) => {
                const product = productMap.get(report.product_id)
                return (
                  <tr key={report.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <Link href={`/admin/reports/${report.id}`} className="group">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-amber-400" /></div>
                          <div>
                            <p className="text-sm font-medium text-white group-hover:text-purple-400 transition-colors">{report.title}</p>
                            <p className="text-xs text-slate-500 truncate max-w-[200px]">{report.description}</p>
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      {product ? (
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-slate-500" />
                          <span className="text-sm text-slate-300">{product.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-600">No product linked</span>
                      )}
                    </td>
                    <td className="px-6 py-4"><span className={`text-xs px-2 py-1 rounded-full border ${getStatusBadgeClasses(report.status)}`}>{report.status}</span></td>
                    <td className="px-6 py-4"><span className={`text-xs px-2 py-1 rounded-full border ${getSeverityBadgeClasses(report.severity)}`}>{report.severity}</span></td>
                    <td className="px-6 py-4"><span className="text-sm text-slate-500">{formatRelativeTime(report.created_at)}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {(!reports || reports.length === 0) && (
          <div className="text-center py-16">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-slate-600" />
            <h3 className="text-lg font-medium text-white mb-2">No reports found</h3>
            <p className="text-slate-500">Reports will appear here when users submit them.</p>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
            <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <a href={`/admin/reports?page=${page - 1}${params.status ? `&status=${params.status}` : ''}`} className={`p-2 rounded-lg ${page <= 1 ? 'text-slate-600' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}><ChevronLeft className="w-5 h-5" /></a>
              <a href={`/admin/reports?page=${page + 1}${params.status ? `&status=${params.status}` : ''}`} className={`p-2 rounded-lg ${page >= totalPages ? 'text-slate-600' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}><ChevronRight className="w-5 h-5" /></a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
