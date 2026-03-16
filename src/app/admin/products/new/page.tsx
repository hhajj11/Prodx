// FILE: src/app/admin/products/new/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Package, Loader2, AlertCircle, CheckCircle, Plus, X, Info } from 'lucide-react'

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
  { code: 'AT', name: 'Austria' },
  { code: 'PT', name: 'Portugal' },
  { code: 'PL', name: 'Poland' },
  { code: 'SE', name: 'Sweden' },
  { code: 'DK', name: 'Denmark' },
  { code: 'NO', name: 'Norway' },
  { code: 'FI', name: 'Finland' },
  { code: 'IE', name: 'Ireland' },
  { code: 'GR', name: 'Greece' },
  { code: 'TR', name: 'Turkey' },
  { code: 'RU', name: 'Russia' },
  { code: 'IN', name: 'India' },
  { code: 'KR', name: 'South Korea' },
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'CA', name: 'Canada' },
  { code: 'MX', name: 'Mexico' },
  { code: 'BR', name: 'Brazil' },
  { code: 'AR', name: 'Argentina' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'EG', name: 'Egypt' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'TH', name: 'Thailand' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'PH', name: 'Philippines' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'HK', name: 'Hong Kong' },
]

export default function NewProductPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [ingredients, setIngredients] = useState<string[]>([])
  const [newIngredient, setNewIngredient] = useState('')
  const [allergens, setAllergens] = useState<string[]>([])
  const [newAllergen, setNewAllergen] = useState('')
  const [certifications, setCertifications] = useState<string[]>([])
  const [newCertification, setNewCertification] = useState('')
  
  const [formData, setFormData] = useState({
    barcode: '',
    name: '',
    brand: '',
    category: '',
    description: '',
    origin_country: '',
    manufacturing_country: '',
    image_url: '',
    // Additional fields for comprehensive product info
    weight: '',
    weight_unit: 'g',
    volume: '',
    volume_unit: 'ml',
    price_range: '',
    shelf_life_days: '',
    storage_instructions: '',
    usage_instructions: '',
    warnings: '',
    age_restriction: '',
    is_organic: false,
    is_vegan: false,
    is_halal: false,
    is_kosher: false,
    is_gluten_free: false,
    external_source: '',
    external_url: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      // Prepare the data with all fields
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
      
      const response = await fetch('/api/admin/products', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(productData) 
      })
      
      if (!response.ok) { 
        const data = await response.json()
        throw new Error(data.error || 'Failed to create product') 
      }
      
      const { product } = await response.json()
      setSuccess(true)
      setTimeout(() => router.push(`/admin/products/${product.id}`), 1500)
    } catch (err: any) { 
      setError(err.message) 
    } finally { 
      setLoading(false) 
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

  const addIngredient = () => {
    if (newIngredient.trim() && !ingredients.includes(newIngredient.trim())) {
      setIngredients([...ingredients, newIngredient.trim()])
      setNewIngredient('')
    }
  }

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index))
  }

  const addAllergen = () => {
    if (newAllergen.trim() && !allergens.includes(newAllergen.trim())) {
      setAllergens([...allergens, newAllergen.trim()])
      setNewAllergen('')
    }
  }

  const removeAllergen = (index: number) => {
    setAllergens(allergens.filter((_, i) => i !== index))
  }

  const addCertification = () => {
    if (newCertification.trim() && !certifications.includes(newCertification.trim())) {
      setCertifications([...certifications, newCertification.trim()])
      setNewCertification('')
    }
  }

  const removeCertification = (index: number) => {
    setCertifications(certifications.filter((_, i) => i !== index))
  }

  if (success) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Created!</h2>
        <p className="text-gray-500">Redirecting to product details...</p>
      </div>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/admin/products" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />Back to products
      </Link>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Basic Information */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />Basic Information
          </h2>
          <div className="grid gap-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Barcode *</label>
                <input type="text" name="barcode" value={formData.barcode} onChange={handleChange} placeholder="e.g., 6111000283015" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g., Sidi Ali Natural Mineral Water" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
                <input type="text" name="brand" value={formData.brand} onChange={handleChange} placeholder="e.g., Sidi Ali" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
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
              <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Product description..." rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
            </div>
          </div>
        </div>

        {/* Origin Information */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Origin & Manufacturing</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Origin Country</label>
              <select name="origin_country" value={formData.origin_country} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white">
                <option value="" className="text-gray-500">Select country</option>
                {countries.map(c => <option key={c.code} value={c.code} className="text-gray-900">{c.name} ({c.code})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Manufacturing Country</label>
              <select name="manufacturing_country" value={formData.manufacturing_country} onChange={handleChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white">
                <option value="" className="text-gray-500">Select country</option>
                {countries.map(c => <option key={c.code} value={c.code} className="text-gray-900">{c.name} ({c.code})</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Product Specifications */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Specifications</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Weight</label>
              <div className="flex gap-2">
                <input type="number" name="weight" value={formData.weight} onChange={handleChange} placeholder="e.g., 500" className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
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
                <input type="number" name="volume" value={formData.volume} onChange={handleChange} placeholder="e.g., 1000" className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
                <select name="volume_unit" value={formData.volume_unit} onChange={handleChange} className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none">
                  <option value="ml">ml</option>
                  <option value="l">L</option>
                  <option value="fl_oz">fl oz</option>
                  <option value="gal">gal</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
              <input type="text" name="price_range" value={formData.price_range} onChange={handleChange} placeholder="e.g., $5-$10" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Shelf Life (days)</label>
              <input type="number" name="shelf_life_days" value={formData.shelf_life_days} onChange={handleChange} placeholder="e.g., 365" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
          </div>
        </div>

        {/* Ingredients */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Ingredients</h2>
          <div className="space-y-4">
            <div className="flex gap-2">
              <input type="text" value={newIngredient} onChange={(e) => setNewIngredient(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addIngredient())} placeholder="Add ingredient..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              <button type="button" onClick={addIngredient} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {ingredients.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {ingredients.map((ing, index) => (
                  <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-200">
                    {ing}
                    <button type="button" onClick={() => removeIngredient(index)} className="hover:text-blue-900">
                      <X className="w-4 h-4" />
                    </button>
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
              <input type="text" value={newAllergen} onChange={(e) => setNewAllergen(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAllergen())} placeholder="Add allergen (e.g., Peanuts, Milk, Gluten)..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              <button type="button" onClick={addAllergen} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {allergens.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {allergens.map((allergen, index) => (
                  <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm border border-red-200">
                    {allergen}
                    <button type="button" onClick={() => removeAllergen(index)} className="hover:text-red-900">
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Certifications & Dietary Info */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Certifications & Dietary Information</h2>
          
          {/* Certifications */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Certifications</label>
            <div className="flex gap-2 mb-3">
              <input type="text" value={newCertification} onChange={(e) => setNewCertification(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCertification())} placeholder="Add certification (e.g., ISO 9001, FDA Approved)..." className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              <button type="button" onClick={addCertification} className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-200 transition-colors">
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {certifications.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {certifications.map((cert, index) => (
                  <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm border border-green-200">
                    {cert}
                    <button type="button" onClick={() => removeCertification(index)} className="hover:text-green-900">
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Dietary Checkboxes */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name="is_organic" checked={formData.is_organic} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">Organic</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name="is_vegan" checked={formData.is_vegan} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">Vegan</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name="is_halal" checked={formData.is_halal} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">Halal</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name="is_kosher" checked={formData.is_kosher} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">Kosher</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
              <input type="checkbox" name="is_gluten_free" checked={formData.is_gluten_free} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
              <span className="text-sm font-medium text-gray-700">Gluten Free</span>
            </label>
          </div>
        </div>

        {/* Safety & Instructions */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Safety & Instructions</h2>
          <div className="grid gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Storage Instructions</label>
              <textarea name="storage_instructions" value={formData.storage_instructions} onChange={handleChange} placeholder="e.g., Store in a cool, dry place away from direct sunlight..." rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Usage Instructions</label>
              <textarea name="usage_instructions" value={formData.usage_instructions} onChange={handleChange} placeholder="How to use this product..." rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Warnings</label>
              <textarea name="warnings" value={formData.warnings} onChange={handleChange} placeholder="Any warnings or precautions..." rows={2} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white resize-none" />
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Age Restriction (minimum age)</label>
                <input type="number" name="age_restriction" value={formData.age_restriction} onChange={handleChange} placeholder="e.g., 18" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Product Image */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Product Image</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
            <input type="url" name="image_url" value={formData.image_url} onChange={handleChange} placeholder="https://example.com/image.jpg" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            <p className="text-xs text-gray-500 mt-2">Enter a direct URL to the product image.</p>
          </div>
          {formData.image_url && (
            <div className="mt-4">
              <p className="text-sm text-gray-600 mb-2">Preview:</p>
              <img src={formData.image_url} alt="Preview" className="w-32 h-32 object-cover rounded-xl bg-gray-100 border border-gray-200" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
            </div>
          )}
        </div>

        {/* External Source (optional) */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">External Source (Optional)</h2>
          <p className="text-sm text-gray-500 mb-6">If this product data comes from an external source, provide attribution.</p>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Source Name</label>
              <input type="text" name="external_source" value={formData.external_source} onChange={handleChange} placeholder="e.g., Open Food Facts" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Source URL</label>
              <input type="url" name="external_url" value={formData.external_url} onChange={handleChange} placeholder="https://..." className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-gray-300 focus:bg-white" />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-4 pt-4">
          <Link href="/admin/products" className="px-6 py-3 text-gray-500 hover:text-gray-900 transition-colors">Cancel</Link>
          <button type="submit" disabled={loading} className="inline-flex items-center gap-2 px-6 py-3 bg-black rounded-xl text-sm font-medium text-white hover:bg-gray-800 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Create Product
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
