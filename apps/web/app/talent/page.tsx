'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { SearchBar } from '../../components/search/SearchBar'
import { TalentCard } from '../../components/talent/TalentCard'
import { Filters } from '../../components/search/Filters'
import { useRouter, useSearchParams } from 'next/navigation'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'
import { TalentService } from '../../lib/talent-service'
import { PhotoService } from '../../lib/photo-service'

type Row = any

export default function TalentPage(){
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const [gender, setGender] = useState('')
  const [eyeColor, setEyeColor] = useState('')
  const [hairColor, setHairColor] = useState('')
  const [minAge, setMinAge] = useState('')
  const [maxAge, setMaxAge] = useState('')
  const [minHeight, setMinHeight] = useState('')
  const [maxHeight, setMaxHeight] = useState('')
  const [accents, setAccents] = useState('')
  const [skills, setSkills] = useState('')
  const [cursor, setCursor] = useState<any>(null)
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const run = async () => {
      setIsLoading(true); setError(null)
      try{
        // seed from URL on first load
        const qParam = params.get('q') || ''
        const g = params.get('gender') || ''
        const ec = params.get('eyeColor') || ''
        const hc = params.get('hairColor') || ''
        const mia = params.get('minAge') || ''
        const mxa = params.get('maxAge') || ''
        const mih = params.get('minHeight') || ''
        const mxh = params.get('maxHeight') || ''
        const ac = params.get('accents') || ''
        const sk = params.get('skills') || ''
        setQuery(qParam); setGender(g); setEyeColor(ec); setHairColor(hc); setMinAge(mia); setMaxAge(mxa); setMinHeight(mih); setMaxHeight(mxh); setAccents(ac); setSkills(sk)

        const filter: any = { status: 'approved', limit: 24, offset: 0 }
        if (g) filter.gender = g
        if (ec) filter.eyeColor = ec
        if (hc) filter.hairColor = hc
        if (mia) filter.minAge = Number(mia)
        if (mxa) filter.maxAge = Number(mxa)
        if (mih) filter.minHeight = Number(mih)
        if (mxh) filter.maxHeight = Number(mxh)
        if (ac) filter.accents = ac.split(',').map(s=>s.trim()).filter(Boolean)
        if (sk) filter.skills = sk.split(',').map(s=>s.trim()).filter(Boolean)
        const { talents } = await TalentService.searchTalents(filter)
        const withThumbs = talents.map(t => ({
          ...t,
          photoUrl: t.primaryPhotoPath ? PhotoService.getResizedImageURL(t.primaryPhotoPath, '640') : undefined,
        }))
        setRows(withThumbs)
      } catch(e:any){ setError(e?.message || 'Failed to load talent') }
      finally { setIsLoading(false) }
    }
    run()
  }, [])

  const applyFilters = async () => {
    setIsLoading(true); setError(null)
    try{
      // naive parse: if query matches N-N assume age range; otherwise pass eye color/gender via quick tokens
      const ageMatch = query.match(/(\d{1,2})-(\d{1,2})/)
      const filter: any = { status: 'approved', limit: 24, offset: 0 }
      if (ageMatch) { filter.minAge = Number(ageMatch[1]); filter.maxAge = Number(ageMatch[2]) }
      if (/\bblue\b/i.test(query)) filter.eyeColor = 'blue'
      if (/\bgreen\b/i.test(query)) filter.eyeColor = 'green'
      if (/\bbrown\b/i.test(query)) filter.eyeColor = 'brown'
      if (/\bmale\b/i.test(query)) filter.gender = 'male'
      if (/\bfemale\b/i.test(query)) filter.gender = 'female'
      if (gender) filter.gender = gender
      if (eyeColor) filter.eyeColor = eyeColor
      if (hairColor) filter.hairColor = hairColor
      if (minAge) filter.minAge = Number(minAge)
      if (maxAge) filter.maxAge = Number(maxAge)
      if (minHeight) filter.minHeight = Number(minHeight)
      if (maxHeight) filter.maxHeight = Number(maxHeight)
      if (accents) filter.accents = accents.split(',').map(s=>s.trim()).filter(Boolean)
      if (skills) filter.skills = skills.split(',').map(s=>s.trim()).filter(Boolean)
      // write filters to URL
      const sp = new URLSearchParams()
      if (query) sp.set('q', query)
      if (gender) sp.set('gender', gender)
      if (eyeColor) sp.set('eyeColor', eyeColor)
      if (hairColor) sp.set('hairColor', hairColor)
      if (minAge) sp.set('minAge', minAge)
      if (maxAge) sp.set('maxAge', maxAge)
      if (minHeight) sp.set('minHeight', minHeight)
      if (maxHeight) sp.set('maxHeight', maxHeight)
      if (accents) sp.set('accents', accents)
      if (skills) sp.set('skills', skills)
      router.replace(`/talent?${sp.toString()}`)
      const { talents, nextCursor } = await TalentService.searchTalents(filter)
      const withThumbs = talents.map(t => ({
        ...t,
        photoUrl: t.primaryPhotoPath ? PhotoService.getResizedImageURL(t.primaryPhotoPath, '640') : undefined,
      }))
      setRows(withThumbs)
      setCursor(nextCursor || null)
    } catch(e:any){ setError(e?.message || 'Failed to apply filters') }
    finally { setIsLoading(false) }
  }

  const loadMore = async () => {
    setIsLoading(true)
    try{
      const filter: any = { status: 'approved', limit: 24, offset: 0, cursor }
      if (gender) filter.gender = gender
      if (eyeColor) filter.eyeColor = eyeColor
      if (minAge) filter.minAge = Number(minAge)
      if (maxAge) filter.maxAge = Number(maxAge)
      const { talents, nextCursor } = await TalentService.searchTalents(filter)
      const withThumbs = talents.map(t => ({
        ...t,
        photoUrl: t.primaryPhotoPath ? PhotoService.getResizedImageURL(t.primaryPhotoPath, '640') : undefined,
      }))
      setRows(prev => [...prev, ...withThumbs])
      setCursor(nextCursor || null)
    } finally { setIsLoading(false) }
  }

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
            onSubmit={applyFilters}
            placeholder="18-21 European blue eyes American accent"
          />
        </div>
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {query && (
            <button onClick={()=>{ setQuery(''); applyFilters() }} className="px-2 py-1 rounded bg-neutral-100">
              q: {query} ×
            </button>
          )}
          {[gender && `gender:${gender}`, eyeColor && `eye:${eyeColor}`, hairColor && `hair:${hairColor}`, minAge && `minAge:${minAge}`, maxAge && `maxAge:${maxAge}`, minHeight && `minH:${minHeight}`, maxHeight && `maxH:${maxHeight}`].filter(Boolean).map((chip: any) => (
            <span key={chip} className="px-2 py-1 rounded bg-neutral-100">{chip}</span>
          ))}
          {accents && accents.split(',').filter(Boolean).map(a => (
            <span key={`acc-${a}`} className="px-2 py-1 rounded bg-neutral-100">accent:{a}</span>
          ))}
          {skills && skills.split(',').filter(Boolean).map(s => (
            <span key={`sk-${s}`} className="px-2 py-1 rounded bg-neutral-100">skill:{s}</span>
          ))}
          {(gender||eyeColor||hairColor||minAge||maxAge||minHeight||maxHeight||accents||skills||query) && (
            <button
              onClick={()=>{ setQuery(''); setGender(''); setEyeColor(''); setHairColor(''); setMinAge(''); setMaxAge(''); setMinHeight(''); setMaxHeight(''); setAccents(''); setSkills(''); applyFilters() }}
              className="ml-auto px-3 py-1 border rounded"
            >Clear All</button>
          )}
        </div>
        <div className="mb-6">
          <Filters
            gender={gender}
            setGender={setGender}
            eyeColor={eyeColor}
            setEyeColor={setEyeColor}
            hairColor={hairColor}
            setHairColor={setHairColor}
            minAge={minAge}
            setMinAge={setMinAge}
            maxAge={maxAge}
            setMaxAge={setMaxAge}
            minHeight={minHeight}
            setMinHeight={setMinHeight}
            maxHeight={maxHeight}
            setMaxHeight={setMaxHeight}
            accents={accents}
            setAccents={setAccents}
            skills={skills}
            setSkills={setSkills}
            onApply={applyFilters}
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
        ) : rows.length === 0 ? (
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
            {rows.map((t, idx) => (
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
            {cursor && (
              <div className="col-span-full text-center mt-4">
                <button onClick={loadMore} className="px-4 py-2 border rounded-lg hover:bg-neutral-50">Load More</button>
              </div>
            )}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
