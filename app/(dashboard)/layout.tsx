import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'

// Secondary auth guard — proxy.ts is the first layer, but we re-validate here
// to defend against CVE-2025-29927 (proxy bypass via x-middleware-subrequest header)
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {children}
    </div>
  )
}
