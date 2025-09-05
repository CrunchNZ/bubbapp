"use client"
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { TalentService } from '../../../lib/talent-service'
import type { TalentProfile, Photo } from '../../../../../packages/lib/src/talent'
import { PhotoGallery } from '../../../components/photos/PhotoGallery'
import { useAuth } from '../../../lib/auth-context'
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../../lib/firebase'
import { PhotoService } from '../../../lib/photo-service'
import { listLightboxes, addToLightbox } from '../../../lib/lightbox-service'

export default function TalentDetail({ params }: { params: { id: string } }) {
  const { user, claims } = useAuth()
  const [talent, setTalent] = useState<TalentProfile | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)
  const [lightboxes, setLightboxes] = useState<any[]>([])
  const [selectedLb, setSelectedLb] = useState('')
  const [versions, setVersions] = useState<any[]>([])

  useEffect(() => {
    const run = async () => {
      try {
        const t = await TalentService.getTalent(params.id)
        if (!t) {
          setError('Talent not found')
          setLoading(false)
          return
        }
        setTalent(t)
        const ph = await TalentService.getPhotos(params.id)
        setPhotos(ph)
        // Fetch pending approvals for this talent
        const approvalsQ = query(
          collection(db, 'talent_profiles', params.id, 'approvals'),
          where('status', '==', 'pending')
        )
        const snap = await getDocs(approvalsQ)
        const first = snap.docs[0]
        setPendingApprovalId(first ? first.id : null)
      } catch (e) {
        console.error(e)
        setError('Failed to load talent')
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [params.id])

  useEffect(()=>{
    const loadLbs = async () => {
      if (!user) return
      try { setLightboxes(await listLightboxes(user.uid)) } catch {}
    }
    loadLbs()
  }, [user?.uid])

  useEffect(()=>{
    const loadVersions = async () => {
      try{
        const q = query(collection(db, 'talent_profiles', params.id, 'versions'), orderBy('approvedAt','desc'))
        const snap = await getDocs(q)
        setVersions(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
      } catch {}
    }
    loadVersions()
  }, [params.id])

  if (loading) {
    return (
      <main className="p-6 max-w-5xl mx-auto">
        <div className="animate-pulse h-6 w-40 bg-neutral-200 mb-4 rounded" />
        <div className="grid md:grid-cols-2 gap-6">
          <div className="aspect-[3/4] bg-neutral-200 rounded-2xl" />
          <div className="space-y-3">
            <div className="h-6 bg-neutral-200 rounded w-2/3" />
            <div className="h-4 bg-neutral-200 rounded w-1/2" />
          </div>
        </div>
      </main>
    )
  }

  if (error || !talent) {
    return (
      <main className="p-6 max-w-3xl mx-auto">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error || 'Talent not found'}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="p-6 max-w-5xl mx-auto">
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-200">
          {(() => {
            const primary = photos.find(p => p.isPrimary) || photos[0]
            if (!primary) return <div className="w-full h-full grid place-items-center text-neutral-500">No photo</div>
            const url = PhotoService.getResizedImageURL(primary.path, '640')
            return <Image src={url} alt={`${talent.stageName} photo`} fill className="object-cover" />
          })()}
        </div>
        <div>
          <h1 className="text-3xl font-semibold mb-2">{talent.stageName}</h1>
          <p className="text-neutral-600">
            {formatAge(talent.dob)}
            {talent.eyeColor ? ` · ${talent.eyeColor} eyes` : ''}
            {talent.measurements?.height ? ` · ${talent.measurements.height} cm` : ''}
          </p>
          <div className="mt-4 text-sm text-neutral-600">
            <p>{talent.location?.city}, {talent.location?.country}</p>
            {talent.skills?.length ? (
              <p className="mt-1">Skills: {talent.skills.join(', ')}</p>
            ) : null}
            {talent.accents?.length ? (
              <p className="mt-1">Accents: {talent.accents.join(', ')}</p>
            ) : null}
            {talent.languages?.length ? (
              <p className="mt-1">Languages: {talent.languages.join(', ')}</p>
            ) : null}
            {talent.unionStatus ? (
              <p className="mt-1">Union: {talent.unionStatus}</p>
            ) : null}
          </div>
          {talent.demographics?.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {talent.demographics.map((d,i)=> (
                <span key={i} className="text-xs px-2 py-1 rounded bg-neutral-100 text-neutral-700">{d}</span>
              ))}
            </div>
          ) : null}

          {(claims?.admin || claims?.agent) && lightboxes.length > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <select value={selectedLb} onChange={e=>setSelectedLb(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                <option value="">Add to lightbox…</option>
                {lightboxes.map(lb => <option key={lb.id} value={lb.id}>{lb.name}</option>)}
              </select>
              <button
                disabled={!selectedLb}
                onClick={async()=>{ if(!selectedLb) return; await addToLightbox(selectedLb, params.id); setActionMsg('Added to lightbox') }}
                className="px-3 py-2 border rounded-lg text-sm disabled:opacity-50"
              >Add</button>
            </div>
          )}
          {/* Owner quick link to submit edits */}
          {user?.uid === (talent as any).ownerUserId && (
            <div className="mt-4">
              <a href={`/talent/${params.id}/edit`} className="inline-flex items-center px-3 py-2 border rounded-lg hover:bg-neutral-50 text-sm">Submit Edits for Approval</a>
            </div>
          )}

          {pendingApprovalId && (
            <ApproveControls
              talentId={params.id}
              approvalId={pendingApprovalId}
              onMessage={setActionMsg}
            />
          )}
      </div>
    </div>

      <PhotoGallery
        talentId={params.id}
        userId={user?.uid || ''}
        photos={photos}
        onReorder={()=>{}}
        onDelete={()=>{}}
        onSetPrimary={()=>{}}
        isEditable={!!(user?.uid === (talent as any).ownerUserId || claims?.admin)}
      />
      {versions.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-medium mb-2">Version History</h2>
          <ul className="space-y-2">
            {versions.map((v, idx) => (
              <li key={v.id} className="bg-white border rounded-2xl p-4 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Version {v.version}</div>
                    <div className="text-neutral-600">Approved by {v.approvedBy} on {v.approvedAt?.toDate?.()?.toLocaleString?.() || ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <details>
                      <summary className="cursor-pointer">Snapshot</summary>
                      <pre className="mt-2 bg-neutral-50 p-3 rounded max-h-64 overflow-auto">{JSON.stringify(v.data, null, 2)}</pre>
                    </details>
                    {idx < versions.length - 1 && (
                      <details>
                        <summary className="cursor-pointer">Diff vs prev</summary>
                        <DiffView current={v.data} previous={versions[idx+1].data} />
                      </details>
                    )}
                  </div>
                </div>
                {v.reviewFieldNotes && Object.keys(v.reviewFieldNotes).length > 0 && (
                  <div className="mt-2 p-3 bg-neutral-50 rounded">
                    <div className="font-medium mb-1">Review Notes</div>
                    <ul className="list-disc pl-5">
                      {Object.entries(v.reviewFieldNotes).map(([k,val]: any) => (
                        <li key={k}><span className="text-neutral-700">{k}</span>: <span className="text-neutral-600">{String(val)}</span></li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {actionMsg && (
        <InlineToast message={actionMsg} onClose={() => setActionMsg(null)} />
      )}
    </main>
  )
}

function ApproveControls({ talentId, approvalId, onMessage }:{ talentId:string; approvalId:string; onMessage:(m:string)=>void }){
  const { claims } = useAuth()
  const canApprove = !!(claims?.admin || claims?.agent)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string|null>(null)
  const [notes, setNotes] = useState('')

  if (!canApprove) return null

  const doApprove = async () => {
    setLoading(true); setError(null)
    try{
      const approveTalent = httpsCallable(functions, 'approveTalent')
      await approveTalent({ talentId, approvalId, notes })
      onMessage('Approved successfully')
    } catch(e:any){ setError(e?.message || 'Failed to approve') } finally { setLoading(false) }
  }
  const doReject = async () => {
    setLoading(true); setError(null)
    try{
      const rejectTalent = httpsCallable(functions, 'rejectTalent')
      await rejectTalent({ talentId, approvalId, notes: notes || 'Rejected' })
      onMessage('Rejected with notes')
    } catch(e:any){ setError(e?.message || 'Failed to reject') } finally { setLoading(false) }
  }

  return (
    <div className="mt-6 p-4 border rounded-2xl bg-white space-y-3">
      <p className="text-sm">Pending approval detected for this profile.</p>
      {error && <div className="p-2 text-sm bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>}
      <input
        value={notes}
        onChange={(e)=>setNotes(e.target.value)}
        placeholder="Optional review notes"
        className="w-full border rounded-lg px-3 py-2 text-sm"
      />
      <div className="flex gap-2">
        <button onClick={doApprove} disabled={loading} className="px-3 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">Approve</button>
        <button onClick={doReject} disabled={loading} className="px-3 py-2 border rounded-lg disabled:opacity-50">Reject</button>
      </div>
    </div>
  )
}

function InlineToast({ message, onClose }:{ message:string; onClose:()=>void }){
  useEffect(()=>{
    const t = setTimeout(onClose, 3000)
    return ()=> clearTimeout(t)
  }, [onClose])
  return (
    <div className="fixed bottom-6 right-6 z-40">
      <div className="bg-neutral-900 text-white text-sm px-4 py-3 rounded-lg shadow-lg">
        {message}
      </div>
    </div>
  )
}

function DiffView({ current, previous }:{ current:any; previous:any }){
  const keys = Array.from(new Set([...(Object.keys(current||{})), ...(Object.keys(previous||{}))]))
  const changes = keys.filter(k => JSON.stringify(current?.[k]) !== JSON.stringify(previous?.[k]))
  if (changes.length === 0) return <div className="text-neutral-600 text-xs">No differences</div>
  return (
    <div className="mt-2 bg-white border rounded p-3 text-xs max-h-64 overflow-auto">
      <table className="w-full">
        <thead>
          <tr className="text-left">
            <th className="pr-3">Field</th>
            <th className="pr-3">Previous</th>
            <th>Current</th>
          </tr>
        </thead>
        <tbody>
          {changes.map(k => (
            <tr key={k} className="align-top">
              <td className="pr-3 font-medium whitespace-nowrap">{k}</td>
              <td className="pr-3"><code>{String(previous?.[k])}</code></td>
              <td><code>{String(current?.[k])}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function formatAge(dob?: string){
  if (!dob) return ''
  const d = new Date(dob)
  const today = new Date()
  let age = today.getFullYear() - d.getFullYear()
  const m = today.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--
  return `${age} yrs`
}
