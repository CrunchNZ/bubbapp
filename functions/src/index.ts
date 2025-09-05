import * as admin from 'firebase-admin'
import { setUserRole, getUserRoles } from './auth'
import { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents } from './talent'

admin.initializeApp()

// Export auth functions
export { setUserRole, getUserRoles }

// Export talent functions
export { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents }

// Keep ping for health checks
export const ping = functions.region('us-central1').https.onRequest((req, res) => {
  res.json({ ok: true, ts: Date.now() })
})
