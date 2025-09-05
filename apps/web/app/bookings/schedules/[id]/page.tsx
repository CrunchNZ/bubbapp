'use client'

import { useEffect, useMemo, useState } from 'react'
import { RequireAgent } from '../../../../components/auth-guard'
import { listBookingsBySchedule, setBookingCheckIn } from '../../../../lib/booking-service'

export default function ScheduleDayView({ params }:{ params:{ id:string }}){
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)
  const [msg, setMsg] = useState<string|null>(null)
  const [date, setDate] = useState('')

  const load = async () => {
    setLoading(true); setError(null)
    try{ setRows(await listBookingsBySchedule(params.id)) } catch(e:any){ setError(e?.message || 'Failed to load bookings') } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [params.id])

  const toggle = async (id: string, checkedIn: boolean) => {
    try{ await setBookingCheckIn(id, !checkedIn); setMsg('Updated'); await load() } catch(e:any){ setError(e?.message || 'Failed to update') }
  }

  const filtered = useMemo(()=>{
    if (!date) return rows
    try{
      const target = new Date(date)
      return rows.filter(b => {
        const d = new Date(b.slot)
        return d.getFullYear()===target.getFullYear() && d.getMonth()===target.getMonth() && d.getDate()===target.getDate()
      })
    } catch { return rows }
  }, [rows, date])

  const exportCsv = () => {
    const header = ['bookingId','slot','createdBy','checkedIn']
    const lines = [header.join(',')]
    filtered.forEach(b => {
      lines.push([b.id, b.slot, b.createdBy, b.checkedIn? 'yes':'no'].join(','))
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bookings-${params.id}${date?'-'+date:''}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <RequireAgent>
      <main className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-4">Schedule</h1>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded mb-3">{error}</div>}
        {msg && <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded mb-3">{msg}</div>}
        <div className="flex items-center gap-2 mb-3">
          <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="border rounded px-2 py-1 text-sm" />
          <button onClick={exportCsv} className="px-3 py-2 border rounded text-sm">Export CSV</button>
        </div>
        {loading ? <div className="h-12 bg-neutral-100 rounded animate-pulse" /> : (
          <ul className="space-y-2">
            {filtered.map(b => (
              <li key={b.id} className="border rounded p-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{new Date(b.slot).toLocaleString()}</div>
                  <div className="text-sm text-neutral-600">by {b.createdBy}</div>
                </div>
                <button onClick={()=>toggle(b.id, !!b.checkedIn)} className={`px-3 py-2 border rounded ${b.checkedIn?'bg-green-100 border-green-300':'bg-white'}`}>{b.checkedIn?'Checked In':'Check In'}</button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </RequireAgent>
  )
}
