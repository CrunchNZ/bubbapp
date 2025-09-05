'use client'

import { useEffect, useState } from 'react'
import { RequireAdmin } from '../../components/auth-guard'
import { listInvoices, createInvoice, markInvoicePaid } from '../../lib/billing-service'

export default function BillingPage(){
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [msg, setMsg] = useState<string|null>(null)
  const [client, setClient] = useState('')
  const [total, setTotal] = useState<number>(0)

  const load = async () => {
    setLoading(true); setError(null)
    try{ setRows(await listInvoices()) } catch(e:any){ setError(e?.message || 'Failed to load invoices') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const create = async () => {
    try{ await createInvoice({ client: client || undefined, total }); setClient(''); setTotal(0); setMsg('Invoice created'); await load() } catch(e:any){ setError(e?.message || 'Failed to create invoice') }
  }

  const markPaid = async (id: string) => {
    try{ await markInvoicePaid(id); setMsg('Invoice marked paid'); await load() } catch(e:any){ setError(e?.message || 'Failed to mark paid') }
  }

  return (
    <RequireAdmin>
      <main className="max-w-5xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Billing</h1>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}

        <section className="mb-6 bg-white border rounded-2xl p-4 grid sm:grid-cols-3 gap-2">
          <input value={client} onChange={e=>setClient(e.target.value)} placeholder="Client" className="border rounded px-3 py-2" />
          <input type="number" value={total} onChange={e=>setTotal(Number(e.target.value))} placeholder="Total" className="border rounded px-3 py-2" />
          <button onClick={create} className="px-3 py-2 border rounded">Create Invoice</button>
        </section>

        {loading ? <div className="h-12 bg-neutral-100 rounded animate-pulse" /> : (
          <ul className="space-y-2">
            {rows.map(inv => (
              <li key={inv.id} className="border rounded p-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{inv.client || 'Invoice'}</div>
                  <div className="text-sm text-neutral-600">${inv.total} • {inv.status}</div>
                </div>
                {inv.status !== 'paid' && (
                  <button onClick={()=>markPaid(inv.id)} className="px-3 py-2 border rounded">Mark Paid</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </RequireAdmin>
  )
}
