import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { hasPermission, getRequiredRole, isValidRole, type Role } from '@/lib/auth/rbac'

// Paths that don't require authentication
const PUBLIC_PATHS = ['/auth/login', '/auth/verify', '/auth/callback', '/offline']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Always refresh the Supabase session cookie (required on every request)
  const { supabaseResponse, user } = await updateSession(request)

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return supabaseResponse
  }

  // Unauthenticated → redirect to login, preserving destination
  if (!user) {
    const loginUrl = new URL('/auth/login', request.url)
    loginUrl.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // RBAC check: role stored in app_metadata (server-writable only, trusted)
  // NOTE: proxy is not the sole auth gate — Route Handlers re-validate independently (CVE-2025-29927)
  const requiredRole = getRequiredRole(pathname)
  if (requiredRole) {
    const rawRole = user.app_metadata?.active_role as string | undefined
    if (!rawRole || !isValidRole(rawRole) || !hasPermission(rawRole as Role, requiredRole)) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|manifest\\.json).*)'],
}
