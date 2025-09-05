import Image from 'next/image'
import { cn } from '@/lib/utils'

type CardTalent = {
  id: string
  stageName?: string
  legalName?: string
  dob?: string
  eyeColor?: string
  measurements?: { height?: number }
  location?: { city?: string }
  photoUrl?: string
  updatedAt?: Date
}

export function TalentCard({ talent }:{ talent: CardTalent }){
  const name = talent.stageName || talent.legalName || 'Talent'
  const age = talent.dob ? calcAge(talent.dob) : undefined
  return (
    <article className={cn(
      'rounded-2xl overflow-hidden border bg-white shadow-sm hover:shadow-md transition transform hover:-translate-y-[2px]'
    )}>
      <div className="relative aspect-[3/4] bg-neutral-100">
        {talent.photoUrl ? (
          <Image src={talent.photoUrl} alt="" fill className="object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-neutral-400">No image</div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-medium line-clamp-1">{name}</h3>
          {talent.updatedAt && (
            <span className="text-xs text-neutral-500 whitespace-nowrap">{timeAgo(talent.updatedAt)}</span>
          )}
        </div>
        <p className="text-neutral-600 text-sm mt-1">
          {age ? `${age} yrs` : ''}
          {talent.eyeColor ? ` · ${talent.eyeColor} eyes` : ''}
          {talent.measurements?.height ? ` · ${talent.measurements.height} cm` : ''}
        </p>
        {talent.location?.city && (
          <p className="text-xs text-neutral-500 mt-1">{talent.location.city}</p>
        )}
      </div>
    </article>
  )
}

function calcAge(dob: string){
  const d = new Date(dob)
  const t = new Date()
  let a = t.getFullYear() - d.getFullYear()
  const m = t.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--
  return a
}

function timeAgo(dt: Date){
  const diff = Date.now() - dt.getTime()
  const mins = Math.floor(diff/60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins/60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs/24)
  return `${days}d ago`
}
