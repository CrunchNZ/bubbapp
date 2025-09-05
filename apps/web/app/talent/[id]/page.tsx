import Image from 'next/image'

export default function TalentDetail({ params }: { params: { id: string }}){
  // Placeholder detail page
  return (
    <main className="p-6 max-w-5xl mx-auto">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-200">
          <Image src={`https://picsum.photos/seed/${params.id}/800/1000`} alt="" fill className="object-cover" />
        </div>
        <div>
          <h1 className="text-3xl font-semibold mb-2">Talent {params.id}</h1>
          <p className="text-neutral-600">Age 20 · Blue eyes · 172 cm</p>
          <div className="mt-6 space-x-3">
            <button className="rounded-2xl px-4 py-2 bg-brand text-white">Add to Lightbox</button>
            <button className="rounded-2xl px-4 py-2 border border-neutral-300">Message</button>
          </div>
        </div>
      </div>
    </main>
  )
}
