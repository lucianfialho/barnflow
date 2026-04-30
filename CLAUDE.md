# BarnFlow

Stable management system for high-performance horses (Salto/Equitação).

## Stack
- **Framework**: Next.js 16 App Router (Turbopack)
- **Auth/DB**: Supabase (OTP auth, Postgres, Realtime)
- **Styling**: Tailwind CSS v4
- **Tests**: Vitest
- **Deploy**: Vercel

## Key conventions
- `proxy.ts` at root — Next.js 16 replacement for middleware.ts
- Route Handlers in `app/api/` re-validate auth independently (CVE-2025-29927 defense)
- Admin Supabase client (`createSupabaseAdminClient`) bypasses RLS — use only in trusted Route Handlers
- RBAC roles live in `user.app_metadata.active_role` (set server-side on invite accept)

## Commands
- `npm run dev` — dev server
- `npm test` — vitest run
- `npm run build` — production build

## Component Registry
<!-- context-sync: auto-generated -->
| Path | Summary |
|------|---------|
| [`./`](./) | BarnFlow Foundation (Next.js 16 App Router PWA, backend-dev, 2026-04-30) — Auth (Supabase OTP), RBAC via proxy.ts, invite/offboard API routes, manual PWA service worker. Deps: @supabase/ssr, @supabase/supabase-js, next@16. |
| [`components/board/`](components/board/) | Board Components (React Client Components, frontend-dev, 2026-04-30) — KanbanBoard (DnD orchestrator), KanbanColumn (droppable), HorseCard (sortable card), types. Deps: @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities. |
<!-- /context-sync -->
