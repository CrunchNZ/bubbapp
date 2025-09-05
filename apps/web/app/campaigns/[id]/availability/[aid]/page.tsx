'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RequireAuth } from '../../../../../components/auth-guard'
import { useAuth } from '../../../../../lib/auth-context'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../../../../lib/firebase'
import { setAvailabilityResponse } from '../../../../../lib/campaign-service'

export default function AvailabilityRespond({ params }:{ params:{ id:string; aid:string }}){
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [avail, setAvail] = useState<any>(null)
  const [msg, setMsg] = useState<string|null>(null)

  useEffect(()=>{
    const run = async () => {
      setLoading(true); setError(null)
      try{
        const snap = await getDoc(doc(db, 'campaigns', params.id, 'availabilities', params.aid))
        if (!snap.exists()) throw new Error('Not found')
        setAvail({ id: snap.id, ...(snap.data() as any) })
      } catch(e:any){ setError(e?.message || 'Failed to load') }
      finally { setLoading(false) }
    }
    run()
  }, [params.id, params.aid])

  const respond = async (r: 'yes'|'no'|'maybe') => {
    if (!user) return
    try{ await setAvailabilityResponse(params.id, params.aid, user.uid, r); setMsg(`Responded: ${r}`) } catch(e:any){ setError(e?.message || 'Failed to respond') }
  }

  return (
    <RequireAuth>
      <main className="max-w-xl mx-auto p-6">
        <Link href={`/campaigns/${params.id}`} className="text-sm text-neutral-600 hover:underline">← Back to Campaign</Link>
        <h1 className="text-2xl font-semibold mb-2 mt-2">Availability</h1>
        {loading ? (
          <div className="h-12 bg-neutral-100 rounded animate-pulse" />
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>
        ) : (
          <div className="bg-white border rounded-2xl p-4">
            <div className="text-neutral-600 mb-2">{new Date(avail.date).toLocaleString()} • <span className="capitalize">{avail.type}</span></div>
            {avail.message && <p className="mb-3">{avail.message}</p>}
            <div className="flex gap-2">
              <button onClick={()=>respond('yes')} className="px-3 py-2 rounded bg-green-600 text-white">Yes</button>
              <button onClick={()=>respond('no')} className="px-3 py-2 rounded bg-red-600 text-white">No</button>
              <button onClick={()=>respond('maybe')} className="px-3 py-2 rounded bg-neutral-600 text-white">Maybe</button>
            </div>
            {msg && <p className="text-green-700 mt-2 text-sm">{msg}</p>}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
