import * as admin from 'firebase-admin'
import { setUserRole, getUserRoles } from './auth'

admin.initializeApp()

// Export the new auth functions
export { setUserRole, getUserRoles }

// Keep ping for health checks
export const ping = functions.region('us-central1').https.onRequest((req, res) => {
  res.json({ ok: true, ts: Date.now() })
})
