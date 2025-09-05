import * as admin from 'firebase-admin'
import { onRequest } from 'firebase-functions/v2/https'
import { setUserRole, getUserRoles, getUserByEmailRoles, seedDefaultUserRole } from './auth'
import { photoCreated, photoUpdated, photoDeleted } from './photos'
import { linkGuardian, unlinkGuardian } from './guardian'
import { onCall } from 'firebase-functions/v2/https'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
// import { onPdfJobCreated } from './pdf'
// import { getSharedLightbox } from './lightbox'
import { createBookingSecure } from './booking'
import { generateScheduleSlots } from './booking'
// import { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents } from './talent'
// import { onAvailabilityCreated, onBookingCreatedEmail } from './notifications'
import { devElevateSelf, devCreateDemoUser } from './dev'
// (onCall already imported above)

admin.initializeApp()

// Export auth functions
export { setUserRole, getUserRoles, getUserByEmailRoles, seedDefaultUserRole }

// Export talent functions
// export { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents }

// Vision functions temporarily disabled in this build; add back when dependency is configured

// Export photo triggers
export { photoCreated, photoUpdated, photoDeleted }

// Export guardian functions
export { linkGuardian, unlinkGuardian }

// Queue a PDF job for a lightbox (onepager or contactsheet)
export const queueLightboxPdf = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth?.token.admin && !request.auth?.token.agent) {
    throw new Error('Unauthorized')
  }
  const { lightboxId, kind } = request.data as { lightboxId: string; kind: 'onepager' | 'contactsheet' }
  if (!lightboxId || (kind !== 'onepager' && kind !== 'contactsheet')) throw new Error('Invalid input')
  const db = getFirestore()
  const ref = await db.collection('pdf_jobs').add({
    kind,
    lightboxId,
    status: 'queued',
    createdBy: request.auth.uid,
    createdAt: FieldValue.serverTimestamp(),
  })
  return { jobId: ref.id, status: 'queued' }
})

// Export PDF job trigger
// export { onPdfJobCreated }
// export { getSharedLightbox }
export { createBookingSecure }
export { generateScheduleSlots }
// export { onAvailabilityCreated }
// export { onBookingCreatedEmail }
export { devElevateSelf, devCreateDemoUser }

// Queue Invoice PDF job
export const queueInvoicePdf = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth?.token.admin && !request.auth?.token.accounts) {
    throw new Error('Unauthorized')
  }
  const { invoiceId } = request.data as { invoiceId: string }
  if (!invoiceId) throw new Error('invoiceId required')
  const db = getFirestore()
  const ref = await db.collection('pdf_jobs').add({
    kind: 'invoice',
    invoiceId,
    status: 'queued',
    createdBy: request.auth.uid,
    createdAt: FieldValue.serverTimestamp(),
  })
  return { jobId: ref.id, status: 'queued' }
})

// Allocate sequential invoice number atomically
export const allocateInvoiceNumber = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth?.token.admin && !request.auth?.token.accounts) {
    throw new Error('Unauthorized')
  }
  const { invoiceId } = request.data as { invoiceId: string }
  if (!invoiceId) throw new Error('invoiceId required')
  const db = getFirestore()
  const billingRef = db.collection('settings').doc('billing')
  const invRef = db.collection('invoices').doc(invoiceId)

  const res = await db.runTransaction(async (tx) => {
    const invSnap = await tx.get(invRef)
    if (!invSnap.exists) throw new Error('Invoice not found')
    const inv = invSnap.data() as any
    if (inv.number) {
      return { number: inv.number as number, alreadyAssigned: true }
    }
    const billSnap = await tx.get(billingRef)
    const next = Number((billSnap.exists ? billSnap.get('nextInvoiceNumber') : undefined) ?? 1000)
    const number = next
    const numberKey = String(number).padStart(6, '0')
    tx.set(billingRef, { nextInvoiceNumber: number + 1 }, { merge: true })
    tx.update(invRef, { number, numberKey, finalizedAt: FieldValue.serverTimestamp() })
    return { number, alreadyAssigned: false }
  })

  return { ok: true, ...res }
})

// Keep ping for health checks
export const ping = onRequest({ region: 'us-central1' }, (_req, res) => {
  res.json({ ok: true, ts: Date.now() })
})
