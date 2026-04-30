import { NextResponse } from 'next/server'
import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'

const VALID_STATUSES = ['stall', 'turnout', 'riding', 'treadmill'] as const
type HorseStatus = (typeof VALID_STATUSES)[number]

function isValidStatus(s: unknown): s is HorseStatus {
  return VALID_STATUSES.includes(s as HorseStatus)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ horseId: string }> },
) {
  try {
    const { horseId } = await params

    if (!horseId.match(/^[0-9a-f-]{36}$/i)) {
      return NextResponse.json({ error: 'Invalid horseId' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Only owner/manager/groom can move horses
    const role = user.app_metadata?.active_role as string | undefined
    if (!role || !['owner', 'manager', 'groom'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }

    const { status, expected_status } = body as Record<string, unknown>

    if (!isValidStatus(status)) {
      return NextResponse.json(
        { error: 'status must be stall, turnout, riding, or treadmill' },
        { status: 400 },
      )
    }

    // Fetch current horse to validate stable membership and detect conflicts
    const { data: horse, error: fetchError } = await supabase
      .from('horses')
      .select('id, stable_id, current_status, name')
      .eq('id', horseId)
      .is('archived_at', null)
      .single()

    if (fetchError || !horse) {
      return NextResponse.json({ error: 'Horse not found' }, { status: 404 })
    }

    // Optimistic concurrency: if client sent expected_status, verify it matches
    if (expected_status !== undefined && horse.current_status !== expected_status) {
      return NextResponse.json(
        {
          error: 'Status conflict — horse was already moved',
          current_status: horse.current_status,
        },
        { status: 409 },
      )
    }

    if (horse.current_status === status) {
      return NextResponse.json({ status }, { status: 200 }) // no-op
    }

    const admin = createSupabaseAdminClient()

    // Update status
    const { error: updateError } = await admin
      .from('horses')
      .update({ current_status: status })
      .eq('id', horseId)

    if (updateError) throw updateError

    // Insert audit log entry
    const { error: logError } = await admin.from('horse_status_log').insert({
      horse_id: horseId,
      from_status: horse.current_status,
      to_status: status,
      moved_by: user.id,
    })

    if (logError) throw logError

    return NextResponse.json({ status })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
