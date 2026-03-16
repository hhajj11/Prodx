// FILE: src/components/admin/forms/product-edit-form.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Loader2, AlertCircle, CheckCircle, Trash2, Plus, X } from 'lucide-react'


const categories = ['Beverages', 'Dairy', 'Snacks', 'Chocolate', 'Food', 'Personal Care', 'Household', 'Electronics', 'Skincare', 'Hair Care', 'Baby Products', 'Pet Food', 'Medicine', 'Supplements', 'Cleaning Products']

const countries = [
  { code: 'MA', name: 'Morocco' }, 
  { code: 'US', name: 'United States' }, 
  { code: 'FR', name: 'France' }, 
  { code: 'DE', name: 'Germany' }, 
  { code: 'GB', name: 'United Kingdom' }, 
  { code: 'IT', name: 'Italy' }, 
  { code: 'ES', name: 'Spain' }, 
  { code: 'CN', name: 'China' }, 
  { code: 'JP', name: 'Japan' }, 
  { code: 'NL', name: 'Netherlands' },
  { code: 'BE', name: 'Belgium' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'IN', name: 'India' },
  { code: 'KR', name: 'South Korea' },
  { code: 'BR', name: 'Brazil' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'TH', name: 'Thailand' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'SG', name: 'Singapore' },
]

interface ProductEditFormProps { product: any }

export function ProductEditForm({ product }: ProductEditFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  
  const [ingredients, setIngredients] = useState<string[]>(product.ingredients || [])
  const [newIngredient, setNewIngredient] = useState('')
  const [allergens, setAllergens] = useState<string[]>(product.allergens || [])
  const [newAllergen, setNewAllergen] = useState('')
  const [certifications, setCertifications] = useState<string[]>(product.certifications || [])
  const [newCertification, setNewCertification] = useState('')
  
  const [formData, setFormData] = useState({
    barcode: product.barcode || '',
    name: product.name || '',
    brand: product.brand || '',
    category: product.category || '',
    description: product.description || '',
    origin_country: product.origin_country || '',
    manufacturing_country: product.manufacturing_country || '',
    image_url: product.image_url || '',
    weight: product.weight?.toString() || '',
    weight_unit: product.weight_unit || 'g',
    volume: product.volume?.toString() || '',
    volume_unit: product.volume_unit || 'ml',
    price_range: product.price_range || '',
    shelf_life_days: product.shelf_life_days?.toString() || '',
    storage_instructions: product.storage_instructions || '',
    usage_instructions: product.usage_instructions || '',
    warnings: product.warnings || '',
    age_restriction: product.age_restriction?.toString() || '',
    is_organic: product.is_organic || false,
    is_vegan: product.is_vegan || false,
    is_halal: product.is_halal || false,
    is_kosher: product.is_kosher || false,
    is_gluten_free: product.is_gluten_free || false,
    external_source: product.external_source || '',
    external_url: product.external_url || '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)
    
    try {
      const productData = {
        ...formData,
        ingredients: ingredients.length > 0 ? ingredients : null,
        allergens: allergens.length > 0 ? allergens : null,
        certifications: certifications.length > 0 ? certifications : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        volume: formData.volume ? parseFloat(formData.volume) : null,
        shelf_life_days: formData.shelf_life_days ? parseInt(formData.shelf_life_days) : null,
        age_restriction: formData.age_restriction ? parseInt(formData.age_restriction) : null,
      }
      
      const response = await fetch(`/api/admin/products/${product.id}`, { 
        method: 'PATCH', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(productData) 
      })
      
      if (!response.ok) { 
        const data = await response.json()
        throw new Error(data.error || 'Failed to update') 
      }
      
      setSuccess(true)
      router.refresh()
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) { 
      setError(err.message) 
    } finally { 
      setLoading(false) 
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Failed to delete')
      router.push('/admin/products')
    } catch (err: any) { 
      setError(err.message)
      setDeleting(false) 
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const addItem = (list: string[], setList: (items: string[]) => void, newItem: string, setNewItem: (item: string) => void) => {
    if (newItem.trim() && !list.includes(newItem.trim())) {
      setList([...list, newItem.trim()])
      setNewItem('')
    }
  }

  const removeItem = (list: string[], setList: (items: string[]) => void, index: number) => {
    setList(list.filter((_, i) => i !== index))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      {success && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-700">Product updated successfully!</p>
        </div>
      )}

      {/* Basic Information */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Basic Information</h2>
        <div className="grid gap-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Barcode *</label>
              <input type="text" name="barcode" value={formData.barcode} onChange={handleChange} required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
              <input type="text" name="brand" value={formData.brand} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select name="category" value={formData.category} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white">
                <option value="" className="text-gray-500">Select category</option>
                {categories.map(cat => <option key={cat} value={cat} className="text-gray-900">{cat}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
          </div>
        </div>
      </div>

      {/* Origin */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Origin & Manufacturing</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Origin Country</label>
            <select name="origin_country" value={formData.origin_country} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white">
              <option value="" className="text-gray-500">Select country</option>
              {countries.map(c => <option key={c.code} value={c.code} className="text-gray-900">{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Manufacturing Country</label>
            <select name="manufacturing_country" value={formData.manufacturing_country} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white">
              <option value="" className="text-gray-500">Select country</option>
              {countries.map(c => <option key={c.code} value={c.code} className="text-gray-900">{c.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Specifications */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Specifications</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Weight</label>
            <div className="flex gap-2">
              <input type="number" name="weight" value={formData.weight} onChange={handleChange} className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              <select name="weight_unit" value={formData.weight_unit} onChange={handleChange} className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none">
                <option value="g">g</option>
                <option value="kg">kg</option>
                <option value="oz">oz</option>
                <option value="lb">lb</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Volume</label>
            <div className="flex gap-2">
              <input type="number" name="volume" value={formData.volume} onChange={handleChange} className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              <select name="volume_unit" value={formData.volume_unit} onChange={handleChange} className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none">
                <option value="ml">ml</option>
                <option value="l">L</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
            <input type="text" name="price_range" value={formData.price_range} onChange={handleChange} placeholder="e.g., $5-$10" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shelf Life (days)</label>
            <input type="number" name="shelf_life_days" value={formData.shelf_life_days} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
          </div>
        </div>
      </div>

      {/* Ingredients */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Ingredients</h2>
        <div className="space-y-4">
          <div className="flex gap-2">
            <input type="text" value={newIngredient} onChange={(e) => setNewIngredient(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addItem(ingredients, setIngredients, newIngredient, setNewIngredient))} placeholder="Add ingredient..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            <button type="button" onClick={() => addItem(ingredients, setIngredients, newIngredient, setNewIngredient)} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          {ingredients.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {ingredients.map((ing, index) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-200">
                  {ing}
                  <button type="button" onClick={() => removeItem(ingredients, setIngredients, index)} className="hover:text-blue-900"><X className="w-4 h-4" /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Allergens */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Allergens</h2>
        <div className="space-y-4">
          <div className="flex gap-2">
            <input type="text" value={newAllergen} onChange={(e) => setNewAllergen(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addItem(allergens, setAllergens, newAllergen, setNewAllergen))} placeholder="Add allergen..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            <button type="button" onClick={() => addItem(allergens, setAllergens, newAllergen, setNewAllergen)} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          {allergens.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {allergens.map((allergen, index) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm border border-red-200">
                  {allergen}
                  <button type="button" onClick={() => removeItem(allergens, setAllergens, index)} className="hover:text-red-900"><X className="w-4 h-4" /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Certifications & Dietary */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Certifications & Dietary</h2>
        
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Certifications</label>
          <div className="flex gap-2 mb-3">
            <input type="text" value={newCertification} onChange={(e) => setNewCertification(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addItem(certifications, setCertifications, newCertification, setNewCertification))} placeholder="Add certification..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            <button type="button" onClick={() => addItem(certifications, setCertifications, newCertification, setNewCertification)} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          {certifications.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {certifications.map((cert, index) => (
                <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm border border-green-200">
                  {cert}
                  <button type="button" onClick={() => removeItem(certifications, setCertifications, index)} className="hover:text-green-900"><X className="w-4 h-4" /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { name: 'is_organic', label: 'Organic' },
            { name: 'is_vegan', label: 'Vegan' },
            { name: 'is_halal', label: 'Halal' },
            { name: 'is_kosher', label: 'Kosher' },
            { name: 'is_gluten_free', label: 'Gluten Free' },
          ].map(item => (
            <label key={item.name} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name={item.name} checked={(formData as any)[item.name]} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Safety & Instructions */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Safety & Instructions</h2>
        <div className="grid gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Storage Instructions</label>
            <textarea name="storage_instructions" value={formData.storage_instructions} onChange={handleChange} rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Usage Instructions</label>
            <textarea name="usage_instructions" value={formData.usage_instructions} onChange={handleChange} rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Warnings</label>
            <textarea name="warnings" value={formData.warnings} onChange={handleChange} rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
          </div>
          <div className="max-w-xs">
            <label className="block text-sm font-medium text-gray-700 mb-2">Age Restriction</label>
            <input type="number" name="age_restriction" value={formData.age_restriction} onChange={handleChange} placeholder="Minimum age" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
          </div>
        </div>
      </div>

      {/* Image */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Product Image</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
          <input type="url" name="image_url" value={formData.image_url} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
        </div>
        {formData.image_url && (
          <div className="mt-4">
            <img src={formData.image_url} alt="Preview" className="w-32 h-32 object-cover rounded-xl bg-gray-100 border border-gray-200" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
          </div>
        )}
      </div>

      {/* External Source */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">External Source</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Source Name</label>
            <input type="text" name="external_source" value={formData.external_source} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Source URL</label>
            <input type="url" name="external_url" value={formData.external_url} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4">
        <button type="button" onClick={handleDelete} disabled={deleting} className="inline-flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50">
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete Product
        </button>
        <button type="submit" disabled={loading} className="inline-flex items-center gap-2 px-6 py-3 bg-black rounded-xl text-sm font-medium text-white hover:bg-gray-800 shadow-sm disabled:opacity-50">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><Save className="w-4 h-4" />Save Changes</>}
        </button>
      </div>
    </form>
  )
}
