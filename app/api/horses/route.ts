import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const stableId = user.app_metadata?.active_stable_id as string | undefined
    if (!stableId) return NextResponse.json({ error: 'No active stable' }, { status: 400 })

    const { data, error } = await supabase
      .from('horses')
      .select('id, name, breed, photo_url, current_status, color_tag, has_alert, created_at')
      .eq('stable_id', stableId)
      .is('archived_at', null)
      .order('name')

    if (error) throw error
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
