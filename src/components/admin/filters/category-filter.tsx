// FILE: src/components/admin/filters/category-filter.tsx
'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface CategoryFilterProps {
  categories: string[]
  currentCategory?: string
}

export function CategoryFilter({ categories, currentCategory }: CategoryFilterProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString())
    
    if (e.target.value) {
      params.set('category', e.target.value)
    } else {
      params.delete('category')
    }
    
    // Reset to page 1 when filtering
    params.delete('page')
    
    router.push(`/admin/products?${params.toString()}`)
  }

  return (
    <select 
      value={currentCategory || ''} 
      onChange={handleChange}
      className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 cursor-pointer"
    >
      <option value="">All Categories</option>
      {categories.map(cat => (
        <option key={cat} value={cat}>{cat}</option>
      ))}
    </select>
  )
}
