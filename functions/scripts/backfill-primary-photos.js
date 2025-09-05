// Backfill primaryPhotoId and primaryPhotoPath for talent documents
// Usage: cd functions && node scripts/backfill-primary-photos.js

const admin = require('firebase-admin')

if (!admin.apps.length) {
  admin.initializeApp()
}

const db = admin.firestore()

async function run() {
  console.log('Starting backfill of primary photos...')
  const talentsSnap = await db.collection('talent_profiles').get()
  let updated = 0
  for (const talentDoc of talentsSnap.docs) {
    const talentId = talentDoc.id
    const data = talentDoc.data()
    const currentPrimaryId = data.primaryPhotoId
    const currentPrimaryPath = data.primaryPhotoPath

    const photosSnap = await db.collection('talent_profiles').doc(talentId).collection('photos').get()
    if (photosSnap.empty) {
      if (currentPrimaryId || currentPrimaryPath) {
        await talentDoc.ref.update({ primaryPhotoId: null, primaryPhotoPath: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() })
        updated++
        console.log(`Cleared primary for ${talentId} (no photos)`)        
      }
      continue
    }

    // Try to find explicitly primary, fallback to first
    const explicit = photosSnap.docs.find(d => d.get('isPrimary') === true)
    const chosen = explicit || photosSnap.docs[0]
    const newId = chosen.id
    const newPath = chosen.get('path')

    if (currentPrimaryId !== newId || currentPrimaryPath !== newPath) {
      const batch = db.batch()
      photosSnap.forEach(d => batch.update(d.ref, { isPrimary: d.id === newId }))
      batch.update(talentDoc.ref, {
        primaryPhotoId: newId,
        primaryPhotoPath: newPath,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      await batch.commit()
      updated++
      console.log(`Updated primary for ${talentId} -> ${newId}`)
    }
  }
  console.log(`Backfill complete. Updated ${updated} talent docs.`)
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})

