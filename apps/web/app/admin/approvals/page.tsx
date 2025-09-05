'use client'

import { useEffect, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { functions, db } from '../../../lib/firebase'
import { useState as useReactState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { RequireAgent } from '../../../components/auth-guard'

type ApprovalItem = {
  id: string
  talentId: string
  talentName?: string
  submittedBy: string
  submittedAt: any
  diff?: Record<string, any>
}

export default function AdminApprovalsPage(){
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string|null>(null)
  const [message, setMessage] = useState<string|null>(null)
  const [items, setItems] = useState<ApprovalItem[]>([])
  const [expanded, setExpanded] = useState<Record<string, any>>({})
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [fieldNotes, setFieldNotes] = useState<Record<string, Record<string,string>>>({})
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({})

  const load = async () => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const getPendingApprovals = httpsCallable(functions, 'getPendingApprovals')
      const res: any = await getPendingApprovals({})
      setItems(res.data.approvals || [])
    } catch (e:any){
      setError(e?.message || 'Failed to load approvals')
    } finally { setLoading(false) }
  }

  useEffect(()=>{ load() }, [])

  const approve = async (talentId: string, approvalId: string) => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const approveTalent = httpsCallable(functions, 'approveTalent')
      await approveTalent({ talentId, approvalId, reviewFieldNotes: fieldNotes[approvalId] || {} })
      setMessage('Approved')
      await load()
    } catch (e:any){ setError(e?.message || 'Failed to approve') } finally { setLoading(false) }
  }

  const reject = async (talentId: string, approvalId: string) => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const notes = rejectNotes[approvalId] || 'Rejected'
      const rejectTalent = httpsCallable(functions, 'rejectTalent')
      await rejectTalent({ talentId, approvalId, notes, reviewFieldNotes: fieldNotes[approvalId] || {} })
      setMessage('Rejected')
      await load()
    } catch (e:any){ setError(e?.message || 'Failed to reject') } finally { setLoading(false) }
  }

  return (
    <RequireAgent>
      <main className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Pending Approvals</h1>
          <button onClick={load} className="px-3 py-2 rounded-lg border hover:bg-neutral-50">Refresh</button>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm mb-4">{error}</div>}
        {message && <div className="p-3 bg-green-50 border border-green-200 rounded text-green-800 text-sm mb-4">{message}</div>}

        {loading ? (
          <div className="space-y-2">
            {Array.from({length:3}).map((_,i)=> (
              <div key={i} className="h-16 bg-neutral-100 rounded animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6 bg-white border rounded-2xl text-neutral-600">No pending approvals</div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm text-neutral-600">
                {Object.values(selected).filter(Boolean).length} selected
              </div>
              <button
                onClick={async()=>{
                  setLoading(true)
                  try{
                    const ids = Object.entries(selected)
                      .filter(([,v])=>v)
                      .map(([k])=>k) // key is talentId_approvalId
                    if (ids.length === 0) return
                    const fn = httpsCallable(functions, 'bulkApproveTalents')
                    await fn({ approvalIds: ids })
                    setMessage(`Approved ${ids.length} approvals`)
                    setSelected({})
                    await load()
                  } catch(e:any){ setError(e?.message || 'Bulk approve failed') }
                  finally { setLoading(false) }
                }}
                className="px-3 py-2 border rounded-lg hover:bg-neutral-50"
              >Bulk Approve</button>
            </div>
            {items.map(item => (
              <div key={item.id} className="bg-white border rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{item.talentName || item.talentId}</h3>
                    <p className="text-sm text-neutral-600">Submitted by {item.submittedBy}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-neutral-600 mr-2 inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={!!selected[`${item.talentId}_${item.id}`]}
                        onChange={(e)=> setSelected(prev=> ({...prev, [`${item.talentId}_${item.id}`]: e.target.checked}))}
                      /> select
                    </label>
                    <button onClick={()=>approve(item.talentId, item.id)} className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Approve</button>
                    <button onClick={()=>reject(item.talentId, item.id)} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Reject</button>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-sm text-neutral-600 mb-1">Rejection notes</label>
                  <input
                    value={rejectNotes[item.id] || ''}
                    onChange={(e)=> setRejectNotes(prev => ({...prev, [item.id]: e.target.value}))}
                    className="w-full border rounded-lg px-3 py-2"
                    placeholder="Optional notes"
                  />
                </div>
                {item.diff && (
                  <DiffBlock talentId={item.talentId} approvalId={item.id} diff={item.diff} />
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </RequireAgent>
  )
}

function DiffBlock({ talentId, approvalId, diff }:{ talentId:string; approvalId:string; diff: Record<string, any> }){
  const [current, setCurrent] = useReactState<Record<string, any> | null>(null)
  const [open, setOpen] = useReactState(false)
  const [loading, setLoading] = useReactState(false)
  const [localNotes, setLocalNotes] = useReactState<Record<string,string>>({})

  const load = async () => {
    setLoading(true)
    try{
      const snap = await getDoc(doc(db, 'talent_profiles', talentId))
      setCurrent(snap.data() || {})
    } finally { setLoading(false) }
  }

  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next && !current) await load()
  }

  const fields = Object.keys(diff)
  return (
    <div className="mt-3">
      <button onClick={toggle} className="text-sm text-blue-600 hover:underline">
        {open ? 'Hide changes' : 'View changes'}
      </button>
      {open && (
        <div className="mt-2 bg-neutral-50 border rounded p-3 text-sm">
          {loading ? (
            <div className="h-10 bg-neutral-100 animate-pulse rounded" />
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <div className="font-medium mb-2">Current</div>
                <ul className="list-disc pl-5 space-y-1">
                  {fields.map(k => (
                    <li key={k}><span className="text-neutral-700">{k}</span>: <code className="text-neutral-600">{String(current?.[k])}</code></li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-medium mb-2">Proposed</div>
                <ul className="list-disc pl-5 space-y-1">
                  {fields.map(k => (
                    <li key={k}><span className="text-neutral-700">{k}</span>: <code className="text-neutral-600">{String(diff[k])}</code></li>
                  ))}
                </ul>
                <div className="mt-2">
                  <div className="font-medium mb-1">Field Notes</div>
                  {fields.map(k => (
                    <div key={k} className="mb-1">
                      <label className="text-xs text-neutral-600">{k}</label>
                      <input
                        value={localNotes[k] || ''}
                        onChange={(e)=> setLocalNotes(prev=> ({...prev, [k]: e.target.value}))}
                        className="w-full border rounded px-2 py-1 text-xs"
                        placeholder="Optional note about this change"
                      />
                    </div>
                  ))}
                  <button
                    onClick={()=>{
                      // bubble field notes up to parent state via ref callback on window
                      const ev = new CustomEvent('approval-field-notes', { detail: { approvalId, notes: localNotes } })
                      window.dispatchEvent(ev)
                    }}
                    className="mt-2 px-2 py-1 border rounded text-xs"
                  >Save Notes</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
