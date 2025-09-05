"use client"

import { useEffect, useState } from 'react'
import { collectionGroup, getDocs, query, where, orderBy } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'

type MyApproval = {
  id: string
  talentId: string
  status: string
  submittedAt?: Date
  reviewedAt?: Date
}

export default function MyApprovalsPage(){
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [items, setItems] = useState<MyApproval[]>([])

  useEffect(() => {
    const run = async () => {
      if (!user) return
      setLoading(true); setError(null)
      try{
        const q = query(
          collectionGroup(db, 'approvals'),
          where('submittedBy', '==', user.uid),
          orderBy('submittedAt', 'desc')
        )
        const snap = await getDocs(q)
        const rows: MyApproval[] = snap.docs.map(d => {
          const data:any = d.data()
          return {
            id: d.id,
            talentId: data.talentId,
            status: data.status,
            submittedAt: data.submittedAt?.toDate?.(),
            reviewedAt: data.reviewedAt?.toDate?.(),
          }
        })
        setItems(rows)
      } catch(e:any){ setError(e?.message || 'Failed to load approvals') }
      finally { setLoading(false) }
    }
    run()
  }, [user?.uid])

  return (
    <RequireAuth>
      <main className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">My Approvals</h1>
        {loading ? (
          <div className="space-y-2">
            {Array.from({length:3}).map((_,i)=> <div key={i} className="h-16 bg-neutral-100 rounded animate-pulse" />)}
          </div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>
        ) : items.length === 0 ? (
          <div className="p-6 bg-white border rounded-2xl text-neutral-600">No approvals submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {items.map(a => (
              <div key={a.id} className="bg-white border rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">Talent: {a.talentId}</div>
                  <div className="text-sm text-neutral-600">Status: <span className="capitalize">{a.status}</span></div>
                </div>
                <div className="text-xs text-neutral-500">
                  {a.submittedAt && <>Submitted {a.submittedAt.toLocaleString()}<br/></>}
                  {a.reviewedAt && <>Reviewed {a.reviewedAt.toLocaleString()}</>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}

