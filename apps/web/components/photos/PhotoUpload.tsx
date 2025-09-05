'use client'

import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PhotoService, UploadProgress, UploadResult } from '../../lib/photo-service'
import { Photo } from '../../../../packages/lib/src/talent'

interface PhotoUploadProps {
  talentId: string
  userId: string
  onUploadComplete: (result: UploadResult) => void
  onUploadError: (error: string) => void
  maxFiles?: number
  disabled?: boolean
}

export function PhotoUpload({
  talentId,
  userId,
  onUploadComplete,
  onUploadError,
  maxFiles = 10,
  disabled = false,
}: PhotoUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploads, setUploads] = useState<Map<string, UploadProgress>>(new Map())
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setIsDragging(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    await handleFiles(files)
  }, [disabled])

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    await handleFiles(files)

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return

    // Filter for image files only
    const imageFiles = files.filter(file => file.type.startsWith('image/'))

    if (imageFiles.length === 0) {
      onUploadError('Please select image files only')
      return
    }

    if (imageFiles.length > maxFiles) {
      onUploadError(`Please select no more than ${maxFiles} files`)
      return
    }

    setIsUploading(true)

    try {
      // Upload files sequentially to avoid overwhelming the service
      for (const file of imageFiles) {
        const fileId = `${Date.now()}-${Math.random()}`

        try {
          const result = await PhotoService.uploadPhoto(file, talentId, userId, {
            onProgress: (progress) => {
              setUploads(prev => new Map(prev.set(fileId, progress)))
            },
          })

          onUploadComplete(result)
        } catch (error) {
          console.error('Upload failed:', error)
          onUploadError(`Failed to upload ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`)
        } finally {
          setUploads(prev => {
            const newUploads = new Map(prev)
            newUploads.delete(fileId)
            return newUploads
          })
        }
      }
    } finally {
      setIsUploading(false)
    }
  }

  const openFileDialog = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={openFileDialog}
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragging && !disabled
            ? 'border-blue-400 bg-blue-50'
            : 'border-neutral-300 hover:border-neutral-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-neutral-50'}
        `}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault()
            openFileDialog()
          }
        }}
        aria-label="Upload photos"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled}
          aria-label="Select photos to upload"
        />

        <div className="space-y-4">
          <div className="w-12 h-12 mx-auto bg-neutral-100 rounded-full flex items-center justify-center">
            <svg
              className="w-6 h-6 text-neutral-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>

          <div>
            <p className="text-lg font-medium text-neutral-900">
              {isUploading ? 'Uploading...' : 'Drop photos here or click to browse'}
            </p>
            <p className="text-sm text-neutral-600 mt-1">
              Supports JPEG, PNG, WebP, GIF up to 10MB each
            </p>
          </div>
        </div>

        {/* Drag overlay */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-blue-500 bg-opacity-10 rounded-lg flex items-center justify-center"
            >
              <div className="bg-white rounded-lg px-4 py-2 shadow-lg">
                <p className="text-sm font-medium text-blue-600">Drop to upload</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Upload Progress */}
      <AnimatePresence>
        {uploads.size > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {Array.from(uploads.entries()).map(([fileId, progress]) => (
              <div key={fileId} className="bg-neutral-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-neutral-700">
                    Uploading...
                  </span>
                  <span className="text-sm text-neutral-500">
                    {Math.round(progress.progress)}%
                  </span>
                </div>
                <div className="w-full bg-neutral-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
