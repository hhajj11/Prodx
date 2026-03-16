// FILE: src/app/dashboard/favourites/page.tsx
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Heart, Package, ArrowLeft } from 'lucide-react'

export default async function FavouritesPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: favourites } = await supabase
    .from('favourites')
    .select('*, products(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            ProdX
          </Link>
          <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <Heart className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Your Favourites</h1>
        </div>

        {favourites && favourites.length > 0 ? (
          <div className="space-y-4">
            {favourites.map((fav) => (
              <Link
                key={fav.id}
                href={`/products/${fav.products.id}`}
                className="block p-6 border border-border rounded-lg bg-card hover:shadow-lg transition-all hover:-translate-y-1"
              >
                <div className="flex gap-4">
                  {/* Product Image */}
                  <div className="flex-shrink-0">
                    {fav.products.image_url ? (
                      <img
                        src={fav.products.image_url}
                        alt={fav.products.name}
                        className="w-24 h-24 object-contain rounded-md border border-border"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-secondary rounded-md border border-border flex items-center justify-center">
                        <Package className="w-10 h-10 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      {fav.products.name}
                    </h3>
                    {fav.products.brand && (
                      <p className="text-muted-foreground mb-2">
                        {fav.products.brand}
                      </p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="font-mono">{fav.products.barcode}</span>
                      <span>
                        Added {new Date(fav.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No favourites yet</h3>
            <p className="text-muted-foreground mb-6">
              Start adding products to your favourites list
            </p>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              Browse Products
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}