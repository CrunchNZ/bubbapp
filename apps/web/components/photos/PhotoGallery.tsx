'use client'

import { useState } from 'react'
import { motion, Reorder } from 'framer-motion'
import Image from 'next/image'
import { Photo } from '../../../../packages/lib/src/talent'
import { PhotoService } from '../../lib/photo-service'
import { useAuth } from '../../lib/auth-context'
import { httpsCallable } from 'firebase/functions'
import { functions } from '../../lib/firebase'

interface PhotoGalleryProps {
  talentId: string
  userId: string
  photos: Photo[]
  onReorder?: (photoIds: string[]) => void
  onDelete?: (photoId: string) => void
  onSetPrimary?: (photoId: string) => void
  isEditable?: boolean
}

export function PhotoGallery({
  talentId,
  userId,
  photos,
  onReorder,
  onDelete,
  onSetPrimary,
  isEditable = true,
}: PhotoGalleryProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [moderatingId, setModeratingId] = useState<string | null>(null)
  const { claims } = useAuth()

  const canModerate = claims?.admin || claims?.agent

  const handleDelete = async (photoId: string) => {
    if (!window.confirm('Are you sure you want to delete this photo?')) {
      return
    }

    setDeletingId(photoId)
    try {
      await PhotoService.deletePhoto(talentId, photoId, userId)
      onDelete?.(photoId)
    } catch (error) {
      console.error('Failed to delete photo:', error)
      alert('Failed to delete photo. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleSetPrimary = async (photoId: string) => {
    try {
      await PhotoService.setPrimaryPhoto(talentId, photoId, userId)
      onSetPrimary?.(photoId)
    } catch (error) {
      console.error('Failed to set primary photo:', error)
      alert('Failed to set primary photo. Please try again.')
    }
  }

  const handleModerate = async (photoId: string) => {
    if (!canModerate) return

    setModeratingId(photoId)
    try {
      const moderateImage = httpsCallable(functions, 'moderateImage')
      const result: any = await moderateImage({ photoId, talentId })

      // Update local photo data
      // This would trigger a re-render with updated moderation status
      window.location.reload() // Simple refresh for now

      alert(`Photo ${result.data?.status === 'approved' ? 'approved' : 'rejected'}: ${result.data?.notes ?? ''}`)
    } catch (error) {
      console.error('Moderation failed:', error)
      alert('Failed to moderate photo. Please try again.')
    } finally {
      setModeratingId(null)
    }
  }

  const handleReorder = (reorderedPhotos: Photo[]) => {
    const photoIds = reorderedPhotos.map(photo => photo.id).filter(Boolean) as string[]
    onReorder?.(photoIds)
  }

  if (photos.length === 0) {
    return (
      <div className="text-center py-12 bg-neutral-50 rounded-lg border-2 border-dashed border-neutral-300">
        <svg
          className="w-12 h-12 mx-auto mb-4 text-neutral-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <h3 className="text-lg font-medium text-neutral-900 mb-1">No photos yet</h3>
        <p className="text-neutral-600">Upload some photos to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-neutral-900">
          Photos ({photos.length})
        </h3>
        {isEditable && (
          <p className="text-sm text-neutral-600">
            Drag to reorder • Click star to set as primary
          </p>
        )}
      </div>

      <Reorder.Group
        axis="y"
        values={photos}
        onReorder={handleReorder}
        className="space-y-3"
      >
        {photos.map((photo) => (
          <Reorder.Item
            key={photo.id}
            value={photo}
            className="bg-white border border-neutral-200 rounded-lg overflow-hidden"
            dragListener={isEditable}
          >
            <div className="flex items-center p-4">
              {/* Drag Handle */}
              {isEditable && (
                <div className="mr-4 cursor-grab active:cursor-grabbing">
                  <svg
                    className="w-5 h-5 text-neutral-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 8h16M4 16h16"
                    />
                  </svg>
                </div>
              )}

              {/* Photo Thumbnail */}
              <div className="relative w-16 h-16 mr-4 bg-neutral-100 rounded-lg overflow-hidden flex-shrink-0">
                <Image
                  src={PhotoService.getResizedImageURL(photo.path, '320')}
                  alt={`Photo ${photo.id}`}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
                {photo.isPrimary && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Photo Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-neutral-900 capitalize">
                    {photo.kind}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    photo.moderation?.status === 'approved'
                      ? 'text-green-700 bg-green-100'
                      : photo.moderation?.status === 'rejected'
                      ? 'text-red-700 bg-red-100'
                      : 'text-neutral-500 bg-neutral-100'
                  }`}>
                    {photo.moderation?.status || 'pending'}
                  </span>
                </div>
                <p className="text-xs text-neutral-600">
                  Uploaded {photo.uploadedAt?.toLocaleDateString()}
                </p>
                {photo.aiTags && photo.aiTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {photo.aiTags.slice(0, 3).map((tag, index) => (
                      <span
                        key={index}
                        className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              {isEditable && (
                <div className="flex items-center space-x-2 ml-4">
                  {/* Set Primary Button */}
                  {!photo.isPrimary && (
                    <button
                      onClick={() => photo.id && handleSetPrimary(photo.id)}
                      className="p-2 text-neutral-400 hover:text-yellow-500 transition-colors"
                      title="Set as primary photo"
                      aria-label="Set as primary photo"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                        />
                      </svg>
                    </button>
                  )}

                  {/* Moderate Button (Admin/Agent only) */}
                  {canModerate && photo.moderation?.status === 'pending' && (
                    <button
                      onClick={() => photo.id && handleModerate(photo.id)}
                      disabled={moderatingId === photo.id}
                      className="p-2 text-neutral-400 hover:text-blue-500 transition-colors disabled:opacity-50"
                      title="Moderate photo"
                      aria-label="Moderate photo"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </button>
                  )}

                  {/* Delete Button */}
                  <button
                    onClick={() => photo.id && handleDelete(photo.id)}
                    disabled={deletingId === photo.id}
                    className="p-2 text-neutral-400 hover:text-red-500 transition-colors disabled:opacity-50"
                    title="Delete photo"
                    aria-label="Delete photo"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </div>
  )
}
