// FILE: src/lib/utils/search.ts
import { Database } from '@/types/database'

type Product = Database['public']['Tables']['products']['Row']

/**
 * Calculate fuzzy match confidence score (0-100)
 * Based on string similarity using Levenshtein distance
 */
export function calculateConfidenceScore(
  query: string,
  target: string
): number {
  const queryLower = query.toLowerCase().trim()
  const targetLower = target.toLowerCase().trim()

  // Exact match
  if (queryLower === targetLower) return 100

  // Contains exact match
  if (targetLower.includes(queryLower)) {
    const ratio = queryLower.length / targetLower.length
    return Math.round(85 + ratio * 15)
  }

  // Levenshtein distance calculation
  const distance = levenshteinDistance(queryLower, targetLower)
  const maxLength = Math.max(queryLower.length, targetLower.length)
  const similarity = 1 - distance / maxLength

  // Scale to 0-100
  return Math.max(0, Math.round(similarity * 100))
}

/**
 * Levenshtein distance algorithm for string similarity
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = []

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i]
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        )
      }
    }
  }

  return matrix[str2.length][str1.length]
}

/**
 * Calculate overall match score considering multiple fields
 */
export function calculateOverallScore(
  query: string,
  product: Product
): number {
  const nameScore = calculateConfidenceScore(query, product.name)
  const brandScore = product.brand 
    ? calculateConfidenceScore(query, product.brand) 
    : 0
  const barcodeScore = calculateConfidenceScore(query, product.barcode)

  // Weighted average: name (50%), brand (30%), barcode (20%)
  return Math.round(
    nameScore * 0.5 + brandScore * 0.3 + barcodeScore * 0.2
  )
}

/**
 * Normalize search query
 */
export function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, '') // Remove special characters
    .replace(/\s+/g, ' ')     // Normalize whitespace
}