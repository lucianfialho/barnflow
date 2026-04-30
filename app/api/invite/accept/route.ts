import { NextResponse } from 'next/server'
import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import { isValidRole } from '@/lib/auth/rbac'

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

    const { token } = body as Record<string, unknown>
    if (typeof token !== 'string' || token.length === 0) {
      return NextResponse.json({ error: 'token is required' }, { status: 400 })
    }

    const admin = createSupabaseAdminClient()

    // Fetch and validate the invite token
    const { data: invite, error: fetchError } = await admin
      .from('invite_tokens')
      .select('id, stable_id, role, used_at, expires_at')
      .eq('token', token)
      .single()

    if (fetchError || !invite) {
      return NextResponse.json({ error: 'Invalid invite token' }, { status: 404 })
    }

    if (invite.used_at) {
      return NextResponse.json({ error: 'Invite token already used' }, { status: 409 })
    }

    if (new Date(invite.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Invite token expired' }, { status: 410 })
    }

    // Upsert stable membership (handles case where user was re-invited)
    const { error: memberError } = await admin.from('stable_members').upsert(
      {
        stable_id: invite.stable_id,
        user_id: user.id,
        role: invite.role,
        invited_by: invite.id,
        removed_at: null,
        joined_at: new Date().toISOString(),
      },
      { onConflict: 'stable_id,user_id' },
    )

    if (memberError) throw memberError

    // Mark token as used
    const { error: tokenError } = await admin
      .from('invite_tokens')
      .update({ used_by: user.id, used_at: new Date().toISOString() })
      .eq('id', invite.id)

    if (tokenError) throw tokenError

    // Store active stable + role in app_metadata (read by proxy for RBAC)
    if (isValidRole(invite.role)) {
      await admin.auth.admin.updateUserById(user.id, {
        app_metadata: {
          active_stable_id: invite.stable_id,
          active_role: invite.role,
        },
      })
    }

    return NextResponse.json({ stable_id: invite.stable_id, role: invite.role })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
