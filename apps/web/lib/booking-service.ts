import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db, functions } from './firebase'
import { httpsCallable } from 'firebase/functions'

export type Schedule = { id: string; location: string; slotLengthMinutes: number; capacity: number; visibility: 'public'|'private'; createdAt?: Date }
export type Slot = { id: string; date: string; start: string; end: string; capacity?: number|null; reserved?: number; status?: 'open'|'closed' }

export async function createSchedule(input: { location: string; slotLengthMinutes: number; capacity: number; visibility: 'public'|'private' }): Promise<string> {
  const ref = await addDoc(collection(db, 'schedules'), { ...input, createdAt: serverTimestamp() })
  return ref.id
}

export async function listSchedules(): Promise<Schedule[]> {
  const q = query(collection(db, 'schedules'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any), createdAt: d.data().createdAt?.toDate?.() }))
}

export async function createBooking(input: { scheduleId: string; slot?: string; slotId?: string; createdBy?: string }): Promise<void> {
  const fn = httpsCallable(functions, 'createBookingSecure')
  await fn({ scheduleId: input.scheduleId, slot: input.slot, slotId: input.slotId })
}


export async function listBookingsBySchedule(scheduleId: string): Promise<any[]> {
  const q = query(collection(db, 'bookings'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })).filter(b => b.scheduleId === scheduleId)
}

export async function setBookingCheckIn(bookingId: string, checkedIn: boolean) {
  const { updateDoc } = await import('firebase/firestore')
  const ref = doc(db, 'bookings', bookingId)
  await updateDoc(ref, { checkedIn })
}

export async function listSlots(scheduleId: string, date?: string): Promise<Slot[]> {
  const { collection, getDocs, orderBy, query, where } = await import('firebase/firestore')
  const base = collection(db, 'schedules', scheduleId, 'slots')
  const q = date ? query(base, where('date','==', date), orderBy('start','asc')) : query(base, orderBy('start','asc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Slot[]
}

export async function generateSlots(input: { scheduleId: string; date: string; startTime: string; endTime: string; slotLengthMinutes: number; capacity?: number }) {
  const fn = httpsCallable(functions, 'generateScheduleSlots')
  await fn(input)
}
