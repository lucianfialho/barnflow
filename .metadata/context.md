# BarnFlow Foundation — Context

**Type**: Next.js App Router project (PWA)
**Specialist**: backend-dev
**Last updated**: 2026-04-30

## Purpose
Foundation layer for BarnFlow stable management system. Provides auth (Supabase OTP), RBAC middleware via proxy.ts, invite/offboarding API routes, and PWA configuration (manifest + service worker).

## Key dependencies
- `@supabase/ssr` — Server-side Supabase client with cookie-based session management for Next.js
- `@supabase/supabase-js` — Admin client (service role) for privileged operations
- `next` 16.2.4 — App Router, Turbopack, proxy.ts (replaces middleware.ts)

## Patterns
- `proxy.ts` (Next.js 16) handles session refresh + RBAC on every request; NOT the sole auth gate
- Dashboard layout (`app/(dashboard)/layout.tsx`) re-validates session server-side (defense against CVE-2025-29927)
- RBAC roles stored in `user.app_metadata.active_role` (server-writable only) — no DB call per request
- Admin operations use `createSupabaseAdminClient()` (service role key, bypasses RLS)

## Notes
- `proxy.ts` exports `proxy` function (not `middleware`) — Next.js 16 rename
- `useSearchParams()` in pages wrapped in Suspense boundary (Next.js 16 build requirement)
- PWA uses manual service worker (`public/sw.js`) + manifest — next-pwa is webpack-based and incompatible with Turbopack
