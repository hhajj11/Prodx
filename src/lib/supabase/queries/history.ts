// FILE: src/lib/supabase/queries/history.ts
// Database operations for scan history, search history, and favourites

import { createClient } from '@/lib/supabase/client'

// ── Types ─────────────────────────────────────────────────────────────────

export interface ScanHistoryEntry {
  id: string
  user_id: string
  product_id: string | null
  barcode: string
  scanned_at: string
  scan_method: string | null
  trust_score: number | null
  counterfeit_risk: string | null
  // Joined product data
  product?: {
    id: string
    name: string
    brand: string | null
    image_url: string | null
    category: string | null
  } | null
}

export interface SearchHistoryEntry {
  id: string
  user_id: string
  query: string
  results_count: number
  searched_at: string
}

export interface FavouriteEntry {
  id: string
  user_id: string
  product_id: string
  created_at: string
  product?: {
    id: string
    name: string
    brand: string | null
    image_url: string | null
    barcode: string
    category: string | null
  } | null
}

// ── Scan History ──────────────────────────────────────────────────────────

export async function getScanHistory(
  userId: string,
  limit = 50,
): Promise<ScanHistoryEntry[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('scan_history')
    .select(`
      id, user_id, product_id, barcode, scanned_at, scan_method, trust_score, counterfeit_risk,
      product:products (id, name, brand, image_url, category)
    `)
    .eq('user_id', userId)
    .order('scanned_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[getScanHistory]', error)
    return []
  }
  return (data ?? []) as unknown as ScanHistoryEntry[]
}

export async function addScanHistory(entry: {
  user_id: string
  product_id: string | null
  barcode: string
  scan_method?: string
  trust_score?: number
  counterfeit_risk?: string
}): Promise<{ success: boolean; id?: string }> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('scan_history')
    .insert({
      ...entry,
      scanned_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (error) {
    console.error('[addScanHistory]', error)
    return { success: false }
  }
  return { success: true, id: data?.id }
}

// ── Search History ────────────────────────────────────────────────────────

export async function getSearchHistory(
  userId: string,
  limit = 30,
): Promise<SearchHistoryEntry[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('search_history')
    .select('*')
    .eq('user_id', userId)
    .order('searched_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[getSearchHistory]', error)
    return []
  }
  return data ?? []
}

export async function addSearchHistory(entry: {
  user_id: string
  query: string
  results_count: number
}): Promise<{ success: boolean }> {
  const supabase = createClient()
  const { error } = await supabase
    .from('search_history')
    .insert({
      ...entry,
      searched_at: new Date().toISOString(),
    })

  if (error) {
    console.error('[addSearchHistory]', error)
    return { success: false }
  }
  return { success: true }
}

export async function clearSearchHistory(userId: string): Promise<{ success: boolean }> {
  const supabase = createClient()
  const { error } = await supabase
    .from('search_history')
    .delete()
    .eq('user_id', userId)

  if (error) return { success: false }
  return { success: true }
}

// ── Favourites ────────────────────────────────────────────────────────────

export async function getFavourites(
  userId: string,
  limit = 50,
): Promise<FavouriteEntry[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('favourites')
    .select(`
      id, user_id, product_id, created_at,
      product:products (id, name, brand, image_url, barcode, category)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[getFavourites]', error)
    return []
  }
  return (data ?? []) as unknown as FavouriteEntry[]
}

export async function addFavourite(
  userId: string,
  productId: string,
): Promise<{ success: boolean; id?: string }> {
  const supabase = createClient()

  // Check if already favourited
  const { data: existing } = await supabase
    .from('favourites')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .single()

  if (existing) return { success: true, id: existing.id }

  const { data, error } = await supabase
    .from('favourites')
    .insert({
      user_id: userId,
      product_id: productId,
      created_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (error) {
    console.error('[addFavourite]', error)
    return { success: false }
  }
  return { success: true, id: data?.id }
}

export async function removeFavourite(
  userId: string,
  productId: string,
): Promise<{ success: boolean }> {
  const supabase = createClient()
  const { error } = await supabase
    .from('favourites')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId)

  if (error) return { success: false }
  return { success: true }
}

export async function isFavourited(
  userId: string,
  productId: string,
): Promise<boolean> {
  const supabase = createClient()
  const { data } = await supabase
    .from('favourites')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .single()

  return !!data
}

// ── User Insights (computed from history) ─────────────────────────────────

export interface UserInsights {
  totalScans: number
  totalFavourites: number
  recentScans: number  // last 7 days
  topCategories: { category: string; count: number }[]
  riskDistribution: { low: number; medium: number; high: number }
  averageTrustScore: number | null
  patterns: string[]  // human-readable insights
}

export async function getUserInsights(userId: string): Promise<UserInsights> {
  const supabase = createClient()

  // Fetch scan history with products
  const { data: scans } = await supabase
    .from('scan_history')
    .select(`
      id, scanned_at, trust_score, counterfeit_risk,
      product:products (category)
    `)
    .eq('user_id', userId)
    .order('scanned_at', { ascending: false })
    .limit(200)

  // Fetch favourites count
  const { count: favCount } = await supabase
    .from('favourites')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)

  const scanList = (scans ?? []) as unknown as Array<{
    id: string
    scanned_at: string
    trust_score: number | null
    counterfeit_risk: string | null
    product: { category: string | null } | null
  }>

  // Recent scans (last 7 days)
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const recentScans = scanList.filter(s => new Date(s.scanned_at) >= weekAgo).length

  // Category distribution
  const catMap = new Map<string, number>()
  scanList.forEach(s => {
    const cat = s.product?.category ?? 'Unknown'
    catMap.set(cat, (catMap.get(cat) ?? 0) + 1)
  })
  const topCategories = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  // Risk distribution
  const riskDistribution = { low: 0, medium: 0, high: 0 }
  scanList.forEach(s => {
    const risk = s.counterfeit_risk as 'low' | 'medium' | 'high'
    if (risk && riskDistribution[risk] !== undefined) {
      riskDistribution[risk]++
    }
  })

  // Average trust score
  const trustScores = scanList.map(s => s.trust_score).filter((s): s is number => s !== null)
  const averageTrustScore = trustScores.length > 0
    ? Math.round(trustScores.reduce((a, b) => a + b, 0) / trustScores.length)
    : null

  // Generate patterns
  const patterns: string[] = []
  if (scanList.length > 0) {
    if (topCategories[0]) {
      patterns.push(`You mostly scan ${topCategories[0].category.toLowerCase()} products (${topCategories[0].count} times)`)
    }
    if (averageTrustScore !== null) {
      if (averageTrustScore >= 75) patterns.push('Your scanned products have a high average trust score')
      else if (averageTrustScore < 50) patterns.push('Many of your scanned products have lower trust scores — consider verified alternatives')
    }
    if (riskDistribution.high > scanList.length * 0.3) {
      patterns.push('Over 30% of your scans show high counterfeit risk — buy from authorized retailers')
    }
    if (recentScans > 10) {
      patterns.push(`You've been active — ${recentScans} scans in the last week`)
    }
  }

  return {
    totalScans: scanList.length,
    totalFavourites: favCount ?? 0,
    recentScans,
    topCategories,
    riskDistribution,
    averageTrustScore,
    patterns,
  }
}