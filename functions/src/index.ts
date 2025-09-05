import * as admin from 'firebase-admin'
import { setUserRole, getUserRoles } from './auth'
import { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents } from './talent'
import { moderateImage, batchModerateImages } from './vision'

admin.initializeApp()

// Export auth functions
export { setUserRole, getUserRoles }

// Export talent functions
export { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents }

// Export vision functions
export { moderateImage, batchModerateImages }

// Keep ping for health checks
export const ping = functions.region('us-central1').https.onRequest((req, res) => {
  res.json({ ok: true, ts: Date.now() })
})
