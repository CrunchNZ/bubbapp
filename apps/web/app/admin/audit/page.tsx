'use client'

import { useEffect, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { RequireAdmin } from '../../../components/auth-guard'

type Log = {
  id: string
  action: string
  actor: string
  target: string
  targetType: string
  timestamp: Date
  details?: any
}

export default function AuditLogsPage(){
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [rows, setRows] = useState<Log[]>([])
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('')

  const load = async () => {
    setLoading(true); setError(null)
    try{
      let q = query(collection(db, 'audit_logs'), orderBy('timestamp','desc'), limit(100))
      // simple client-side filter; Firestore composite indexes can be added later
      const snap = await getDocs(q)
      let data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any), timestamp: d.data().timestamp?.toDate?.() })) as Log[]
      if (actor) data = data.filter(r => r.actor?.includes(actor))
      if (action) data = data.filter(r => r.action?.includes(action))
      setRows(data)
    } catch(e:any){ setError(e?.message || 'Failed to load logs') }
    finally { setLoading(false) }
  }

  useEffect(()=>{ load() }, [])

  return (
    <RequireAdmin>
      <main className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Audit Logs</h1>
          <button onClick={load} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Refresh</button>
        </div>
        <div className="mb-4 grid sm:grid-cols-2 gap-2">
          <input value={actor} onChange={e=>setActor(e.target.value)} placeholder="Filter by actor UID" className="border rounded-lg px-3 py-2" />
          <input value={action} onChange={e=>setAction(e.target.value)} placeholder="Filter by action" className="border rounded-lg px-3 py-2" />
        </div>
        {loading ? (
          <div className="space-y-2">{Array.from({length:5}).map((_,i)=> <div key={i} className="h-10 bg-neutral-100 animate-pulse rounded" />)}</div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b last:border-b-0">
                    <td className="py-2 pr-3 whitespace-nowrap">{r.timestamp ? r.timestamp.toLocaleString() : ''}</td>
                    <td className="py-2 pr-3">{r.action}</td>
                    <td className="py-2 pr-3">{r.actor}</td>
                    <td className="py-2 pr-3">{r.targetType}:{r.target}</td>
                    <td className="py-2 pr-3 max-w-[320px] truncate" title={JSON.stringify(r.details)}>{r.details ? JSON.stringify(r.details) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </RequireAdmin>
  )
}

