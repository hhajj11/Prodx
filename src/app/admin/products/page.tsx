// FILE: src/app/admin/products/page.tsx
// CHANGES:
//  - Destructure `error` from all Supabase queries and log failures
//  - Show an error banner instead of silently rendering 0 rows
//  - Pass `currentCategory` prop to CategoryFilter so it reflects URL state
//  - No other logic changed
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, Search, Package, Edit2, Trash2, ExternalLink, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react'
import { formatDate, formatNumber } from '@/lib/admin/utils'
import { CategoryFilter } from '@/components/admin/filters/category-filter'

interface SearchParams { page?: string; search?: string; category?: string }

async function getProducts(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  params: SearchParams,
) {
  const page   = parseInt(params.page || '1')
  const limit  = 20
  const offset = (page - 1) * limit

  let query = supabase.from('products').select('*', { count: 'exact' })

  if (params.search) {
    query = query.or(
      `name.ilike.%${params.search}%,brand.ilike.%${params.search}%,barcode.ilike.%${params.search}%`,
    )
  }
  if (params.category) {
    query = query.eq('category', params.category)
  }

  const { data: products, count, error } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  // Surface errors so they don't silently produce an empty table
  if (error) {
    console.error('[admin/products] getProducts query error:', error.message, error.code)
  }

  return {
    products:   products ?? [],
    total:      count    ?? 0,
    page,
    totalPages: Math.ceil((count ?? 0) / limit),
    error:      error?.message ?? null,
  }
}

async function getCategories(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
) {
  const { data, error } = await supabase
    .from('products')
    .select('category')
    .not('category', 'is', null)

  if (error) {
    console.error('[admin/products] getCategories error:', error.message)
  }

  return [...new Set(data?.map((p: any) => p.category).filter(Boolean))] as string[]
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params   = await searchParams
  const supabase = await createServerSupabaseClient()

  const [{ products, total, page, totalPages, error: fetchError }, categories] =
    await Promise.all([getProducts(supabase, params), getCategories(supabase)])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-gray-600 text-sm">{formatNumber(total)} products in database</p>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-black rounded-xl text-sm font-medium text-white hover:bg-gray-800 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />Add Product
        </Link>
      </div>

      {/* ── Error banner — only shown when the DB query itself failed ── */}
      {fetchError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>
            Failed to load products: <code className="font-mono text-xs">{fetchError}</code>
            {' — check server logs for details.'}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <form className="flex-1 min-w-[200px] max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              name="search"
              defaultValue={params.search}
              placeholder="Search by name, brand, or barcode..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300"
            />
          </div>
        </form>

        {/* FIX: pass currentCategory so the select reflects the active URL param */}
        <CategoryFilter categories={categories} currentCategory={params.category} />
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="text-left text-xs text-gray-500 bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 font-medium">Product</th>
                <th className="px-6 py-4 font-medium">Barcode</th>
                <th className="px-6 py-4 font-medium">Category</th>
                <th className="px-6 py-4 font-medium">Origin</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {products.map((product: any) => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Package className="w-5 h-5 text-gray-400" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-900">{product.name}</p>
                        {product.brand && (
                          <p className="text-xs text-gray-500">{product.brand}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded font-mono">
                      {product.barcode}
                    </code>
                  </td>
                  <td className="px-6 py-4">
                    {product.category ? (
                      <span className="text-sm text-gray-600">{product.category}</span>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">{product.origin_country || '—'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-500">{formatDate(product.created_at)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty state — only shown when there truly are no products (no fetch error) */}
        {products.length === 0 && !fetchError && (
          <div className="text-center py-16">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-500 mb-6">
              {params.search
                ? 'Try a different search term'
                : 'Get started by adding your first product'}
            </p>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-black rounded-xl text-sm font-medium text-white hover:bg-gray-800"
            >
              <Plus className="w-4 h-4" />Add Product
            </Link>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-500">
              Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, total)} of{' '}
              {formatNumber(total)}
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={`/admin/products?page=${page - 1}${params.search ? `&search=${params.search}` : ''}${params.category ? `&category=${params.category}` : ''}`}
                className={`p-2 rounded-lg transition-colors ${
                  page <= 1
                    ? 'text-gray-300 cursor-not-allowed pointer-events-none'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
                aria-disabled={page <= 1}
              >
                <ChevronLeft className="w-5 h-5" />
              </Link>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <Link
                href={`/admin/products?page=${page + 1}${params.search ? `&search=${params.search}` : ''}${params.category ? `&category=${params.category}` : ''}`}
                className={`p-2 rounded-lg transition-colors ${
                  page >= totalPages
                    ? 'text-gray-300 cursor-not-allowed pointer-events-none'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                }`}
                aria-disabled={page >= totalPages}
              >
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}