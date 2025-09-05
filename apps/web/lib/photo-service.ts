import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  UploadTask,
  UploadTaskSnapshot,
} from 'firebase/storage'
import { addDoc, updateDoc, doc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore'
import { storage, db } from './firebase'
import { Photo } from '../../../packages/lib/src/talent'

export interface UploadProgress {
  bytesTransferred: number
  totalBytes: number
  progress: number
}

export interface UploadResult {
  photo: Photo
  downloadURL: string
}

export class PhotoService {
  // Generate unique filename for uploaded photo
  private static generateFileName(originalName: string, talentId: string): string {
    const timestamp = Date.now()
    const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg'
    const sanitizedName = originalName.replace(/[^a-zA-Z0-9]/g, '_')
    return `${talentId}/${timestamp}_${sanitizedName}.${extension}`
  }

  // Validate file type and size
  private static validateFile(file: File): { isValid: boolean; error?: string } {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    const maxSize = 10 * 1024 * 1024 // 10MB

    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: 'Please upload a valid image file (JPEG, PNG, WebP, or GIF)',
      }
    }

    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'File size must be less than 10MB',
      }
    }

    return { isValid: true }
  }

  // Upload photo to Firebase Storage
  static async uploadPhoto(
    file: File,
    talentId: string,
    userId: string,
    options: {
      kind?: Photo['kind']
      isPrimary?: boolean
      onProgress?: (progress: UploadProgress) => void
    } = {}
  ): Promise<UploadResult> {
    const { kind = 'headshot', isPrimary = false, onProgress } = options

    // Validate file
    const validation = this.validateFile(file)
    if (!validation.isValid) {
      throw new Error(validation.error)
    }

    try {
      // Generate unique filename
      const fileName = this.generateFileName(file.name, talentId)
      const storageRef = ref(storage, `photos/${fileName}`)

      // Upload file with progress tracking
      const uploadTask = uploadBytes(storageRef, file)

      // Track upload progress
      if (onProgress) {
        const unsubscribe = uploadTask.on('state_changed',
          (snapshot: UploadTaskSnapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            onProgress({
              bytesTransferred: snapshot.bytesTransferred,
              totalBytes: snapshot.totalBytes,
              progress,
            })
          }
        )
      }

      // Wait for upload to complete
      const snapshot = await uploadTask
      const downloadURL = await getDownloadURL(snapshot.ref)

      // Create photo document in Firestore
      const photoData: Omit<Photo, 'id'> = {
        talentId,
        path: snapshot.ref.fullPath,
        kind,
        isPrimary,
        aiTags: [],
        moderation: {
          status: 'pending',
        },
        uploadedAt: new Date(),
      }

      const docRef = await addDoc(
        collection(db, 'talent_profiles', talentId, 'photos'),
        photoData
      )

      const photo: Photo = {
        ...photoData,
        id: docRef.id,
      }

      return {
        photo,
        downloadURL,
      }
    } catch (error) {
      console.error('Error uploading photo:', error)
      throw new Error('Failed to upload photo')
    }
  }

  // Set primary photo
  static async setPrimaryPhoto(talentId: string, photoId: string, userId: string): Promise<void> {
    try {
      // Verify ownership
      const talentDoc = await getDoc(doc(db, 'talent_profiles', talentId))
      if (!talentDoc.exists() || talentDoc.data()?.ownerUserId !== userId) {
        throw new Error('Unauthorized to modify this talent profile')
      }

      // Get all photos for this talent
      const photosRef = collection(db, 'talent_profiles', talentId, 'photos')
      const photosSnapshot = await getDocs(photosRef)

      // Update all photos to set isPrimary = false, then set the selected one to true
      const batch = db.batch()

      photosSnapshot.docs.forEach((photoDoc) => {
        const photoRef = doc(db, 'talent_profiles', talentId, 'photos', photoDoc.id)
        batch.update(photoRef, { isPrimary: photoDoc.id === photoId })
      })

      await batch.commit()
    } catch (error) {
      console.error('Error setting primary photo:', error)
      throw new Error('Failed to set primary photo')
    }
  }

  // Reorder photos
  static async reorderPhotos(
    talentId: string,
    photoIds: string[],
    userId: string
  ): Promise<void> {
    try {
      // Verify ownership
      const talentDoc = await getDoc(doc(db, 'talent_profiles', talentId))
      if (!talentDoc.exists() || talentDoc.data()?.ownerUserId !== userId) {
        throw new Error('Unauthorized to modify this talent profile')
      }

      // For now, we'll just update the order in the UI
      // In a real implementation, you might want to store order in Firestore
      // or use the uploadedAt timestamp for ordering

      console.log('Reordering photos:', photoIds)
    } catch (error) {
      console.error('Error reordering photos:', error)
      throw new Error('Failed to reorder photos')
    }
  }

  // Delete photo
  static async deletePhoto(talentId: string, photoId: string, userId: string): Promise<void> {
    try {
      // Verify ownership
      const talentDoc = await getDoc(doc(db, 'talent_profiles', talentId))
      if (!talentDoc.exists() || talentDoc.data()?.ownerUserId !== userId) {
        throw new Error('Unauthorized to modify this talent profile')
      }

      // Get photo document
      const photoRef = doc(db, 'talent_profiles', talentId, 'photos', photoId)
      const photoDoc = await getDoc(photoRef)

      if (!photoDoc.exists()) {
        throw new Error('Photo not found')
      }

      const photoData = photoDoc.data()

      // Delete from Storage
      if (photoData?.path) {
        const storageRef = ref(storage, photoData.path)
        await deleteObject(storageRef)
      }

      // Delete from Firestore
      await deleteDoc(photoRef)
    } catch (error) {
      console.error('Error deleting photo:', error)
      throw new Error('Failed to delete photo')
    }
  }

  // Get resized image URL (for use with Resize Images extension)
  static getResizedImageURL(originalPath: string, size: '320' | '640' | '1280'): string {
    // The Resize Images extension creates resized versions in subdirectories
    const baseURL = `https://firebasestorage.googleapis.com/v0/b/${storage.app.options.projectId}.appspot.com/o`
    const encodedPath = encodeURIComponent(originalPath)

    // Assuming the extension creates _thumbs/320x320_, _thumbs/640x640_, etc.
    const resizedPath = originalPath.replace('/photos/', `/photos/_thumbs/${size}x${size}_`)
    const encodedResizedPath = encodeURIComponent(resizedPath)

    return `${baseURL}/${encodedResizedPath}?alt=media`
  }
}
