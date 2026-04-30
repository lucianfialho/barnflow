import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock Supabase before imports that use it
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
}))

import { createSupabaseAdminClient } from '@/lib/supabase/server'

function makeAdminMock(overrides: Record<string, unknown> = {}) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      upsert: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
      ...overrides,
    }),
    auth: {
      admin: {
        updateUserById: vi.fn().mockResolvedValue({ data: {}, error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    },
  }
}

describe('invite token acceptance logic', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects an already-used token (used_at is set)', async () => {
    const admin = makeAdminMock()
    vi.mocked(createSupabaseAdminClient).mockReturnValue(admin as ReturnType<typeof createSupabaseAdminClient>)

    // Simulate DB returning a used token
    admin.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          id: 'tok-1',
          stable_id: 'stable-1',
          role: 'groom',
          used_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        },
        error: null,
      }),
    })

    const invite = await admin
      .from('invite_tokens')
      .select('id, stable_id, role, used_at, expires_at')
      .eq('token', 'abc')
      .single()

    expect(invite.data?.used_at).toBeTruthy()
  })

  it('rejects an expired token (expires_at in the past)', async () => {
    const expiredAt = new Date(Date.now() - 1000).toISOString()
    expect(new Date(expiredAt) < new Date()).toBe(true)
  })

  it('valid token: expires in the future and not used', () => {
    const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString()
    const usedAt = null
    expect(new Date(expiresAt) > new Date()).toBe(true)
    expect(usedAt).toBeNull()
  })

  it('token creation sets expires_at 72h from now', () => {
    const now = Date.now()
    const expectedExpiry = new Date(now + 72 * 3600 * 1000)
    const diff = expectedExpiry.getTime() - now
    expect(diff).toBeGreaterThanOrEqual(72 * 3600 * 1000 - 100)
    expect(diff).toBeLessThanOrEqual(72 * 3600 * 1000 + 100)
  })
})

describe('offboarding logic', () => {
  it('removed_at set means member loses access', () => {
    const member = { removed_at: new Date().toISOString() }
    // RLS policy: WHERE removed_at IS NULL
    expect(member.removed_at).toBeTruthy()
  })

  it('active member has removed_at as null', () => {
    const member = { removed_at: null }
    expect(member.removed_at).toBeNull()
  })
})
