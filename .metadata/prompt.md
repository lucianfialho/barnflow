# BarnFlow Foundation — Origin

**Issue**: #1 — PRP-01: Foundation — Next.js PWA, Supabase, OTP Auth, RBAC & Invite System
**Specialist**: backend-dev
**Date**: 2026-04-30

## Request
- Next.js 15 App Router as PWA with offline support
- Supabase OTP/magic-link authentication
- RBAC with 4 roles: owner, manager, groom, professional
- Invite system (single-use tokens, 72h expiry)
- Offboarding: set removed_at + invalidate sessions immediately

## Key decisions
- Used `proxy.ts` instead of `middleware.ts` (Next.js 16 breaking change)
- Roles stored in `app_metadata` to avoid DB call on every proxied request
- Manual service worker instead of next-pwa (Turbopack incompatibility)
- Admin client uses service role key for privileged writes (invite accept, offboarding)
- Dashboard layout re-validates auth server-side as second layer of defense
