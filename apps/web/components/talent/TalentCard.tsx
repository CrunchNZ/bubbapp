import Image from 'next/image'
import { cn } from '@/lib/utils'

export function TalentCard({ talent }:{ talent: any }){
  return (
    <article className={cn(
      'rounded-2xl overflow-hidden border bg-white shadow-sm hover:shadow-md transition transform hover:-translate-y-[2px]'
    )}>
      <div className="relative aspect-[3/4]">
        <Image src={talent.photoUrl} alt="" fill className="object-cover" />
      </div>
      <div className="p-4">
        <h3 className="text-lg font-medium">{talent.name}</h3>
        <p className="text-neutral-600 text-sm">Age {talent.age} · {talent.eyeColor} eyes · {talent.heightCm} cm</p>
      </div>
    </article>
  )
}
