'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RequireAgent } from '../../../components/auth-guard'
import { getCampaign, listCampaignRoles, addCampaignRole, createAvailabilityRequest, listAvailabilities } from '../../../lib/campaign-service'

export default function CampaignDetail({ params }:{ params:{ id: string }}){
  const [camp, setCamp] = useState<any>(null)
  const [roles, setRoles] = useState<any[]>([])
  const [avails, setAvails] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [roleName, setRoleName] = useState('')
  const [roleAgeMin, setRoleAgeMin] = useState<number|''>('')
  const [roleAgeMax, setRoleAgeMax] = useState<number|''>('')
  const [roleGender, setRoleGender] = useState('')
  const [availType, setAvailType] = useState<'audition'|'callback'|'wardrobe'|'shoot'>('audition')
  const [availDate, setAvailDate] = useState('')
  const [availMessage, setAvailMessage] = useState('')
  const [availRoleId, setAvailRoleId] = useState('')
  const [msg, setMsg] = useState<string|null>(null)

  const load = async () => {
    setLoading(true); setError(null)
    try{
      setCamp(await getCampaign(params.id))
      setRoles(await listCampaignRoles(params.id))
      setAvails(await listAvailabilities(params.id))
    } catch(e:any){ setError(e?.message || 'Failed to load campaign') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [params.id])

  const addRole = async () => {
    if (!roleName.trim()) return
    try{
      await addCampaignRole(params.id, {
        name: roleName.trim(),
        ageMin: roleAgeMin === '' ? undefined : Number(roleAgeMin),
        ageMax: roleAgeMax === '' ? undefined : Number(roleAgeMax),
        gender: roleGender || undefined,
      })
      setRoleName(''); setRoleAgeMin(''); setRoleAgeMax(''); setRoleGender('');
      await load(); setMsg('Role added')
    } catch(e:any){ setError(e?.message || 'Failed to add role') }
  }

  const sendAvailability = async () => {
    if (!availDate) return
    try{ await createAvailabilityRequest(params.id, { type: availType, date: availDate, message: availMessage || undefined, roleId: availRoleId || undefined }); setAvailMessage(''); setAvailDate(''); setAvailRoleId(''); setMsg('Availability request created'); await load() } catch(e:any){ setError(e?.message || 'Failed to create availability') }
  }

  return (
    <RequireAgent>
      <main className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">{camp?.title || 'Campaign'}</h1>
          <Link href="/campaigns" className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Back</Link>
        </div>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}

        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Roles</h2>
          <div className="grid sm:grid-cols-5 gap-2 mb-3">
            <input value={roleName} onChange={e=>setRoleName(e.target.value)} placeholder="Role name" className="border rounded-lg px-3 py-2" />
            <input type="number" value={roleAgeMin} onChange={e=>setRoleAgeMin(e.target.value ? Number(e.target.value) : '')} placeholder="Age min" className="border rounded-lg px-3 py-2" />
            <input type="number" value={roleAgeMax} onChange={e=>setRoleAgeMax(e.target.value ? Number(e.target.value) : '')} placeholder="Age max" className="border rounded-lg px-3 py-2" />
            <select value={roleGender} onChange={e=>setRoleGender(e.target.value)} className="border rounded-lg px-3 py-2">
              <option value="">Any gender</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="non_binary">Non-binary</option>
            </select>
            <button onClick={addRole} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Add Role</button>
          </div>
          {roles.length === 0 ? <p className="text-neutral-600">No roles yet.</p> : (
            <ul className="list-disc pl-5">
              {roles.map(r => (<li key={r.id}>{r.name} {r.ageMin?`• ${r.ageMin}-${r.ageMax||'+'}`:''} {r.gender?`• ${r.gender}`:''}</li>))}
            </ul>
          )}
        </section>

        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Availability Request</h2>
          <div className="grid sm:grid-cols-4 gap-2 mb-3">
            <select value={availType} onChange={e=>setAvailType(e.target.value as any)} className="border rounded-lg px-3 py-2">
              <option value="audition">Audition</option>
              <option value="callback">Callback</option>
              <option value="wardrobe">Wardrobe</option>
              <option value="shoot">Shoot</option>
            </select>
            <input type="datetime-local" value={availDate} onChange={e=>setAvailDate(e.target.value)} className="border rounded-lg px-3 py-2" />
            <input value={availMessage} onChange={e=>setAvailMessage(e.target.value)} placeholder="Message (optional)" className="border rounded-lg px-3 py-2" />
            <select value={availRoleId} onChange={e=>setAvailRoleId(e.target.value)} className="border rounded-lg px-3 py-2">
              <option value="">All roles</option>
              {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <button onClick={sendAvailability} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Create Availability</button>
        </section>

        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Availabilities</h2>
          {avails.length === 0 ? (
            <p className="text-neutral-600">No availability requests yet.</p>
          ) : (
            <ul className="space-y-2">
              {avails.map(a => {
                const counts = { yes: 0, no: 0, maybe: 0 }
                const resp = a.responses || {}
                Object.values(resp).forEach((r: any) => { if (r.response && counts[r.response as 'yes'|'no'|'maybe'] !== undefined) counts[r.response as 'yes'|'no'|'maybe']++ })
                const roleName = a.roleId ? (roles.find(r=>r.id===a.roleId)?.name || a.roleId) : 'All roles'
                return (
                  <li key={a.id} className="border rounded-lg p-3 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium capitalize">{a.type} • <span className="text-neutral-600">{roleName}</span></div>
                      <div className="text-neutral-600">{new Date(a.date).toLocaleString()} • Yes {counts.yes} · No {counts.no} · Maybe {counts.maybe}</div>
                      {a.message && <div className="text-neutral-600">{a.message}</div>}
                    </div>
                    <Link href={`/campaigns/${params.id}/availability/${a.id}`} className="px-3 py-2 border rounded-lg hover:bg-neutral-50">Open</Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Responses by Role</h2>
          {roles.length === 0 ? <p className="text-neutral-600">No roles</p> : (
            <ul className="grid sm:grid-cols-2 gap-3">
              {roles.map(r => {
                const related = avails.filter(a => a.roleId === r.id)
                const totals = related.reduce((acc, a) => {
                  const resp = a.responses || {}
                  Object.values(resp).forEach((rv: any) => { if (rv.response) acc[rv.response] = (acc[rv.response]||0)+1 })
                  return acc
                }, {} as Record<string, number>)
                if (related.length === 0) return null
                return (
                  <li key={r.id} className="border rounded p-3 text-sm">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-neutral-600">Yes {totals['yes']||0} · No {totals['no']||0} · Maybe {totals['maybe']||0}</div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>
    </RequireAgent>
  )
}
