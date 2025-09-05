'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useAuth } from '../../../lib/auth-context'
import { TalentService } from '../../../lib/talent-service'
import { createTalentSchema, CreateTalentInput } from '../../../../../packages/lib/src/talent'
import { RequireAuth } from '../../../components/auth-guard'
import { PhotoManager } from '../../../components/photos/PhotoManager'

export default function CreateTalentPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [photos, setPhotos] = useState<any[]>([])
  const [currentStep, setCurrentStep] = useState<'profile' | 'photos'>('profile')

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<CreateTalentInput>({
    resolver: zodResolver(createTalentSchema),
    defaultValues: {
      gender: 'female',
      demographics: [],
      eyeColor: 'blue',
      hairColor: 'blonde',
      location: {
        city: 'Auckland',
        country: 'New Zealand',
        lat: -36.8485,
        lng: 174.7633,
      },
      accents: [],
      languages: [],
      skills: [],
    },
  })

  const onSubmit = async (data: CreateTalentInput) => {
    if (!user) return

    setIsLoading(true)
    setError(null)

    try {
      const talentId = await TalentService.createTalent(user.uid, data)
      router.push(`/talent/${talentId}`)
    } catch (error) {
      console.error('Error creating talent:', error)
      setError('Failed to create talent profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const isMinor = watch('isMinor')

  return (
    <RequireAuth>
      <main className="min-h-screen bg-neutral-50 py-8">
        <div className="max-w-2xl mx-auto px-6">
                  <div className="mb-8">
          <Link
            href="/talent"
            className="inline-flex items-center text-sm text-neutral-600 hover:text-neutral-800 mb-4"
          >
            ← Back to Talent
          </Link>
          <h1 className="text-3xl font-semibold mb-2">Create Talent Profile</h1>
          <p className="text-neutral-600">
            Fill in the details below to create a new talent profile.
          </p>

          {/* Step Indicator */}
          <div className="flex items-center space-x-4 mt-6">
            <button
              onClick={() => setCurrentStep('profile')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentStep === 'profile'
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-current flex items-center justify-center text-sm font-medium">
                1
              </span>
              <span>Profile</span>
            </button>

            <button
              onClick={() => setCurrentStep('photos')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentStep === 'photos'
                  ? 'bg-blue-600 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-current flex items-center justify-center text-sm font-medium">
                2
              </span>
              <span>Photos</span>
            </button>
          </div>
        </div>

                  <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-8 space-y-6"
        >
          {currentStep === 'profile' ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* Basic Information */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Basic Information</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="legalName" className="block text-sm font-medium text-neutral-700 mb-1">
                    Legal Name *
                  </label>
                  <input
                    {...register('legalName')}
                    id="legalName"
                    type="text"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  {errors.legalName && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {errors.legalName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="stageName" className="block text-sm font-medium text-neutral-700 mb-1">
                    Stage Name *
                  </label>
                  <input
                    {...register('stageName')}
                    id="stageName"
                    type="text"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  {errors.stageName && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {errors.stageName.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="dob" className="block text-sm font-medium text-neutral-700 mb-1">
                  Date of Birth *
                </label>
                <input
                  {...register('dob')}
                  id="dob"
                  type="date"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
                {errors.dob && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {errors.dob.message}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <input
                  {...register('isMinor')}
                  id="isMinor"
                  type="checkbox"
                  className="rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="isMinor" className="text-sm text-neutral-700">
                  This is a minor (under 18)
                </label>
              </div>

              {isMinor && (
                <div>
                  <label htmlFor="guardianContact" className="block text-sm font-medium text-neutral-700 mb-1">
                    Guardian Contact Email
                  </label>
                  <input
                    {...register('guardianContact')}
                    id="guardianContact"
                    type="email"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              )}
            </div>

            {/* Physical Attributes */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Physical Attributes</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-neutral-700 mb-1">
                    Gender *
                  </label>
                  <select
                    {...register('gender')}
                    id="gender"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="non_binary">Non-binary</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="eyeColor" className="block text-sm font-medium text-neutral-700 mb-1">
                    Eye Color *
                  </label>
                  <select
                    {...register('eyeColor')}
                    id="eyeColor"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="blue">Blue</option>
                    <option value="green">Green</option>
                    <option value="brown">Brown</option>
                    <option value="hazel">Hazel</option>
                    <option value="grey">Grey</option>
                    <option value="amber">Amber</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hairColor" className="block text-sm font-medium text-neutral-700 mb-1">
                    Hair Color *
                  </label>
                  <select
                    {...register('hairColor')}
                    id="hairColor"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="blonde">Blonde</option>
                    <option value="brunette">Brunette</option>
                    <option value="black">Black</option>
                    <option value="red">Red</option>
                    <option value="grey">Grey</option>
                    <option value="white">White</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="heightCm" className="block text-sm font-medium text-neutral-700 mb-1">
                    Height (cm)
                  </label>
                  <input
                    {...register('measurements.height', { valueAsNumber: true })}
                    id="heightCm"
                    type="number"
                    min="100"
                    max="220"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="weightKg" className="block text-sm font-medium text-neutral-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    {...register('measurements.weight', { valueAsNumber: true })}
                    id="weightKg"
                    type="number"
                    min="30"
                    max="150"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Location</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-neutral-700 mb-1">
                    City *
                  </label>
                  <input
                    {...register('location.city')}
                    id="city"
                    type="text"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="country" className="block text-sm font-medium text-neutral-700 mb-1">
                    Country *
                  </label>
                  <input
                    {...register('location.country')}
                    id="country"
                    type="text"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-6 border-t border-neutral-200">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {isLoading ? 'Creating Profile...' : 'Create Talent Profile'}
              </button>
            </div>
          </form>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-2">Photo Management</h2>
                <p className="text-neutral-600 mb-4">
                  Upload photos for your talent profile. You can set a primary photo and reorder them.
                </p>
                <PhotoManager
                  talentId="temp" // Will be replaced with actual ID after creation
                  userId={user?.uid || ''}
                  onPhotosChange={setPhotos}
                  isEditable={true}
                />
              </div>

              <div className="pt-6 border-t border-neutral-200">
                <button
                  onClick={() => setCurrentStep('profile')}
                  className="mr-4 px-6 py-3 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 transition-colors"
                >
                  Back to Profile
                </button>
                <button
                  onClick={() => router.push('/talent')}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Finish Setup
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </RequireAuth>
  )
}
