"use client"

import { useEffect, useState } from 'react'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'
import { TalentService } from '../../lib/talent-service'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../lib/firebase'
import Link from 'next/link'

export default function FamilyPage(){
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [talents, setTalents] = useState<any[]>([])
  const [linkId, setLinkId] = useState('')
  const [msg, setMsg] = useState<string|null>(null)

  const load = async () => {
    if (!user) return
    setLoading(true); setError(null)
    try{
      const mine = await TalentService.getTalentsByOwner(user.uid)
      const guardian = await TalentService.getTalentsByGuardian(user.uid)
      // merge unique by id
      const map = new Map<string, any>()
      ;[...mine, ...guardian].forEach(t => { const id = (t as any).id as string | undefined; if (id) map.set(id, t) })
      setTalents([...map.values()])
    } catch(e:any){ setError(e?.message || 'Failed to load family') }
    finally { setLoading(false) }
  }

  useEffect(()=>{ load() }, [user?.uid])

  const doLink = async () => {
    if (!linkId) return
    setError(null); setMsg(null)
    try{
      const fn = httpsCallable(functions, 'linkGuardian')
      await fn({ talentId: linkId })
      setMsg('Linked successfully')
      setLinkId('')
      await load()
    } catch(e:any){ setError(e?.message || 'Failed to link') }
  }

  const doUnlink = async (talentId: string) => {
    setError(null); setMsg(null)
    try{
      const fn = httpsCallable(functions, 'unlinkGuardian')
      await fn({ talentId })
      setMsg('Unlinked successfully')
      await load()
    } catch(e:any){ setError(e?.message || 'Failed to unlink') }
  }

  return (
    <RequireAuth>
      <main className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Family</h1>
          <Link href="/talent/create" className="px-3 py-2 rounded-lg bg-blue-600 text-white">Create Talent</Link>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}

        <div className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Link Existing Talent</h2>
          <div className="flex gap-2">
            <input value={linkId} onChange={e=>setLinkId(e.target.value)} placeholder="Enter Talent ID" className="flex-1 border rounded-lg px-3 py-2" />
            <button onClick={doLink} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Link</button>
          </div>
          <p className="text-xs text-neutral-500 mt-1">You must be the owner of the profile (or ask an admin) to link it to your account.</p>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({length:3}).map((_,i)=> <div key={i} className="h-16 bg-neutral-100 rounded animate-pulse" />)}
          </div>
        ) : talents.length === 0 ? (
          <div className="p-6 bg-white border rounded-2xl text-neutral-600">No linked talents yet.</div>
        ) : (
          <div className="space-y-3">
            {talents.map(t => (
              <div key={t.id} className="bg-white border rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{t.stageName || t.legalName}</div>
                  <div className="text-sm text-neutral-600">{t.id}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/talent/${t.id}`} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Open</Link>
                  {t.guardianUserId === user?.uid && (
                    <button onClick={()=>doUnlink(t.id)} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Unlink</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
