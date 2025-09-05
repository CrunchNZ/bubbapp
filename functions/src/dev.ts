import { onCall } from 'firebase-functions/v2/https'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

function isEmulator() {
  return !!(process.env.FUNCTIONS_EMULATOR || process.env.FIREBASE_AUTH_EMULATOR_HOST)
}

export const devElevateSelf = onCall({ region: 'us-central1' }, async (request) => {
  if (!isEmulator()) {
    throw new Error('Not available in production')
  }
  if (!request.auth) {
    throw new Error('Authentication required')
  }
  const uid = request.auth.uid
  const auth = getAuth()
  const db = getFirestore()
  const user = await auth.getUser(uid)
  const claims = { ...(user.customClaims || {}), admin: true }
  await auth.setCustomUserClaims(uid, claims)
  await db.collection('users').doc(uid).set({ uid, email: user.email, roles: claims, updatedAt: new Date() }, { merge: true })
  return { ok: true, uid, claims }
})

export const devCreateDemoUser = onCall({ region: 'us-central1' }, async (_request) => {
  if (!isEmulator()) {
    throw new Error('Not available in production')
  }
  const auth = getAuth()
  const db = getFirestore()
  const email = 'demo@local.test'
  let user
  try {
    user = await auth.getUserByEmail(email)
  } catch {
    user = await auth.createUser({ email, emailVerified: true, displayName: 'Demo Admin' })
  }
  const claims = { ...(user.customClaims || {}), admin: true }
  await auth.setCustomUserClaims(user.uid, claims)
  await db.collection('users').doc(user.uid).set({ uid: user.uid, email, roles: claims, updatedAt: new Date() }, { merge: true })
  const token = await auth.createCustomToken(user.uid)
  return { ok: true, uid: user.uid, email, customToken: token }
})

