// FILE: src/lib/auth/routes.ts

/**
 * Centralised route helpers for auth-aware navigation.
 * Use these instead of hardcoding paths in UI components.
 *
 * FIX: buildProductPath now returns /products/[id] (with 's')
 * to match the actual file at src/app/products/[id]/page.tsx
 */

/** Canonical path for a product detail page. */
export function buildProductPath(productId: string): string {
  return `/products/${productId}`
}

/**
 * Build a login URL that redirects back to `next` after sign-in.
 * Uses the ?next= convention consumed by the auth callback and login page.
 */
export function buildLoginPath(next: string): string {
  return `/auth/login?next=${encodeURIComponent(next)}`
}

/** Scan page path. */
export const SCAN_PATH = '/scan' as const

/** Search page path. */
export const SEARCH_PATH = '/search' as const

/** Dashboard path. */
export const DASHBOARD_PATH = '/dashboard' as const