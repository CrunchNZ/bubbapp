import { onCall } from 'firebase-functions/v2/https'
import * as functionsV1 from 'firebase-functions'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { z } from 'zod'
// Known roles
const ROLE_KEYS = ['admin','agent','photographer','accounts','talent','casting'] as const

const setRoleSchema = z.object({
  uid: z.string().min(1, 'User ID is required'),
  role: z.enum(['admin', 'agent', 'photographer', 'accounts', 'talent', 'casting']),
  enabled: z.boolean(),
})

export const setUserRole = onCall(
  {
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
  },
  async (request) => {
    // Verify caller has admin role
    if (!request.auth?.token.admin) {
      throw new Error('Unauthorized: Admin role required')
    }

    try {
      const { uid, role, enabled } = setRoleSchema.parse(request.data)
      const auth = getAuth()
      const db = getFirestore()

      // Get current custom claims
      const user = await auth.getUser(uid)
      const currentClaims = user.customClaims || {}

      // Update the role claim
      const updatedClaims = {
        ...currentClaims,
        [role]: enabled,
      }

      // Set custom claims
      await auth.setCustomUserClaims(uid, updatedClaims)

      // Update user document in Firestore
      const userRef = db.collection('users').doc(uid)
      await userRef.set({
        uid,
        email: user.email,
        displayName: user.displayName,
        roles: updatedClaims,
        updatedAt: new Date(),
      }, { merge: true })

      // Log the action
      await db.collection('audit_logs').add({
        action: enabled ? 'role_granted' : 'role_revoked',
        actor: request.auth.uid,
        target: uid,
        targetType: 'user',
        details: { role, enabled },
        timestamp: new Date(),
      })

      return {
        success: true,
        message: `${enabled ? 'Granted' : 'Revoked'} ${role} role for user ${uid}`,
      }
    } catch (error) {
      console.error('Error setting user role:', error)
      throw new Error('Failed to update user role')
    }
  }
)

export const getUserRoles = onCall(
  {
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 30,
  },
  async (request) => {
    // Verify caller has admin role
    if (!request.auth?.token.admin) {
      throw new Error('Unauthorized: Admin role required')
    }

    try {
      const { uid } = z.object({ uid: z.string() }).parse(request.data)
      const auth = getAuth()

      const user = await auth.getUser(uid)
      const claims = user.customClaims || {}

      const roles: Record<string, boolean> = {}
      ROLE_KEYS.forEach((r)=> { roles[r] = !!(claims as any)[r] })
      return { uid, email: user.email, displayName: user.displayName, roles }
    } catch (error) {
      console.error('Error getting user roles:', error)
      throw new Error('Failed to get user roles')
    }
  }
)

export const getUserByEmailRoles = onCall(
  {
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 30,
  },
  async (request) => {
    if (!request.auth?.token.admin) {
      throw new Error('Unauthorized: Admin role required')
    }

    try {
      const { email } = z.object({ email: z.string().email() }).parse(request.data)
      const auth = getAuth()
      const user = await auth.getUserByEmail(email)
      const claims = user.customClaims || {}
      const roles: Record<string, boolean> = {}
      ROLE_KEYS.forEach((r)=> { roles[r] = !!(claims as any)[r] })
      return { uid: user.uid, email: user.email, displayName: user.displayName, roles }
    } catch (error) {
      console.error('Error getting user by email roles:', error)
      throw new Error('Failed to get user by email')
    }
  }
)

// Seed default role claims for new users (e.g., grant 'talent' by default)
export const seedDefaultUserRole = functionsV1.auth.user().onCreate(async (user) => {
  const auth = getAuth()
  const db = getFirestore()

  const uid = user.uid
  const email = user.email || undefined

  const defaultClaims = { talent: true }
  await auth.setCustomUserClaims(uid, defaultClaims)
  await db.collection('users').doc(uid).set({
    uid,
    email,
    roles: defaultClaims,
    createdAt: new Date(),
    updatedAt: new Date(),
  }, { merge: true })
})
