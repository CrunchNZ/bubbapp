import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export type Invoice = { id: string; campaignId?: string; client?: string; total: number; status: 'draft'|'sent'|'paid'; createdAt?: Date; paidAt?: Date }

export async function listInvoices(): Promise<Invoice[]> {
  const q = query(collection(db, 'invoices'), orderBy('createdAt','desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any), createdAt: d.data().createdAt?.toDate?.(), paidAt: d.data().paidAt?.toDate?.() }))
}

export async function createInvoice(input: { campaignId?: string; client?: string; total: number }): Promise<string> {
  const ref = await addDoc(collection(db, 'invoices'), { ...input, status: 'draft', createdAt: serverTimestamp() })
  return ref.id
}

export async function markInvoicePaid(id: string) {
  await updateDoc(doc(db, 'invoices', id), { status: 'paid', paidAt: serverTimestamp() })
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const snap = await getDoc(doc(db, 'invoices', id))
  if (!snap.exists()) return null
  const data: any = snap.data()
  return { id: snap.id, ...data, createdAt: data.createdAt?.toDate?.(), paidAt: data.paidAt?.toDate?.() }
}

export type InvoiceItem = { id: string; description: string; qty: number; unitPrice: number; total: number }

export async function listInvoiceItems(invoiceId: string): Promise<InvoiceItem[]> {
  const q = query(collection(db, 'invoices', invoiceId, 'lines'), orderBy('createdAt','asc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as InvoiceItem[]
}

export async function addInvoiceItem(invoiceId: string, item: { description: string; qty: number; unitPrice: number }): Promise<string> {
  const total = Number((item.qty * item.unitPrice).toFixed(2))
  const ref = await addDoc(collection(db, 'invoices', invoiceId, 'lines'), { ...item, total, createdAt: serverTimestamp() })
  return ref.id
}

export async function updateInvoiceLine(invoiceId: string, lineId: string, patch: Partial<{ description: string; qty: number; unitPrice: number; total: number }>) {
  const { updateDoc } = await import('firebase/firestore')
  const ref = doc(db, 'invoices', invoiceId, 'lines', lineId)
  // Recompute total if qty or unitPrice provided
  const next: any = { ...patch }
  if (typeof patch.qty === 'number' || typeof patch.unitPrice === 'number') {
    // Fetch current to compute missing fields
    const { getDoc } = await import('firebase/firestore')
    const snap = await getDoc(ref)
    const cur = (snap.exists() ? snap.data() : {}) as any
    const qty = typeof patch.qty === 'number' ? patch.qty : Number(cur.qty || 0)
    const unit = typeof patch.unitPrice === 'number' ? patch.unitPrice : Number(cur.unitPrice || 0)
    next.total = Number((qty * unit).toFixed(2))
  }
  await updateDoc(ref, next)
}

export async function deleteInvoiceLine(invoiceId: string, lineId: string) {
  const { deleteDoc } = await import('firebase/firestore')
  await deleteDoc(doc(db, 'invoices', invoiceId, 'lines', lineId))
}
