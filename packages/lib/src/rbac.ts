export type Role = 'admin' | 'agent' | 'photographer' | 'accounts' | 'talent' | 'casting'

export type Claims = {
  [K in Role]?: boolean
} & {
  email?: string
  email_verified?: boolean
} & Record<string, any>

export const ROLES: Record<string, Role> = {
  ADMIN: 'admin',
  AGENT: 'agent',
  PHOTOGRAPHER: 'photographer',
  ACCOUNTS: 'accounts',
  TALENT: 'talent',
  CASTING: 'casting',
} as const

export const can = {
  // Talent management
  readTalent: (claims: Claims, targetUserId: string, talentOwnerId: string): boolean => {
    if (claims.admin || claims.agent) return true
    if (claims.talent && targetUserId === talentOwnerId) return true
    return false
  },

  writeTalent: (claims: Claims, targetUserId: string, talentOwnerId: string): boolean => {
    if (claims.admin) return true
    if (claims.talent && targetUserId === talentOwnerId) return true
    return false
  },

  approveTalent: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  // Campaign management
  readCampaign: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  writeCampaign: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  // Lightbox management
  readLightbox: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  writeLightbox: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  shareLightbox: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  // Booking management
  readBookings: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent || claims.photographer)
  },

  writeBookings: (claims: Claims): boolean => {
    return !!(claims.admin || claims.agent)
  },

  // Billing
  readInvoices: (claims: Claims): boolean => {
    return !!(claims.admin || claims.accounts)
  },

  writeInvoices: (claims: Claims): boolean => {
    return !!(claims.admin || claims.accounts)
  },

  // Admin functions
  manageUsers: (claims: Claims): boolean => {
    return !!claims.admin
  },

  viewAuditLogs: (claims: Claims): boolean => {
    return !!claims.admin
  },

  manageSettings: (claims: Claims): boolean => {
    return !!claims.admin
  },
} as const

export const hasRole = (claims: Claims, role: Role): boolean => {
  return !!claims[role]
}

export const hasAnyRole = (claims: Claims, roles: Role[]): boolean => {
  return roles.some(role => hasRole(claims, role))
}

export const isAuthenticated = (claims: Claims): boolean => {
  return Object.keys(claims).length > 0
}
