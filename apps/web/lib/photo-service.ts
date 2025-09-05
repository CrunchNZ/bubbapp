import { ref, uploadBytesResumable, getDownloadURL, deleteObject, UploadTaskSnapshot } from 'firebase/storage'
import { addDoc, updateDoc, doc, deleteDoc, collection, query, where, getDocs, getDoc, writeBatch } from 'firebase/firestore'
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

  // List photos for a talent, sorted by order then uploadedAt desc
  static async getPhotos(talentId: string): Promise<Photo[]> {
    try {
      const q = query(collection(db, 'talent_profiles', talentId, 'photos'))
      const snap = await getDocs(q)
      const photos: Photo[] = []
      snap.forEach(docSnap => {
        const data: any = docSnap.data()
        photos.push({
          ...data,
          id: docSnap.id,
          uploadedAt: data.uploadedAt?.toDate?.(),
          capturedAt: data.capturedAt?.toDate?.(),
        } as Photo)
      })
      return photos.sort((a,b)=>{
        const ao = a.order ?? Number.MAX_SAFE_INTEGER
        const bo = b.order ?? Number.MAX_SAFE_INTEGER
        if (ao !== bo) return ao - bo
        const au = a.uploadedAt?.getTime() ?? 0
        const bu = b.uploadedAt?.getTime() ?? 0
        return bu - au
      })
    } catch (error) {
      console.error('Error getting photos:', error)
      throw new Error('Failed to get photos')
    }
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

      // Upload file with progress tracking (resumable)
      const uploadTask = uploadBytesResumable(storageRef, file)

      if (onProgress) {
        uploadTask.on('state_changed', (snapshot: UploadTaskSnapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          onProgress({
            bytesTransferred: snapshot.bytesTransferred,
            totalBytes: snapshot.totalBytes,
            progress,
          })
        })
      }

      // Wait for upload to complete
      const snapshot: UploadTaskSnapshot = await new Promise((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          undefined,
          (err) => reject(err),
          () => resolve(uploadTask.snapshot as UploadTaskSnapshot)
        )
      })
      const downloadURL = await getDownloadURL(snapshot.ref)

      // Create photo document in Firestore
      const photoData: Omit<Photo, 'id'> = {
        talentId,
        path: snapshot.ref.fullPath,
        kind,
        isPrimary,
        order: Date.now(),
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

      // If this upload is flagged as primary, update denormalized fields and unset others
      if (isPrimary) {
        try {
          const photosRef = collection(db, 'talent_profiles', talentId, 'photos')
          const snap = await getDocs(photosRef)
          const batch = writeBatch(db)
          snap.docs.forEach(d => {
            const pRef = doc(db, 'talent_profiles', talentId, 'photos', d.id)
            batch.update(pRef, { isPrimary: d.id === docRef.id })
          })
          batch.update(doc(db, 'talent_profiles', talentId), { primaryPhotoId: docRef.id, primaryPhotoPath: photoData.path, updatedAt: new Date() })
          await batch.commit()
        } catch (e) {
          console.warn('Failed to update primary photo after upload:', e)
        }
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
      const batch = writeBatch(db)

      photosSnapshot.docs.forEach((photoDoc) => {
        const photoRef = doc(db, 'talent_profiles', talentId, 'photos', photoDoc.id)
        batch.update(photoRef, { isPrimary: photoDoc.id === photoId })
      })

      // Update denormalized primaryPhotoPath on talent
      const selected = photosSnapshot.docs.find(d => d.id === photoId)
      const selectedPath = selected?.data()?.path || null
      const talentRef = doc(db, 'talent_profiles', talentId)
      if (selectedPath) {
        batch.update(talentRef, { primaryPhotoId: photoId, primaryPhotoPath: selectedPath, updatedAt: new Date() })
      } else {
        batch.update(talentRef, { primaryPhotoId: photoId, updatedAt: new Date() })
      }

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

      // Persist order indexes to Firestore
      const batch = writeBatch(db)
      photoIds.forEach((pid, index) => {
        const photoRef = doc(db, 'talent_profiles', talentId, 'photos', pid)
        batch.update(photoRef, { order: index })
      })
      await batch.commit()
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

      // If deleted photo was primary, set a new one or clear denormalized fields
      if (photoData?.isPrimary) {
        const photosRef = collection(db, 'talent_profiles', talentId, 'photos')
        const remainingSnap = await getDocs(photosRef)
        const talentRef = doc(db, 'talent_profiles', talentId)
        if (remainingSnap.docs.length > 0) {
          const next = remainingSnap.docs[0]
          const batch = writeBatch(db)
          batch.update(talentRef, { primaryPhotoId: next.id, primaryPhotoPath: next.data().path, updatedAt: new Date() })
          batch.update(doc(db, 'talent_profiles', talentId, 'photos', next.id), { isPrimary: true })
          await batch.commit()
        } else {
          await updateDoc(talentRef, { primaryPhotoId: null, primaryPhotoPath: null as any, updatedAt: new Date() })
        }
      }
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
