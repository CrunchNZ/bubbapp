import { onCall } from 'firebase-functions/v2/https'
import { getFirestore } from 'firebase-admin/firestore'

const db = getFirestore()

export const getSharedLightbox = onCall({ region: 'us-central1' }, async (request) => {
  const { lightboxId, password } = (request.data || {}) as { lightboxId: string; password?: string }
  if (!lightboxId) throw new Error('lightboxId required')
  const lbRef = db.collection('lightboxes').doc(lightboxId)
  const lb = await lbRef.get()
  if (!lb.exists) throw new Error('Not found')
  const data = lb.data() as any
  if (!data.shareEnabled) throw new Error('Not shared')
  if (data.sharePassword && data.sharePassword !== password) throw new Error('Invalid password')
  const itemsSnap = await lbRef.collection('items').orderBy('order','asc').get()
  const items = itemsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
  return { name: data.name, items }
})
