'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '../../../lib/auth-context'
import { collection, doc, getDoc, getDocs, orderBy, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../../../lib/firebase'
import Link from 'next/link'
import Image from 'next/image'
import { PhotoService } from '../../../lib/photo-service'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../../lib/firebase'
import { listLightboxItems, removeItemFromLightbox, reorderLightboxItems } from '../../../lib/lightbox-service'

export default function LightboxDetail({ params }:{ params:{ id:string }}){
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [lb, setLb] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [shareEnabled, setShareEnabled] = useState(false)
  const [sharePassword, setSharePassword] = useState('')
  const [jobs, setJobs] = useState<any[]>([])
  const [toast, setToast] = useState<string|null>(null)

  useEffect(()=>{
    const run = async () => {
      setLoading(true); setError(null)
      try{
        const lbSnap = await getDoc(doc(db, 'lightboxes', params.id))
        const data:any = lbSnap.data()
        setLb({ id: lbSnap.id, ...data })
        setShareEnabled(!!data?.shareEnabled)
        setSharePassword(data?.sharePassword || '')
        setItems(await listLightboxItems(params.id))
      } catch(e:any){ setError(e?.message || 'Failed to load lightbox') }
      finally { setLoading(false) }
    }
    run()
  }, [params.id])

  useEffect(()=>{
    const run = async ()=>{
      try{
        const snap = await getDocs(query(collection(db, 'pdf_jobs'), where('lightboxId','==', params.id), orderBy('createdAt','desc')))
        setJobs(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
      } catch {}
    }
    run()
  }, [params.id])

  const queueExport = async (kind:'onepager'|'contactsheet') => {
    const fn = httpsCallable(functions, 'queueLightboxPdf');
    await fn({ lightboxId: params.id, kind })
    setToast(`Export queued: ${kind}`)
    setTimeout(()=> setToast(null), 2000)
    // Poll jobs for a short window
    const start = Date.now()
    const poll = async () => {
      const snap = await getDocs(query(collection(db, 'pdf_jobs'), where('lightboxId','==', params.id), orderBy('createdAt','desc')))
      setJobs(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })))
      if (Date.now() - start < 20000) setTimeout(poll, 3000)
    }
    setTimeout(poll, 3000)
  }

  return (
    <main className="max-w-4xl mx-auto p-6">
      {loading ? (
        <div className="h-10 bg-neutral-100 animate-pulse rounded" />
      ) : error ? (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-semibold">{lb?.name || 'Lightbox'}</h1>
            <Link href="/lightboxes" className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Back</Link>
          </div>
          <div className="mb-4 bg-white border rounded-2xl p-4">
            <h2 className="font-medium mb-2">Share</h2>
            <div className="grid sm:grid-cols-3 gap-2 items-center">
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={shareEnabled} onChange={e=>setShareEnabled(e.target.checked)} />
                Enable public share
              </label>
              <input value={sharePassword} onChange={e=>setSharePassword(e.target.value)} placeholder="Optional password" className="border rounded-lg px-3 py-2" />
              <button onClick={async()=>{ await updateDoc(doc(db, 'lightboxes', params.id), { shareEnabled, sharePassword }) }} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Save</button>
            </div>
            {shareEnabled && (
              <p className="text-xs text-neutral-600 mt-2">Public URL: <code>{`${location.origin}/l/${lb?.id}`}</code></p>
            )}
          </div>
          <div className="mb-4 flex items-center gap-2">
            <button onClick={()=>queueExport('onepager')} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Export One‑Pager</button>
            <button onClick={()=>queueExport('contactsheet')} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Export Contact Sheet</button>
          </div>
          {jobs.length > 0 && (
            <div className="mb-4 bg-white border rounded-2xl p-4">
              <h2 className="font-medium mb-2">Export Jobs</h2>
              <ul className="text-sm space-y-1">
                {jobs.map(j => (
                  <li key={j.id} className="flex items-center justify-between">
                    <span>{j.kind} — {j.status}</span>
                    {j.downloadUrl ? <a href={j.downloadUrl} className="text-blue-600 hover:underline" target="_blank" rel="noreferrer">Download</a> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {items.length === 0 ? (
            <div className="p-6 bg-white border rounded-2xl text-neutral-600">No items yet.</div>
          ) : (
            <ul className="space-y-2">
              {items.map((it, idx) => {
                const url = it.primaryPhotoPath ? PhotoService.getResizedImageURL(it.primaryPhotoPath, '320') : null
                return (
                  <li key={it.id} className="bg-white border rounded-2xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-neutral-100 rounded overflow-hidden relative">
                        {url ? <Image src={url} alt="" fill className="object-cover" /> : null}
                      </div>
                      <div>
                        <div className="font-medium">{it.talentName || it.talentId}</div>
                        <div className="text-xs text-neutral-500">{it.addedAt?.toDate?.()?.toLocaleString?.() || ''}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="px-2 py-1 border rounded-lg text-xs"
                        onClick={async()=>{
                          const next = [...items]
                          if (idx === 0) return
                          ;[next[idx-1], next[idx]] = [next[idx], next[idx-1]]
                          setItems(next)
                          await reorderLightboxItems(params.id, next.map(n=>n.id))
                        }}
                      >↑</button>
                      <button
                        className="px-2 py-1 border rounded-lg text-xs"
                        onClick={async()=>{
                          const next = [...items]
                          if (idx === items.length-1) return
                          ;[next[idx+1], next[idx]] = [next[idx], next[idx+1]]
                          setItems(next)
                          await reorderLightboxItems(params.id, next.map(n=>n.id))
                        }}
                      >↓</button>
                      <button
                        className="px-3 py-2 border rounded-lg hover:bg-neutral-50"
                        onClick={async()=>{ await removeItemFromLightbox(params.id, it.id); setItems(items.filter(x=>x.id!==it.id)) }}
                      >Remove</button>
                      <Link href={`/talent/${it.talentId}`} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Open</Link>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-neutral-900 text-white text-sm px-4 py-2 rounded">{toast}</div>
      )}
    </main>
  )
}
