'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RequireAgent } from '../../components/auth-guard'
import { listCampaigns, createCampaign } from '../../lib/campaign-service'

export default function CampaignsPage(){
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [title, setTitle] = useState('')
  const [client, setClient] = useState('')

  const load = async () => {
    setLoading(true); setError(null)
    try{ setRows(await listCampaigns()) } catch(e:any){ setError(e?.message || 'Failed to load campaigns') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const create = async () => {
    if (!title.trim()) return
    setError(null)
    try{ await createCampaign({ title: title.trim(), client: client.trim() || undefined }); setTitle(''); setClient(''); await load() } catch(e:any){ setError(e?.message || 'Failed to create') }
  }

  return (
    <RequireAgent>
      <main className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Campaigns</h1>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        <div className="mb-6 bg-white border rounded-2xl p-4 grid sm:grid-cols-3 gap-2">
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Title" className="border rounded-lg px-3 py-2" />
          <input value={client} onChange={e=>setClient(e.target.value)} placeholder="Client" className="border rounded-lg px-3 py-2" />
          <button onClick={create} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Create Campaign</button>
        </div>
        {loading ? (
          <div className="space-y-2">{Array.from({length:3}).map((_,i)=>(<div key={i} className="h-12 bg-neutral-100 rounded animate-pulse"/>))}</div>
        ) : rows.length === 0 ? (
          <div className="p-6 bg-white border rounded-2xl text-neutral-600">No campaigns yet.</div>
        ) : (
          <ul className="space-y-2">
            {rows.map(c => (
              <li key={c.id} className="bg-white border rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{c.title}</div>
                  <div className="text-sm text-neutral-600">{c.client || '—'}</div>
                </div>
                <Link href={`/campaigns/${c.id}`} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Open</Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </RequireAgent>
  )
}
