'use client'
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { SearchBar } from '../../components/search/SearchBar'
import { TalentCard } from '../../components/talent/TalentCard'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'

const MOCK_TALENT = Array.from({length: 12}).map((_,i)=>({
  id: `t_${i+1}`,
  name: ['Ava','Lucas','Mia','Leo','Isla','Noah','Zoe','Liam','Ruby','Max','Evie','Finn'][i],
  age: 18+i%4,
  eyeColor: ['blue','green','brown'][i%3],
  heightCm: 160 + (i*3)%20,
  photoUrl: `https://picsum.photos/seed/${i+1}/400/500`
}))

export default function TalentPage(){
  const [query, setQuery] = useState('')
  const [isLoading] = useState(false)
  const [error] = useState<string | null>(null)
  const { user } = useAuth()

  return (
    <RequireAuth>
      <main className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold mb-2">Talent Directory</h1>
              <p className="text-neutral-600">
                {user ? `Welcome back, ${user.email}` : 'Browse and search talent profiles'}
              </p>
            </div>
            <Link
              href="/talent/create"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create Talent
            </Link>
          </div>
        </div>

        <div className="mb-6">
          <SearchBar
            value={query}
            onChange={setQuery}
            onSubmit={()=>{}}
            placeholder="18-21 European blue eyes American accent"
          />
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({length: 6}).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-neutral-200 aspect-[3/4] rounded-lg mb-3"></div>
                <div className="h-4 bg-neutral-200 rounded mb-2"></div>
                <div className="h-3 bg-neutral-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : MOCK_TALENT.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-neutral-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-900 mb-1">No talent found</h3>
            <p className="text-neutral-600">Try adjusting your search criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {MOCK_TALENT.map((t, idx) => (
              <motion.div
                key={t.id}
                initial={{opacity:0, y:6}}
                animate={{opacity:1, y:0}}
                transition={{delay: idx*0.02}}
              >
                <Link href={`/talent/${t.id}`} className="block group">
                  <TalentCard talent={t} />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
