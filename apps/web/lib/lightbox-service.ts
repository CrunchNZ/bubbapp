import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, where, writeBatch, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export type Lightbox = {
  id: string
  name: string
  ownerUserId: string
  createdAt?: Date
}

export async function listLightboxes(ownerUserId: string): Promise<Lightbox[]> {
  const q = query(collection(db, 'lightboxes'), where('ownerUserId','==', ownerUserId), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any), createdAt: d.data().createdAt?.toDate?.() })) as Lightbox[]
}

export async function createLightbox(name: string, ownerUserId: string): Promise<string> {
  const docRef = await addDoc(collection(db, 'lightboxes'), { name, ownerUserId, createdAt: serverTimestamp() })
  return docRef.id
}

export async function addToLightbox(lightboxId: string, talentId: string): Promise<void> {
  // denormalize name and primaryPhotoPath for faster list rendering
  const tSnap = await getDoc(doc(db, 'talent_profiles', talentId))
  const t = tSnap.data() as any
  await addDoc(collection(db, 'lightboxes', lightboxId, 'items'), {
    talentId,
    talentName: t?.stageName || t?.legalName || talentId,
    primaryPhotoPath: t?.primaryPhotoPath || null,
    order: Date.now(),
    addedAt: serverTimestamp(),
  })
}

export async function listLightboxItems(lightboxId: string): Promise<any[]> {
  const q = query(collection(db, 'lightboxes', lightboxId, 'items'), orderBy('order','asc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
}

export async function removeItemFromLightbox(lightboxId: string, itemId: string): Promise<void> {
  await deleteDoc(doc(db, 'lightboxes', lightboxId, 'items', itemId))
}

export async function reorderLightboxItems(lightboxId: string, itemIds: string[]): Promise<void> {
  const batch = writeBatch(db)
  itemIds.forEach((id, index) => {
    batch.update(doc(db, 'lightboxes', lightboxId, 'items', id), { order: index })
  })
  await batch.commit()
}

export async function removeFromLightbox(lightboxId: string, itemId: string): Promise<void> {
  await deleteDoc(doc(db, 'lightboxes', lightboxId, 'items', itemId))
}
