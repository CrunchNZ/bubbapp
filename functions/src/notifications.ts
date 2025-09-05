import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { getFirestore } from 'firebase-admin/firestore'

const db = getFirestore()

export const onAvailabilityCreated = onDocumentCreated({ region: 'us-central1', document: 'campaigns/{cid}/availabilities/{aid}' }, async (event) => {
  const data = event.data?.data() as any
  if (!data) return
  await db.collection('notifications').add({
    type: 'availability_created',
    campaignId: event.params.cid,
    availabilityId: event.params.aid,
    when: data.date,
    createdAt: new Date(),
  })
  // Send emails if settings/notifications configured
  const settingsSnap = await db.collection('settings').doc('notifications').get()
  const recipients: string[] = (settingsSnap.exists && Array.isArray(settingsSnap.get('availabilityRecipients')))
    ? settingsSnap.get('availabilityRecipients') as string[]
    : []
  await Promise.all(recipients.map(email => db.collection('mail').add({
    to: email,
    message: {
      subject: 'New availability request',
      text: `A new ${data.type} availability request has been created for ${data.date}.`,
    }
  })))
})

export const onBookingCreatedEmail = onDocumentCreated({ region: 'us-central1', document: 'bookings/{bid}' }, async (event) => {
  const data = event.data?.data() as any
  if (!data) return
  const settingsSnap = await db.collection('settings').doc('notifications').get()
  const recipients: string[] = (settingsSnap.exists && Array.isArray(settingsSnap.get('bookingRecipients')))
    ? settingsSnap.get('bookingRecipients') as string[]
    : []
  await Promise.all(recipients.map(email => db.collection('mail').add({
    to: email,
    message: {
      subject: 'New booking created',
      text: `A new booking was created for schedule ${data.scheduleId} at ${data.slot}.`,
    }
  })))
})
