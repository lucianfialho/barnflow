import { NextResponse } from 'next/server'
import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }

    const { stable_id, role } = body as Record<string, unknown>

    if (typeof stable_id !== 'string' || !stable_id.match(/^[0-9a-f-]{36}$/i)) {
      return NextResponse.json({ error: 'Invalid stable_id' }, { status: 400 })
    }

    const VALID_INVITE_ROLES = ['manager', 'groom', 'professional']
    if (typeof role !== 'string' || !VALID_INVITE_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'role must be manager, groom, or professional' },
        { status: 400 },
      )
    }

    // Verify caller is an active owner or manager of this stable
    const { data: membership } = await supabase
      .from('stable_members')
      .select('role')
      .eq('stable_id', stable_id)
      .eq('user_id', user.id)
      .is('removed_at', null)
      .single()

    if (!membership || !['owner', 'manager'].includes(membership.role as string)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const admin = createSupabaseAdminClient()
    const { data: token, error } = await admin
      .from('invite_tokens')
      .insert({ stable_id, role, created_by: user.id })
      .select('token, expires_at')
      .single()

    if (error) throw error

    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?invite=${token.token}`
    return NextResponse.json({ invite_url: inviteUrl, expires_at: token.expires_at }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
