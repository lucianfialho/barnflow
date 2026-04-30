import { NextResponse } from 'next/server'
import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ memberId: string }> },
) {
  try {
    const { memberId } = await params

    if (!memberId.match(/^[0-9a-f-]{36}$/i)) {
      return NextResponse.json({ error: 'Invalid memberId' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const admin = createSupabaseAdminClient()

    // Fetch the target membership
    const { data: target, error: fetchError } = await admin
      .from('stable_members')
      .select('id, stable_id, user_id, role, removed_at')
      .eq('id', memberId)
      .single()

    if (fetchError || !target) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    if (target.removed_at) {
      return NextResponse.json({ error: 'Member already removed' }, { status: 409 })
    }

    // Verify caller is an active owner or manager of the same stable
    const { data: callerMembership } = await supabase
      .from('stable_members')
      .select('role')
      .eq('stable_id', target.stable_id)
      .eq('user_id', user.id)
      .is('removed_at', null)
      .single()

    if (!callerMembership || !['owner', 'manager'].includes(callerMembership.role as string)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Manager cannot remove owner
    if (callerMembership.role === 'manager' && target.role === 'owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Set removed_at — access revoked immediately via RLS and proxy checks
    const { error: removeError } = await admin
      .from('stable_members')
      .update({ removed_at: new Date().toISOString() })
      .eq('id', memberId)

    if (removeError) throw removeError

    // Invalidate all active sessions for the removed user
    await admin.auth.admin.signOut(target.user_id, 'global')

    return new NextResponse(null, { status: 204 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
