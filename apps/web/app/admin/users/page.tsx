'use client'

import { useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../../lib/firebase'
import { RequireAdmin } from '../../../components/auth-guard'

const ALL_ROLES = ['admin','agent','photographer','accounts','talent','casting'] as const
type Role = typeof ALL_ROLES[number]

type RolesState = Record<Role, boolean>

export default function AdminUsersPage(){
  const [uid, setUid] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string|null>(null)
  const [message, setMessage] = useState<string|null>(null)
  const [roles, setRoles] = useState<RolesState>({
    admin:false, agent:false, photographer:false, accounts:false, talent:false, casting:false,
  })

  const loadRolesByUid = async () => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const getUserRoles = httpsCallable(functions, 'getUserRoles')
      const res: any = await getUserRoles({ uid })
      const fetched: RolesState = {
        admin: !!res.data.roles.admin,
        agent: !!res.data.roles.agent,
        photographer: !!res.data.roles.photographer,
        accounts: !!res.data.roles.accounts,
        talent: !!res.data.roles.talent,
        casting: !!res.data.roles.casting,
      }
      setRoles(fetched)
      setMessage(`Loaded roles for ${res.data.email || uid}`)
    } catch (e:any){
      setError(e?.message || 'Failed to load roles')
    } finally { setLoading(false) }
  }

  const loadRolesByEmail = async () => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const getUserByEmailRoles = httpsCallable(functions, 'getUserByEmailRoles')
      const res: any = await getUserByEmailRoles({ email })
      setUid(res.data.uid)
      const fetched: RolesState = {
        admin: !!res.data.roles.admin,
        agent: !!res.data.roles.agent,
        photographer: !!res.data.roles.photographer,
        accounts: !!res.data.roles.accounts,
        talent: !!res.data.roles.talent,
        casting: !!res.data.roles.casting,
      }
      setRoles(fetched)
      setMessage(`Loaded roles for ${res.data.email || res.data.uid}`)
    } catch (e:any){
      setError(e?.message || 'Failed to load roles')
    } finally { setLoading(false) }
  }

  const toggleRole = async (role: Role, enabled: boolean) => {
    setLoading(true); setError(null); setMessage(null)
    try{
      const setUserRole = httpsCallable(functions, 'setUserRole')
      await setUserRole({ uid, role, enabled })
      setRoles(prev => ({ ...prev, [role]: enabled }))
      setMessage(`${enabled ? 'Granted' : 'Revoked'} ${role}`)
    } catch (e:any){
      setError(e?.message || 'Failed to update role')
    } finally { setLoading(false) }
  }

  return (
    <RequireAdmin>
      <main className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-2">User Roles</h1>
        <p className="text-neutral-600 mb-6">Lookup a user by UID and grant/revoke roles.</p>

        <div className="space-y-4 rounded-2xl border p-5 bg-white">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="uid" className="block text-sm font-medium text-neutral-700 mb-1">User UID</label>
              <input
                id="uid"
                value={uid}
                onChange={(e)=>setUid(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="paste Firebase Auth UID"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-neutral-700 mb-1">User Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e)=>setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="user@example.com"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadRolesByUid}
              disabled={!uid || loading}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load by UID'}
            </button>
            <button
              onClick={loadRolesByEmail}
              disabled={!email || loading}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load by Email'}
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-800 text-sm">{error}</div>
          )}
          {message && (
            <div className="p-3 bg-green-50 border border-green-200 rounded text-green-800 text-sm">{message}</div>
          )}
        </div>

        <div className="mt-6 rounded-2xl border p-5 bg-white">
          <h2 className="text-lg font-medium mb-3">Roles</h2>
          <div className="grid grid-cols-2 gap-3">
            {ALL_ROLES.map((r)=> (
              <label key={r} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={roles[r]}
                  onChange={e=>toggleRole(r, e.target.checked)}
                  disabled={!uid || loading}
                  className="rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="capitalize">{r}</span>
              </label>
            ))}
          </div>
        </div>
      </main>
    </RequireAdmin>
  )
}
