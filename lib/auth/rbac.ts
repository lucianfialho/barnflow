export type Role = 'owner' | 'manager' | 'groom' | 'professional'

const ROLE_WEIGHT: Record<Role, number> = {
  owner: 4,
  manager: 3,
  groom: 2,
  professional: 1,
}

// Ordered most-specific first so the first match wins
const ROUTE_REQUIREMENTS: Array<{ pattern: RegExp; minRole: Role }> = [
  { pattern: /^\/dashboard\/admin/, minRole: 'manager' },
  { pattern: /^\/dashboard/, minRole: 'groom' },
]

export function hasPermission(userRole: Role, requiredRole: Role): boolean {
  return ROLE_WEIGHT[userRole] >= ROLE_WEIGHT[requiredRole]
}

export function getRequiredRole(pathname: string): Role | null {
  for (const { pattern, minRole } of ROUTE_REQUIREMENTS) {
    if (pattern.test(pathname)) return minRole
  }
  return null
}

export function isValidRole(role: string): role is Role {
  return ['owner', 'manager', 'groom', 'professional'].includes(role)
}
