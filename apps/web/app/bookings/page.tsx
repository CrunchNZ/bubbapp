'use client'

import { useEffect, useState } from 'react'
import { RequireAgent } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'
import { createSchedule, listSchedules, createBooking } from '../../lib/booking-service'

export default function BookingsPage(){
  const { user } = useAuth()
  const [schedules, setSchedules] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [msg, setMsg] = useState<string|null>(null)
  const [location, setLocation] = useState('')
  const [slotLength, setSlotLength] = useState(20)
  const [capacity, setCapacity] = useState(3)
  const [visibility, setVisibility] = useState<'public'|'private'>('public')
  const [slot, setSlot] = useState('')
  const [scheduleId, setScheduleId] = useState('')

  const load = async () => {
    setLoading(true); setError(null)
    try{ setSchedules(await listSchedules()) } catch(e:any){ setError(e?.message || 'Failed to load schedules') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const createSched = async () => {
    try{ await createSchedule({ location, slotLengthMinutes: slotLength, capacity, visibility }); setLocation(''); setMsg('Schedule created'); await load() } catch(e:any){ setError(e?.message || 'Failed to create schedule') }
  }

  const book = async () => {
    if (!user) return
    try{ await createBooking({ scheduleId, slot, createdBy: user.uid }); setMsg('Booking created') } catch(e:any){ setError(e?.message || 'Failed to book') }
  }

  return (
    <main className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Headshot Bookings</h1>
      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
      {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}

      <RequireAgent>
        <section className="mb-6 bg-white border rounded-2xl p-4">
          <h2 className="font-medium mb-2">Create Schedule</h2>
          <div className="grid sm:grid-cols-4 gap-2">
            <input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Location" className="border rounded px-3 py-2" />
            <input type="number" value={slotLength} onChange={e=>setSlotLength(Number(e.target.value))} placeholder="Slot length (min)" className="border rounded px-3 py-2" />
            <input type="number" value={capacity} onChange={e=>setCapacity(Number(e.target.value))} placeholder="Capacity" className="border rounded px-3 py-2" />
            <select value={visibility} onChange={e=>setVisibility(e.target.value as any)} className="border rounded px-3 py-2">
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>
          <button onClick={createSched} className="mt-3 px-3 py-2 border rounded">Create</button>
        </section>
      </RequireAgent>

      <section className="mb-6 bg-white border rounded-2xl p-4">
        <h2 className="font-medium mb-2">Schedules</h2>
        {loading ? <div className="h-12 bg-neutral-100 rounded animate-pulse" /> : (
          <ul className="space-y-2">
            {schedules.map(s => (
              <li key={s.id} className="border rounded p-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{s.location}</div>
                  <div className="text-sm text-neutral-600">{s.slotLengthMinutes} min • cap {s.capacity} • {s.visibility}</div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="datetime-local" value={slot} onChange={e=>setSlot(e.target.value)} className="border rounded px-2 py-1 text-sm" />
                  <button onClick={()=>{ setScheduleId(s.id); book() }} className="px-3 py-2 border rounded text-sm">Book</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
