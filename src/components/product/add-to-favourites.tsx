'use client'

import { useState } from 'react'
import { Heart, Loader2 } from 'lucide-react'

interface AddToFavouritesButtonProps {
  productId: string
  initialFavourited: boolean
}

export function AddToFavouritesButton({ productId, initialFavourited }: AddToFavouritesButtonProps) {
  const [isFavourited, setIsFavourited] = useState(initialFavourited)
  const [isLoading, setIsLoading] = useState(false)

  const toggleFavourite = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/favourites', {
        method: isFavourited ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId }),
      })

      if (response.ok) {
        setIsFavourited(!isFavourited)
      }
    } catch (error) {
      console.error('Failed to toggle favourite:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={toggleFavourite}
      disabled={isLoading}
      className={`p-3 rounded-xl border-2 transition-all ${
        isFavourited
          ? 'bg-red-50 border-red-300 text-red-500 hover:bg-red-100'
          : 'bg-white border-gray-200 text-gray-400 hover:text-red-500 hover:bg-red-50 hover:border-red-300'
      } disabled:opacity-50`}
      title={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
    >
      {isLoading ? (
        <Loader2 className="w-6 h-6 animate-spin" />
      ) : (
        <Heart className={`w-6 h-6 ${isFavourited ? 'fill-current' : ''}`} />
      )}
    </button>
  )
}
