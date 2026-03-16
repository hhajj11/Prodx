'use client'

type CategoryFilterProps = {
  categories: string[]
  defaultValue?: string
}

export function CategoryFilter({ categories, defaultValue }: CategoryFilterProps) {
  return (
    <select
      name="category"
      defaultValue={defaultValue}
      onChange={(e) => {
        const url = new URL(window.location.href)
        if (e.target.value) {
          url.searchParams.set('category', e.target.value)
        } else {
          url.searchParams.delete('category')
        }
        window.location.href = url.toString()
      }}
      className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 cursor-pointer"
    >
      <option value="" className="text-gray-900">All Categories</option>
      {categories.map((cat) => (
        <option key={cat} value={cat} className="text-gray-900">{cat}</option>
      ))}
    </select>
  )
}
