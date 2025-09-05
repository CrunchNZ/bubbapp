"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RequireAuth } from '../../../../components/auth-guard'
import { useAuth } from '../../../../lib/auth-context'
import { db } from '../../../../lib/firebase'
import { doc, getDoc, addDoc, collection, Timestamp } from 'firebase/firestore'

export default function EditTalentPage({ params }: { params: { id: string } }){
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [currentStageName, setCurrentStageName] = useState('')
  const [stageName, setStageName] = useState('')
  const [notes, setNotes] = useState('')
  // additional fields
  const [currentGender, setCurrentGender] = useState('')
  const [gender, setGender] = useState('')
  const [currentEyeColor, setCurrentEyeColor] = useState('')
  const [eyeColor, setEyeColor] = useState('')
  const [currentHairColor, setCurrentHairColor] = useState('')
  const [hairColor, setHairColor] = useState('')
  const [currentHeight, setCurrentHeight] = useState<number | ''>('')
  const [height, setHeight] = useState<number | ''>('')
  const [isOwner, setIsOwner] = useState(false)

  useEffect(()=>{
    const run = async () => {
      try{
        const tRef = doc(db, 'talent_profiles', params.id)
        const snap = await getDoc(tRef)
        if (!snap.exists()) { setError('Talent not found'); return }
        const data = snap.data() as any
        setCurrentStageName(data.stageName || '')
        setStageName(data.stageName || '')
        setCurrentGender(data.gender || '')
        setGender(data.gender || '')
        setCurrentEyeColor(data.eyeColor || '')
        setEyeColor(data.eyeColor || '')
        setCurrentHairColor(data.hairColor || '')
        setHairColor(data.hairColor || '')
        const h = data.measurements?.height
        setCurrentHeight(typeof h === 'number' ? h : '')
        setHeight(typeof h === 'number' ? h : '')
        setIsOwner(user?.uid === data.ownerUserId)
      } catch(e){
        console.error(e)
        setError('Failed to load talent')
      } finally { setLoading(false) }
    }
    run()
  }, [params.id, user?.uid])

  const submitApproval = async () => {
    if (!user) return
    setError(null)
    try{
      const diff: Record<string, any> = {}
      if (stageName !== currentStageName) diff.stageName = stageName
      if (gender !== currentGender) diff.gender = gender
      if (eyeColor !== currentEyeColor) diff.eyeColor = eyeColor
      if (hairColor !== currentHairColor) diff.hairColor = hairColor
      if (height !== currentHeight) diff['measurements.height'] = height === '' ? null : Number(height)
      if (notes.trim()) diff.notes = notes.trim()
      if (Object.keys(diff).length === 0) {
        setError('No changes to submit')
        return
      }
      const approvals = collection(db, 'talent_profiles', params.id, 'approvals')
      await addDoc(approvals, {
        talentId: params.id,
        submittedBy: user.uid,
        diff,
        status: 'pending',
        submittedAt: Timestamp.now(),
      })
      router.push(`/talent/${params.id}`)
    } catch(e:any){
      console.error(e)
      setError(e?.message || 'Failed to submit approval request')
    }
  }

  return (
    <RequireAuth>
      <main className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Edit Talent</h1>
        {loading ? (
          <div className="h-16 bg-neutral-100 rounded animate-pulse" />
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>
        ) : !isOwner ? (
          <div className="p-3 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded">Only the owner can submit edits for approval.</div>
        ) : (
          <div className="space-y-4 bg-white border rounded-2xl p-5">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Stage Name</label>
              <input value={stageName} onChange={e=>setStageName(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Gender</label>
                <select value={gender} onChange={e=>setGender(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select…</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non_binary">Non-binary</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Eye Color</label>
                <select value={eyeColor} onChange={e=>setEyeColor(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select…</option>
                  <option value="blue">Blue</option>
                  <option value="green">Green</option>
                  <option value="brown">Brown</option>
                  <option value="hazel">Hazel</option>
                  <option value="grey">Grey</option>
                  <option value="amber">Amber</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Hair Color</label>
                <select value={hairColor} onChange={e=>setHairColor(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                  <option value="">Select…</option>
                  <option value="blonde">Blonde</option>
                  <option value="brunette">Brunette</option>
                  <option value="black">Black</option>
                  <option value="red">Red</option>
                  <option value="grey">Grey</option>
                  <option value="white">White</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Height (cm)</label>
              <input value={height} onChange={e=> setHeight(e.target.value ? Number(e.target.value) : '')} type="number" className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Notes</label>
              <textarea value={notes} onChange={e=>setNotes(e.target.value)} className="w-full border rounded-lg px-3 py-2" rows={4} />
            </div>
            <div className="bg-neutral-50 border rounded p-3 text-sm">
              <div className="font-medium mb-2">Changes Preview</div>
              <ul className="list-disc pl-5 space-y-1">
                {stageName !== currentStageName ? (
                  <li>stageName: <code>{currentStageName || '—'}</code> → <code>{stageName || '—'}</code></li>
                ) : null}
                {gender !== currentGender ? (
                  <li>gender: <code>{currentGender || '—'}</code> → <code>{gender || '—'}</code></li>
                ) : null}
                {eyeColor !== currentEyeColor ? (
                  <li>eyeColor: <code>{currentEyeColor || '—'}</code> → <code>{eyeColor || '—'}</code></li>
                ) : null}
                {hairColor !== currentHairColor ? (
                  <li>hairColor: <code>{currentHairColor || '—'}</code> → <code>{hairColor || '—'}</code></li>
                ) : null}
                {height !== currentHeight ? (
                  <li>measurements.height: <code>{String(currentHeight) || '—'}</code> → <code>{String(height) || '—'}</code></li>
                ) : null}
                {notes.trim() ? (
                  <li>notes: <code>{notes}</code></li>
                ) : null}
                {stageName === currentStageName && !notes.trim() && (
                  <li className="text-neutral-500">No changes</li>
                )}
              </ul>
            </div>
            <div className="pt-2">
              <button onClick={submitApproval} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Submit for Approval</button>
            </div>
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
