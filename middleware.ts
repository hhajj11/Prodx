// FILE: src/middleware.ts
// v4 — Vercel Production Fix
// 
// Key changes:
// 1. Simplified matcher pattern for Vercel edge runtime compatibility
// 2. Explicit negation patterns for static assets
// 3. Proper session refresh on every page navigation
//
// The updated matcher explicitly excludes:
// - API routes
// - Static assets (_next/static, _next/image)
// - Common static files (favicon, images, fonts, stylesheets, scripts)
// - Files with extensions in specific directories
//
// This ensures middleware runs on ALL page navigations where session
// refresh is needed, while skipping expensive static asset checks.

import { updateSession } from '@/lib/supabase/middleware'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // Match all routes except:
    // - api/* (handled by Next.js API auth)
    // - _next/static/* (static assets)
    // - _next/image/* (image optimization)
    // - favicon.ico (favicon)
    // - *.png, *.jpg, etc. (static images)
    // - *.svg, *.webp, etc. (vector/image formats)
    // - *.css, *.js, *.woff, *.woff2, *.ttf, *.eot (stylesheets, scripts, fonts)
    // 
    // Pattern breakdown:
    // (?!api/) — negative lookahead: not /api/*
    // (?!_next/static) — negative lookahead: not /_next/static/*
    // (?!_next/image) — negative lookahead: not /_next/image/*
    // (?!.*\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot)$) — no file extension
    '/((?!api/|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot)$).*)',
  ],
}