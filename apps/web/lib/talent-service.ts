import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
  Timestamp,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import {
  TalentProfile,
  CreateTalentInput,
  UpdateTalentInput,
  ApprovalRequest,
  Version,
  Photo,
  TalentSearchInput,
  talentProfileSchema,
} from '../../../packages/lib/src/talent'

// Collection references
const TALENT_COLLECTION = 'talent_profiles'
const APPROVALS_SUBCOLLECTION = 'approvals'
const VERSIONS_SUBCOLLECTION = 'versions'
const PHOTOS_SUBCOLLECTION = 'photos'

// Utility functions
const createSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const calculateAge = (dob: string): number => {
  const birthDate = new Date(dob)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }

  return age
}

// Talent CRUD Operations
export class TalentService {
  // Create a new talent profile
  static async createTalent(
    userId: string,
    input: CreateTalentInput
  ): Promise<string> {
    try {
      const slug = createSlug(input.stageName)
      const now = Timestamp.now()

      const talentData = {
        ...input,
        ownerUserId: userId,
        slug,
        status: 'draft' as const,
        createdAt: now,
        updatedAt: now,
        ageYears: calculateAge(input.dob),
      }

      // Validate the data
      talentProfileSchema.parse(talentData)

      const docRef = await addDoc(collection(db, TALENT_COLLECTION), talentData)
      return docRef.id
    } catch (error) {
      console.error('Error creating talent:', error)
      throw new Error('Failed to create talent profile')
    }
  }

  // Get a talent profile by ID
  static async getTalent(id: string): Promise<TalentProfile | null> {
    try {
      const docRef = doc(db, TALENT_COLLECTION, id)
      const docSnap = await getDoc(docRef)

      if (!docSnap.exists()) {
        return null
      }

      const data = docSnap.data()
      return talentProfileSchema.parse({
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
      })
    } catch (error) {
      console.error('Error getting talent:', error)
      throw new Error('Failed to get talent profile')
    }
  }

  // Get talent profiles by owner
  static async getTalentsByOwner(
    ownerUserId: string,
    status?: string
  ): Promise<TalentProfile[]> {
    try {
      let q = query(
        collection(db, TALENT_COLLECTION),
        where('ownerUserId', '==', ownerUserId),
        orderBy('updatedAt', 'desc')
      )

      if (status) {
        q = query(q, where('status', '==', status))
      }

      const querySnapshot = await getDocs(q)
      const talents: TalentProfile[] = []

      querySnapshot.forEach((doc) => {
        const data = doc.data()
        talents.push(talentProfileSchema.parse({
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
        }))
      })

      return talents
    } catch (error) {
      console.error('Error getting talents by owner:', error)
      throw new Error('Failed to get talent profiles')
    }
  }

  // Get talents where current user is a guardian
  static async getTalentsByGuardian(guardianUserId: string): Promise<TalentProfile[]> {
    try {
      const q = query(
        collection(db, TALENT_COLLECTION),
        where('guardianUserId', '==', guardianUserId),
        orderBy('updatedAt', 'desc')
      )
      const querySnapshot = await getDocs(q)
      const talents: TalentProfile[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        talents.push(talentProfileSchema.parse({
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
        }))
      })
      return talents
    } catch (error) {
      console.error('Error getting talents by guardian:', error)
      throw new Error('Failed to get linked talents')
    }
  }

  // Update a talent profile
  static async updateTalent(
    id: string,
    userId: string,
    updates: UpdateTalentInput
  ): Promise<void> {
    try {
      const docRef = doc(db, TALENT_COLLECTION, id)
      const now = Timestamp.now()

      // Get current data for diff calculation
      const currentDoc = await getDoc(docRef)
      if (!currentDoc.exists()) {
        throw new Error('Talent profile not found')
      }

      const currentData = currentDoc.data()
      if (currentData.ownerUserId !== userId) {
        throw new Error('Unauthorized to update this profile')
      }

      const updateData: any = {
        ...updates,
        updatedAt: now,
      }

      // If DOB changed, recalculate age
      if (updates.dob) {
        updateData.ageYears = calculateAge(updates.dob)
      }

      await updateDoc(docRef, updateData)

      // If profile is approved and this is an update, create approval request
      if (currentData.status === 'approved') {
        await this.createApprovalRequest(id, userId, updateData)
      }
    } catch (error) {
      console.error('Error updating talent:', error)
      throw new Error('Failed to update talent profile')
    }
  }

  // Delete a talent profile
  static async deleteTalent(id: string, userId: string): Promise<void> {
    try {
      const docRef = doc(db, TALENT_COLLECTION, id)
      const docSnap = await getDoc(docRef)

      if (!docSnap.exists()) {
        throw new Error('Talent profile not found')
      }

      const data = docSnap.data()
      if (data.ownerUserId !== userId) {
        throw new Error('Unauthorized to delete this profile')
      }

      await deleteDoc(docRef)
    } catch (error) {
      console.error('Error deleting talent:', error)
      throw new Error('Failed to delete talent profile')
    }
  }

  // Search and filter talents
  static async searchTalents(
    searchInput: TalentSearchInput & { cursor?: any }
  ): Promise<{ talents: TalentProfile[]; total: number; hasMore: boolean; nextCursor?: any }> {
    try {
      let q = query(collection(db, TALENT_COLLECTION))

      // Apply filters
      if (searchInput.status) {
        q = query(q, where('status', '==', searchInput.status))
      }

      if (searchInput.gender) {
        q = query(q, where('gender', '==', searchInput.gender))
      }
      if ((searchInput as any).hairColor) {
        q = query(q, where('hairColor', '==', (searchInput as any).hairColor))
      }
      if ((searchInput as any).eyeColor) {
        q = query(q, where('eyeColor', '==', (searchInput as any).eyeColor))
      }
      if ((searchInput as any).minAge) {
        q = query(q, where('ageYears', '>=', (searchInput as any).minAge))
      }
      if ((searchInput as any).maxAge) {
        q = query(q, where('ageYears', '<=', (searchInput as any).maxAge))
      }
      if ((searchInput as any).minHeight) {
        q = query(q, where('measurements.height', '>=', (searchInput as any).minHeight))
      }
      if ((searchInput as any).maxHeight) {
        q = query(q, where('measurements.height', '<=', (searchInput as any).maxHeight))
      }
      if ((searchInput as any).accents && Array.isArray((searchInput as any).accents) && (searchInput as any).accents.length > 0) {
        q = query(q, where('accents', 'array-contains-any', (searchInput as any).accents.slice(0, 10)))
      }
      if ((searchInput as any).skills && Array.isArray((searchInput as any).skills) && (searchInput as any).skills.length > 0) {
        q = query(q, where('skills', 'array-contains-any', (searchInput as any).skills.slice(0, 10)))
      }

      // Apply ordering and limits
      q = query(q, orderBy('updatedAt', 'desc'), limit(searchInput.limit + 1))

      if ((searchInput as any).cursor) {
        q = query(q, startAfter((searchInput as any).cursor))
      }

      const querySnapshot = await getDocs(q)
      const talents: TalentProfile[] = []
      let hasMore = false

      let lastDoc: any = null
      let index = 0
      for (const docSnap of querySnapshot.docs) {
        if (index < searchInput.limit) {
          const data = docSnap.data()
          talents.push(talentProfileSchema.parse({
            ...data,
            id: docSnap.id,
            createdAt: data.createdAt?.toDate(),
            updatedAt: data.updatedAt?.toDate(),
          }))
        } else {
          hasMore = true
        }
        lastDoc = docSnap
        index++
      }

      return {
        talents,
        total: talents.length, // In a real implementation, you'd use aggregation
        hasMore,
        nextCursor: hasMore ? lastDoc : undefined,
      }
    } catch (error) {
      console.error('Error searching talents:', error)
      throw new Error('Failed to search talent profiles')
    }
  }

  // Approval system
  static async createApprovalRequest(
    talentId: string,
    userId: string,
    changes: Record<string, any>
  ): Promise<string> {
    try {
      const approvalData = {
        talentId,
        submittedBy: userId,
        diff: changes,
        status: 'pending' as const,
        submittedAt: Timestamp.now(),
      }

      const docRef = await addDoc(
        collection(db, TALENT_COLLECTION, talentId, APPROVALS_SUBCOLLECTION),
        approvalData
      )

      return docRef.id
    } catch (error) {
      console.error('Error creating approval request:', error)
      throw new Error('Failed to create approval request')
    }
  }

  static async approveTalent(
    talentId: string,
    approvalId: string,
    adminUserId: string,
    notes?: string
  ): Promise<void> {
    try {
      const batch = writeBatch(db)

      // Update approval request
      const approvalRef = doc(
        db,
        TALENT_COLLECTION,
        talentId,
        APPROVALS_SUBCOLLECTION,
        approvalId
      )
      batch.update(approvalRef, {
        status: 'approved',
        reviewedBy: adminUserId,
        reviewNotes: notes,
        reviewedAt: Timestamp.now(),
      })

      // Update talent status
      const talentRef = doc(db, TALENT_COLLECTION, talentId)
      batch.update(talentRef, {
        status: 'approved',
        updatedAt: Timestamp.now(),
      })

      // Create version snapshot
      const talentDoc = await getDoc(talentRef)
      if (talentDoc.exists()) {
        const currentVersion = talentDoc.data().version || 0
        const versionRef = doc(
          db,
          TALENT_COLLECTION,
          talentId,
          VERSIONS_SUBCOLLECTION,
          `v${currentVersion + 1}`
        )
        batch.set(versionRef, {
          talentId,
          version: currentVersion + 1,
          data: talentDoc.data(),
          approvedBy: adminUserId,
          approvedAt: Timestamp.now(),
        })

        // Update version number
        batch.update(talentRef, { version: currentVersion + 1 })
      }

      await batch.commit()
    } catch (error) {
      console.error('Error approving talent:', error)
      throw new Error('Failed to approve talent profile')
    }
  }

  // Photo management
  static async addPhoto(
    talentId: string,
    userId: string,
    photoData: Omit<Photo, 'talentId' | 'uploadedAt'>
  ): Promise<string> {
    try {
      // Verify ownership
      const talentDoc = await getDoc(doc(db, TALENT_COLLECTION, talentId))
      if (!talentDoc.exists() || talentDoc.data()?.ownerUserId !== userId) {
        throw new Error('Unauthorized to add photos to this profile')
      }

      const photoDoc = {
        ...photoData,
        talentId,
        uploadedAt: Timestamp.now(),
      }

      const docRef = await addDoc(
        collection(db, TALENT_COLLECTION, talentId, PHOTOS_SUBCOLLECTION),
        photoDoc
      )

      return docRef.id
    } catch (error) {
      console.error('Error adding photo:', error)
      throw new Error('Failed to add photo')
    }
  }

  static async getPhotos(talentId: string): Promise<Photo[]> {
    try {
      const q = query(
        collection(db, TALENT_COLLECTION, talentId, PHOTOS_SUBCOLLECTION),
        orderBy('uploadedAt', 'desc')
      )

      const querySnapshot = await getDocs(q)
      const photos: Photo[] = []

      querySnapshot.forEach((doc) => {
        const data = doc.data()
        photos.push({
          ...data,
          id: doc.id,
          uploadedAt: data.uploadedAt?.toDate(),
          capturedAt: data.capturedAt?.toDate(),
        } as Photo)
      })

      return photos
    } catch (error) {
      console.error('Error getting photos:', error)
      throw new Error('Failed to get photos')
    }
  }
}
