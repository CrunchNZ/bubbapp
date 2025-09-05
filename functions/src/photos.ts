import { onDocumentCreated, onDocumentUpdated, onDocumentDeleted } from 'firebase-functions/v2/firestore'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

// Helper to set a specific photo as primary and update denormalized fields
async function setPrimary(talentId: string, photoId: string, path: string) {
  const db = getFirestore()
  const batch = db.batch()
  const photosCol = db.collection('talent_profiles').doc(talentId).collection('photos')
  const photosSnap = await photosCol.get()
  photosSnap.forEach((d) => {
    batch.update(d.ref, { isPrimary: d.id === photoId })
  })
  const talentRef = db.collection('talent_profiles').doc(talentId)
  batch.update(talentRef, {
    primaryPhotoId: photoId,
    primaryPhotoPath: path,
    updatedAt: FieldValue.serverTimestamp(),
  })
  await batch.commit()
}

// Pick the first available photo and set as primary, or clear
async function ensurePrimaryAfterDeletion(talentId: string) {
  const db = getFirestore()
  const photosCol = db.collection('talent_profiles').doc(talentId).collection('photos')
  const snap = await photosCol.limit(1).get()
  const talentRef = db.collection('talent_profiles').doc(talentId)
  if (snap.empty) {
    await talentRef.update({ primaryPhotoId: null, primaryPhotoPath: null, updatedAt: FieldValue.serverTimestamp() })
    return
  }
  const next = snap.docs[0]
  await setPrimary(talentId, next.id, next.get('path'))
}

export const photoCreated = onDocumentCreated(
  {
    region: 'us-central1',
    document: 'talent_profiles/{talentId}/photos/{photoId}',
  },
  async (event) => {
    const db = getFirestore()
    const { talentId, photoId } = event.params
    const data = event.data?.data()
    if (!data) return

    const talentRef = db.collection('talent_profiles').doc(talentId)
    const talentSnap = await talentRef.get()
    const primaryPhotoId = talentSnap.get('primaryPhotoId') as string | undefined

    // If created as primary or no primary exists yet, set it
    if (data.isPrimary === true || !primaryPhotoId) {
      await setPrimary(talentId, photoId, data.path)
    }
  }
)

export const photoUpdated = onDocumentUpdated(
  {
    region: 'us-central1',
    document: 'talent_profiles/{talentId}/photos/{photoId}',
  },
  async (event) => {
    const db = getFirestore()
    const { talentId, photoId } = event.params
    const before = event.data?.before.data()
    const after = event.data?.after.data()
    if (!before || !after) return

    // If isPrimary toggled to true, propagate denormalized update
    if (before.isPrimary !== true && after.isPrimary === true) {
      await setPrimary(talentId, photoId, after.path)
    }
  }
)

export const photoDeleted = onDocumentDeleted(
  {
    region: 'us-central1',
    document: 'talent_profiles/{talentId}/photos/{photoId}',
  },
  async (event) => {
    const db = getFirestore()
    const { talentId } = event.params
    const data = event.data?.data()
    if (!data) return

    // If the deleted photo was primary, select another or clear
    if (data.isPrimary === true) {
      await ensurePrimaryAfterDeletion(talentId)
    } else {
      // Also handle case where talent doc still points to deleted primary
      const talentRef = db.collection('talent_profiles').doc(talentId)
      const talentSnap = await talentRef.get()
      const primaryPhotoPath = talentSnap.get('primaryPhotoPath')
      if (primaryPhotoPath === data.path) {
        await ensurePrimaryAfterDeletion(talentId)
      }
    }
  }
)

