import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

// Handles Supabase auth callback (magic link / OTP email confirmation)
// Also processes invite tokens attached as query params
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const invite = searchParams.get('invite')
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      return NextResponse.redirect(`${origin}/auth/login?error=auth_failed`)
    }
  }

  if (invite) {
    // Redirect to a client page that will POST the token
    const redirectUrl = new URL('/auth/verify', origin)
    redirectUrl.searchParams.set('invite', invite)
    redirectUrl.searchParams.set('next', next)
    return NextResponse.redirect(redirectUrl.toString())
  }

  return NextResponse.redirect(`${origin}${next}`)
}
