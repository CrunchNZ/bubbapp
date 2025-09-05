'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PhotoUpload } from './PhotoUpload'
import { PhotoGallery } from './PhotoGallery'
import { PhotoService, UploadResult } from '../../lib/photo-service'
import { Photo } from '../../../../packages/lib/src/talent'

interface PhotoManagerProps {
  talentId: string
  userId: string
  initialPhotos?: Photo[]
  onPhotosChange?: (photos: Photo[]) => void
  isEditable?: boolean
}

export function PhotoManager({
  talentId,
  userId,
  initialPhotos = [],
  onPhotosChange,
  isEditable = true,
}: PhotoManagerProps) {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Load photos on mount
  useEffect(() => {
    loadPhotos()
  }, [talentId])

  const loadPhotos = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const loadedPhotos = await PhotoService.getPhotos(talentId)
      setPhotos(loadedPhotos)
      onPhotosChange?.(loadedPhotos)
    } catch (error) {
      console.error('Failed to load photos:', error)
      setError('Failed to load photos')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUploadComplete = (result: UploadResult) => {
    setPhotos(prev => {
      const newPhotos = [...prev, result.photo]
      onPhotosChange?.(newPhotos)
      return newPhotos
    })

    setSuccessMessage('Photo uploaded successfully!')
    setTimeout(() => setSuccessMessage(null), 3000)
  }

  const handleUploadError = (error: string) => {
    setError(error)
    setTimeout(() => setError(null), 5000)
  }

  const handleDelete = (photoId: string) => {
    setPhotos(prev => {
      const newPhotos = prev.filter(photo => photo.id !== photoId)
      onPhotosChange?.(newPhotos)
      return newPhotos
    })

    setSuccessMessage('Photo deleted successfully!')
    setTimeout(() => setSuccessMessage(null), 3000)
  }

  const handleSetPrimary = (photoId: string) => {
    setPhotos(prev => {
      const newPhotos = prev.map(photo => ({
        ...photo,
        isPrimary: photo.id === photoId,
      }))
      onPhotosChange?.(newPhotos)
      return newPhotos
    })

    setSuccessMessage('Primary photo updated!')
    setTimeout(() => setSuccessMessage(null), 3000)
  }

  const handleReorder = async (photoIds: string[]) => {
    try {
      await PhotoService.reorderPhotos(talentId, photoIds, userId)
      // Update local state order to match
      setPhotos(prev => {
        const byId = new Map(prev.map(p => [p.id, p]))
        const reordered = photoIds.map(id => byId.get(id)!).filter(Boolean)
        onPhotosChange?.(reordered as Photo[])
        return reordered as Photo[]
      })
    } catch (error) {
      console.error('Failed to reorder photos:', error)
      setError('Failed to reorder photos')
    }
  }

  return (
    <div className="space-y-6">
      {/* Success Message */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-green-50 border border-green-200 rounded-lg p-4"
          >
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-green-600 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <p className="text-green-800 text-sm">{successMessage}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-red-600 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Upload */}
      {isEditable && (
        <div>
          <h3 className="text-lg font-medium text-neutral-900 mb-4">Upload Photos</h3>
          <PhotoUpload
            talentId={talentId}
            userId={userId}
            onUploadComplete={handleUploadComplete}
            onUploadError={handleUploadError}
            disabled={isLoading}
          />
        </div>
      )}

      {/* Photo Gallery */}
      <div>
        <h3 className="text-lg font-medium text-neutral-900 mb-4">Photo Gallery</h3>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({length: 3}).map((_, i) => (
              <div key={i} className="animate-pulse bg-neutral-100 rounded-lg h-20"></div>
            ))}
          </div>
        ) : (
          <PhotoGallery
            talentId={talentId}
            userId={userId}
            photos={photos}
            onReorder={handleReorder}
            onDelete={handleDelete}
            onSetPrimary={handleSetPrimary}
            isEditable={isEditable}
          />
        )}
      </div>
    </div>
  )
}
