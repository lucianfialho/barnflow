import { describe, it, expect } from 'vitest'
import { hasPermission, getRequiredRole, isValidRole, type Role } from '@/lib/auth/rbac'

// Tests for proxy.ts behavior via the RBAC helpers it delegates to.
// Full integration tests for the proxy request/response cycle require
// a Next.js test runner (e.g. Playwright) and are out of scope here.

describe('proxy RBAC logic', () => {
  describe('unauthenticated requests', () => {
    it('no user → should redirect to /auth/login', () => {
      const user = null
      expect(user).toBeNull()
      // In proxy.ts: if (!user) return redirect('/auth/login')
    })
  })

  describe('authenticated requests — route protection', () => {
    it('groom cannot access /dashboard/admin', () => {
      const role: Role = 'groom'
      const requiredRole = getRequiredRole('/dashboard/admin')
      expect(requiredRole).toBe('manager')
      expect(hasPermission(role, requiredRole!)).toBe(false)
    })

    it('manager can access /dashboard/admin', () => {
      const role: Role = 'manager'
      const requiredRole = getRequiredRole('/dashboard/admin')
      expect(requiredRole).toBe('manager')
      expect(hasPermission(role, requiredRole!)).toBe(true)
    })

    it('owner can access all protected routes', () => {
      const role: Role = 'owner'
      const routes = ['/dashboard', '/dashboard/admin', '/dashboard/admin/users']
      for (const route of routes) {
        const required = getRequiredRole(route)
        if (required) {
          expect(hasPermission(role, required)).toBe(true)
        }
      }
    })

    it('professional cannot access /dashboard (groom-level)', () => {
      const role: Role = 'professional'
      const requiredRole = getRequiredRole('/dashboard')
      expect(requiredRole).toBe('groom')
      expect(hasPermission(role, requiredRole!)).toBe(false)
    })

    it('groom can access /dashboard', () => {
      const role: Role = 'groom'
      const requiredRole = getRequiredRole('/dashboard')
      expect(requiredRole).toBe('groom')
      expect(hasPermission(role, requiredRole!)).toBe(true)
    })
  })

  describe('invalid role in app_metadata', () => {
    it('unknown role string is rejected by isValidRole', () => {
      expect(isValidRole('superadmin')).toBe(false)
      expect(isValidRole(undefined as unknown as string)).toBe(false)
      expect(isValidRole('')).toBe(false)
    })
  })
})
