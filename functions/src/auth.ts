import { onCall } from 'firebase-functions/v2/https'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { z } from 'zod'
import { ROLES } from '../../packages/lib/src/rbac'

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

      return {
        uid,
        email: user.email,
        displayName: user.displayName,
        roles: Object.keys(ROLES).reduce((acc, role) => ({
          ...acc,
          [role]: !!claims[role],
        }), {}),
      }
    } catch (error) {
      console.error('Error getting user roles:', error)
      throw new Error('Failed to get user roles')
    }
  }
)
