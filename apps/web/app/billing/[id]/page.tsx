'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { RequireAdmin } from '../../../components/auth-guard'
import { getInvoice, listInvoiceItems, addInvoiceItem, updateInvoiceLine, deleteInvoiceLine } from '../../../lib/billing-service'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../../lib/firebase'

export default function InvoiceDetail({ params }:{ params:{ id:string }}){
  const [invoice, setInvoice] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [msg, setMsg] = useState<string|null>(null)
  const [desc, setDesc] = useState('')
  const [qty, setQty] = useState<number|''>('')
  const [unit, setUnit] = useState<number|''>('')

  const load = async () => {
    setLoading(true); setError(null)
    try{ setInvoice(await getInvoice(params.id)); setItems(await listInvoiceItems(params.id)) } catch(e:any){ setError(e?.message || 'Failed to load') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [params.id])

  const totals = useMemo(()=>{
    const sub = items.reduce((s, it)=> s + Number(it.total||0), 0)
    return { subtotal: sub, total: sub }
  }, [items])

  const add = async () => {
    if (!desc.trim() || qty === '' || unit === '') return
    try{ await addInvoiceItem(params.id, { description: desc.trim(), qty: Number(qty), unitPrice: Number(unit) }); setDesc(''); setQty(''); setUnit(''); setMsg('Item added'); await load() } catch(e:any){ setError(e?.message || 'Failed to add item') }
  }

  const exportPdf = async () => {
    try{ const fn = httpsCallable(functions, 'queueInvoicePdf'); await fn({ invoiceId: params.id }); setMsg('Invoice export queued') } catch(e:any){ setError(e?.message || 'Failed to queue export') }
  }

  const finalize = async () => {
    try { const fn = httpsCallable(functions, 'allocateInvoiceNumber'); const res:any = await fn({ invoiceId: params.id }); setMsg(`Invoice #${res.data.number} assigned`); await load() } catch(e:any){ setError(e?.message || 'Failed to assign number') }
  }

  return (
    <RequireAdmin>
      <main className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold">Invoice {invoice?.number ? `#${invoice.number}` : ''}</h1>
            {invoice?.client && <div className="text-sm text-neutral-600">{invoice.client}</div>}
          </div>
          <div className="flex items-center gap-2">
            {!invoice?.number && (
              <button onClick={finalize} className="px-3 py-2 border rounded">Finalize & Assign Number</button>
            )}
            <Link href="/billing" className="px-3 py-2 border rounded">Back</Link>
          </div>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}

        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Line Items</h2>
          <div className="grid sm:grid-cols-4 gap-2 mb-3">
            <input value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Description" className="border rounded px-3 py-2" />
            <input type="number" value={qty} onChange={e=>setQty(e.target.value ? Number(e.target.value) : '')} placeholder="Qty" className="border rounded px-3 py-2" />
            <input type="number" step="0.01" value={unit} onChange={e=>setUnit(e.target.value ? Number(e.target.value) : '')} placeholder="Unit price" className="border rounded px-3 py-2" />
            <button onClick={add} className="px-3 py-2 border rounded">Add Item</button>
          </div>
          {items.length === 0 ? <p className="text-neutral-600">No items yet.</p> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Unit</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(it => (
                  <tr key={it.id} className="border-b last:border-b-0">
                    <td className="py-2 pr-3">{it.description}</td>
                    <td className="py-2 pr-3 w-24">
                      <input
                        type="number"
                        defaultValue={it.qty}
                        className="w-24 border rounded px-2 py-1"
                        onBlur={async (e)=>{
                          const v = Number(e.currentTarget.value)
                          if (!Number.isFinite(v) || v === it.qty) return
                          try { await updateInvoiceLine(params.id, it.id, { qty: v }); setMsg('Line updated'); await load() } catch(e:any){ setError(e?.message || 'Failed to update') }
                        }}
                      />
                    </td>
                    <td className="py-2 pr-3 w-28">
                      <input
                        type="number" step="0.01"
                        defaultValue={it.unitPrice}
                        className="w-28 border rounded px-2 py-1"
                        onBlur={async (e)=>{
                          const v = Number(e.currentTarget.value)
                          if (!Number.isFinite(v) || v === it.unitPrice) return
                          try { await updateInvoiceLine(params.id, it.id, { unitPrice: v }); setMsg('Line updated'); await load() } catch(e:any){ setError(e?.message || 'Failed to update') }
                        }}
                      />
                    </td>
                    <td className="py-2 pr-3">${it.total?.toFixed?.(2) ?? Number(it.total||0).toFixed(2)}</td>
                    <td className="py-2 text-right">
                      <button
                        onClick={async ()=>{ try{ await deleteInvoiceLine(params.id, it.id); setMsg('Line deleted'); await load() } catch(e:any){ setError(e?.message || 'Failed to delete') } }}
                        className="px-2 py-1 border rounded"
                      >Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="text-right mt-3 text-sm">Subtotal: <strong>${totals.subtotal.toFixed(2)}</strong></div>
          <div className="text-right mt-1 text-sm">Total: <strong>${totals.total.toFixed(2)}</strong></div>
          <div className="text-right mt-3">
            <button onClick={exportPdf} className="px-3 py-2 border rounded">Export Invoice PDF</button>
          </div>
        </section>
      </main>
    </RequireAdmin>
  )
}
