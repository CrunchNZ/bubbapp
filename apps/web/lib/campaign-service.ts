import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export type Campaign = {
  id: string
  title: string
  client?: string
  description?: string
  createdAt?: Date
}

export async function listCampaigns(): Promise<Campaign[]> {
  const q = query(collection(db, 'campaigns'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any), createdAt: d.data().createdAt?.toDate?.() }))
}

export async function createCampaign(input: { title: string; client?: string; description?: string }): Promise<string> {
  const docRef = await addDoc(collection(db, 'campaigns'), { ...input, createdAt: serverTimestamp() })
  return docRef.id
}

export async function getCampaign(id: string): Promise<Campaign | null> {
  const snap = await getDoc(doc(db, 'campaigns', id))
  if (!snap.exists()) return null
  const data: any = snap.data()
  return { id: snap.id, ...data, createdAt: data.createdAt?.toDate?.() }
}

export async function addCampaignRole(campaignId: string, role: { name: string; description?: string; ageMin?: number; ageMax?: number; gender?: string }): Promise<string> {
  const ref = await addDoc(collection(db, 'campaigns', campaignId, 'roles'), { ...role, createdAt: serverTimestamp() })
  return ref.id
}

export async function listCampaignRoles(campaignId: string): Promise<any[]> {
  const q = query(collection(db, 'campaigns', campaignId, 'roles'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
}

export async function createAvailabilityRequest(campaignId: string, input: { type: 'audition'|'callback'|'wardrobe'|'shoot'; date: string; message?: string; roleId?: string }): Promise<string> {
  const ref = await addDoc(collection(db, 'campaigns', campaignId, 'availabilities'), { ...input, createdAt: serverTimestamp() })
  return ref.id
}

export async function setAvailabilityResponse(campaignId: string, availabilityId: string, userId: string, response: 'yes'|'no'|'maybe') {
  const ref = doc(db, 'campaigns', campaignId, 'availabilities', availabilityId)
  const snap = await getDoc(ref)
  const data = snap.data() as any || {}
  const responses = data.responses || {}
  responses[userId] = { response, at: new Date().toISOString() }
  await updateDoc(ref, { responses })
}

export async function listAvailabilities(campaignId: string): Promise<any[]> {
  const q = query(collection(db, 'campaigns', campaignId, 'availabilities'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }))
}
