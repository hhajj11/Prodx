// FILE: src/app/dashboard/history/page.tsx
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { History, Package, ArrowLeft, Camera, Keyboard } from 'lucide-react'

export default async function HistoryPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: scans } = await supabase
    .from('scan_history')
    .select('*, products(*)')
    .eq('user_id', user.id)
    .order('scanned_at', { ascending: false })
    .limit(50)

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
          <History className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Scan History</h1>
        </div>

        {scans && scans.length > 0 ? (
          <div className="space-y-4">
            {scans.map((scan) => (
              <div
                key={scan.id}
                className="p-6 border border-border rounded-lg bg-card"
              >
                <div className="flex gap-4">
                  {/* Product Image */}
                  <div className="flex-shrink-0">
                    {scan.products?.image_url ? (
                      <img
                        src={scan.products.image_url}
                        alt={scan.products.name}
                        className="w-20 h-20 object-contain rounded-md border border-border"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-secondary rounded-md border border-border flex items-center justify-center">
                        <Package className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Scan Info */}
                  <div className="flex-1">
                    {scan.products ? (
                      <Link
                        href={`/products/${scan.products.id}`}
                        className="font-semibold text-lg hover:text-primary transition-colors"
                      >
                        {scan.products.name}
                      </Link>
                    ) : (
                      <p className="font-semibold text-lg text-muted-foreground">
                        Unknown Product
                      </p>
                    )}
                    
                    {scan.products?.brand && (
                      <p className="text-muted-foreground text-sm mb-2">
                        {scan.products.brand}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <span className="font-mono">{scan.barcode}</span>
                      <span className="flex items-center gap-1">
                        {scan.scan_method === 'camera' ? (
                          <>
                            <Camera className="w-4 h-4" />
                            Camera
                          </>
                        ) : (
                          <>
                            <Keyboard className="w-4 h-4" />
                            Manual
                          </>
                        )}
                      </span>
                      <span>
                        {new Date(scan.scanned_at).toLocaleString()}
                      </span>
                    </div>

                    {scan.trust_score && (
                      <div className="mt-2">
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                          Trust Score: {scan.trust_score}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <History className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No scan history</h3>
            <p className="text-muted-foreground mb-6">
              Start scanning products to build your history
            </p>
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              Start Scanning
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}