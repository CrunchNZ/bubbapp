'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'
import { listLightboxes, createLightbox } from '../../lib/lightbox-service'

export default function Lightboxes(){
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<any[]>([])
  const [name, setName] = useState('')

  const load = async () => {
    if (!user) return
    setIsLoading(true); setError(null)
    try{
      const data = await listLightboxes(user.uid)
      setRows(data)
    } catch(e:any){ setError(e?.message || 'Failed to load lightboxes') }
    finally { setIsLoading(false) }
  }

  useEffect(()=>{ load() }, [user?.uid])

  const create = async () => {
    if (!user || !name.trim()) return
    setError(null)
    try{
      await createLightbox(name.trim(), user.uid)
      setName('')
      await load()
    } catch(e:any){ setError(e?.message || 'Failed to create lightbox') }
  }

  return (
    <RequireAuth>
      <main className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold mb-2">Lightboxes</h1>
          <p className="text-neutral-600">
            {user ? `Manage your talent selections, ${user.email}` : 'Create and manage talent lightboxes'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Create Lightbox</h2>
          <div className="flex gap-2">
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="Name" className="border rounded-lg px-3 py-2 flex-1" />
            <button onClick={create} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Create</button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-6">
            {Array.from({length: 4}).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border p-5">
                <div className="h-5 bg-neutral-200 rounded mb-2"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-neutral-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-900 mb-1">No lightboxes yet</h3>
            <p className="text-neutral-600">Create your first lightbox to start organizing talent.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6">
            {rows.map(lb => (
              <Link
                key={lb.id}
                href={`/lightboxes/${lb.id}`}
                className="group rounded-2xl border border-neutral-200 p-5 hover:shadow-sm hover:border-neutral-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-medium group-hover:text-blue-600 transition-colors">
                    {lb.name}
                  </h3>
                  <svg className="w-5 h-5 text-neutral-400 group-hover:text-neutral-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <p className="text-neutral-600 mb-3">Created by you</p>
                <p className="text-xs text-neutral-400">{lb.createdAt ? lb.createdAt.toLocaleDateString() : ''}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
