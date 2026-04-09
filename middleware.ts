// FILE: src/middleware.ts
// v2 — No changes to structure; the fix lives in src/lib/supabase/middleware.ts
import { updateSession } from '@/lib/supabase/middleware'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static, _next/image, favicon, images
     * - api routes (they handle their own auth)
     * - any file with an extension
     * This prevents the middleware from running on static assets and API
     * routes, which was causing unnecessary getUser() calls and occasional
     * rate-limit warnings on Supabase.
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|woff|woff2|ttf|eot)$).*)',
  ],
}