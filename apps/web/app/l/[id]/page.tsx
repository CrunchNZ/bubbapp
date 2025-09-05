'use client'

import { useEffect, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../../lib/firebase'
import Image from 'next/image'
import Link from 'next/link'
import { PhotoService } from '../../../lib/photo-service'

export default function PublicLightbox({ params }:{ params:{ id:string }}){
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [lb, setLb] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [password, setPassword] = useState('')
  const [needsPassword, setNeedsPassword] = useState(false)

  useEffect(()=>{
    const run = async () => {
      setLoading(true); setError(null)
      try{
        const getShared = httpsCallable(functions, 'getSharedLightbox') as any
        const res = await getShared({ lightboxId: params.id, password })
        setLb({ id: params.id, name: (res.data as any).name })
        setItems((res.data as any).items || [])
        setNeedsPassword(false)
      } catch(e:any){
        const msg = e?.message || 'Failed to load lightbox'
        if (/Invalid password/.test(msg)) setNeedsPassword(true)
        else setError(msg)
      }
      finally { setLoading(false) }
    }
    run()
  }, [params.id, password])

  if (loading) return <main className="max-w-4xl mx-auto p-6"><div className="h-10 bg-neutral-100 animate-pulse rounded" /></main>
  if (error) return <main className="max-w-4xl mx-auto p-6"><div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div></main>

  if (needsPassword && (!lb?.sharePassword || password !== lb.sharePassword)) {
    return (
      <main className="max-w-sm mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Enter password</h1>
        <input value={password} onChange={e=>setPassword(e.target.value)} type="password" className="w-full border rounded-lg px-3 py-2 mb-3" />
        <button onClick={()=>{}} className="w-full px-3 py-2 border rounded-lg">View</button>
      </main>
    )
  }

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">{lb?.name || 'Lightbox'}</h1>
        <Link href="/" className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Bubblegum</Link>
      </div>
      {items.length === 0 ? (
        <div className="p-6 bg-white border rounded-2xl text-neutral-600">No items yet.</div>
      ) : (
        <ul className="space-y-2">
          {items.map(it => {
            const url = it.primaryPhotoPath ? PhotoService.getResizedImageURL(it.primaryPhotoPath, '320') : null
            return (
              <li key={it.id} className="bg-white border rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-neutral-100 rounded overflow-hidden relative">
                    {url ? <Image src={url} alt="" fill className="object-cover" /> : null}
                  </div>
                  <div className="font-medium">{it.talentName || it.talentId}</div>
                </div>
                <a href={`/${it.talentId}`} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">View</a>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
