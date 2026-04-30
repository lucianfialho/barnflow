import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { KanbanBoard } from '@/components/board/KanbanBoard'
import type { Horse } from '@/components/board/types'

const DRAGGABLE_ROLES = ['owner', 'manager', 'groom']

export default async function BoardPage() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const stableId = user.app_metadata?.active_stable_id as string | undefined
  if (!stableId) {
    return (
      <main className="p-6">
        <p className="text-slate-400">You are not part of any stable yet.</p>
      </main>
    )
  }

  const { data: horses } = await supabase
    .from('horses')
    .select('id, name, breed, photo_url, current_status, color_tag, has_alert, created_at')
    .eq('stable_id', stableId)
    .is('archived_at', null)
    .order('name')

  const role = user.app_metadata?.active_role as string | undefined
  const canDrag = !!role && DRAGGABLE_ROLES.includes(role)

  return (
    <main className="p-4 md:p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Stable Board</h1>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400 capitalize">
          {role ?? 'viewer'}
        </span>
      </header>

      <KanbanBoard initialHorses={(horses as Horse[]) ?? []} canDrag={canDrag} />
    </main>
  )
}
