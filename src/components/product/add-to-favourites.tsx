// FILE: src/components/product/add-to-favourites.tsx
'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'
import { addFavourite, removeFavourite } from '@/lib/supabase/queries/history'

interface Props {
  productId: string
  initialFavourited?: boolean
}

export function AddToFavouritesButton({ productId, initialFavourited = false }: Props) {
  const { user } = useAuth()
  const [favourited, setFavourited] = useState(initialFavourited)
  const [loading, setLoading] = useState(false)

  if (!user) return null

  const handleToggle = async () => {
    setLoading(true)
    try {
      if (favourited) {
        await removeFavourite(user.id, productId)
        setFavourited(false)
      } else {
        await addFavourite(user.id, productId)
        setFavourited(true)
      }
    } catch (err) {
      console.error('[favourites]', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      aria-label={favourited ? 'Remove from favourites' : 'Add to favourites'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 42,
        height: 42,
        borderRadius: 12,
        background: favourited ? 'rgba(225,29,72,.08)' : '#faf8f5',
        border: `1px solid ${favourited ? 'rgba(225,29,72,.2)' : '#ede8e0'}`,
        cursor: loading ? 'wait' : 'pointer',
        transition: 'all .2s',
        flexShrink: 0,
      }}
    >
      <Heart
        size={18}
        color={favourited ? '#E11D48' : '#c9c2b8'}
        fill={favourited ? '#E11D48' : 'none'}
        style={{ transition: 'all .2s' }}
      />
    </button>
  )
}