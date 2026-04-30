import { describe, it, expect } from 'vitest'
import { hasPermission, getRequiredRole, isValidRole } from '@/lib/auth/rbac'

describe('hasPermission', () => {
  it('allows owner on all roles', () => {
    expect(hasPermission('owner', 'owner')).toBe(true)
    expect(hasPermission('owner', 'manager')).toBe(true)
    expect(hasPermission('owner', 'groom')).toBe(true)
    expect(hasPermission('owner', 'professional')).toBe(true)
  })

  it('allows manager on manager and below', () => {
    expect(hasPermission('manager', 'manager')).toBe(true)
    expect(hasPermission('manager', 'groom')).toBe(true)
    expect(hasPermission('manager', 'professional')).toBe(true)
  })

  it('blocks manager from owner-only resources', () => {
    expect(hasPermission('manager', 'owner')).toBe(false)
  })

  it('allows groom only on groom-level resources', () => {
    expect(hasPermission('groom', 'groom')).toBe(true)
    expect(hasPermission('groom', 'manager')).toBe(false)
    expect(hasPermission('groom', 'owner')).toBe(false)
  })

  it('blocks professional from groom-and-above resources', () => {
    expect(hasPermission('professional', 'groom')).toBe(false)
    expect(hasPermission('professional', 'manager')).toBe(false)
  })
})

describe('getRequiredRole', () => {
  it('returns manager for /dashboard/admin routes', () => {
    expect(getRequiredRole('/dashboard/admin')).toBe('manager')
    expect(getRequiredRole('/dashboard/admin/users')).toBe('manager')
  })

  it('returns groom for /dashboard routes', () => {
    expect(getRequiredRole('/dashboard')).toBe('groom')
    expect(getRequiredRole('/dashboard/horses')).toBe('groom')
  })

  it('returns null for public paths', () => {
    expect(getRequiredRole('/auth/login')).toBeNull()
    expect(getRequiredRole('/offline')).toBeNull()
    expect(getRequiredRole('/')).toBeNull()
  })
})

describe('isValidRole', () => {
  it('accepts valid roles', () => {
    expect(isValidRole('owner')).toBe(true)
    expect(isValidRole('manager')).toBe(true)
    expect(isValidRole('groom')).toBe(true)
    expect(isValidRole('professional')).toBe(true)
  })

  it('rejects invalid roles', () => {
    expect(isValidRole('admin')).toBe(false)
    expect(isValidRole('')).toBe(false)
    expect(isValidRole('OWNER')).toBe(false)
  })
})
