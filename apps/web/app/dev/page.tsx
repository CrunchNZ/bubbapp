'use client'

import { useEffect, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { functions, auth } from '../../lib/firebase'
import { signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth'
import Link from 'next/link'

export default function DevToolsPage() {
  const [isLocal, setIsLocal] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsLocal(typeof window !== 'undefined' && /localhost|127\.0\.0\.1/.test(window.location.host))
    const unsub = onAuthStateChanged(auth, (u)=> setUser(u))
    return () => unsub()
  }, [])

  const asDemo = async () => {
    setError(null); setMsg(null)
    try {
      const fn = httpsCallable(functions, 'devCreateDemoUser')
      const res: any = await fn({})
      await signInWithCustomToken(auth, res.data.customToken)
      setMsg('Signed in as Demo Admin')
    } catch (e: any) {
      setError(e?.message || 'Failed to create/sign-in demo user')
    }
  }

  const makeMeAdmin = async () => {
    setError(null); setMsg(null)
    try {
      if (!user) {
        // ensure we have a user in emulator
        await signInAnonymously(auth)
      }
      const fn = httpsCallable(functions, 'devElevateSelf')
      await fn({})
      setMsg('Admin role granted to current user (emulator only)')
    } catch (e: any) {
      setError(e?.message || 'Failed to elevate')
    }
  }

  if (!isLocal) {
    return (
      <main className="p-6 max-w-lg mx-auto">
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">Dev tools are only available on localhost.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="p-6 max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">Dev Tools</h1>
      <p className="text-neutral-600 text-sm">These actions work only with the Firebase Emulator Suite.</p>

      {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded">{msg}</div>}
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">{error}</div>}

      <div className="space-y-2">
        <button onClick={asDemo} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Sign in as Demo Admin</button>
        <button onClick={makeMeAdmin} className="px-4 py-2 border rounded-lg">Make Me Admin</button>
      </div>

      <div className="pt-4 border-t">
        <Link href="/" className="text-sm underline">Back to home</Link>
      </div>
    </main>
  )
}

