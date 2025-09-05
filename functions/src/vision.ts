import { onCall } from 'firebase-functions/v2/https'
import { getStorage } from 'firebase-admin/storage'
import { getFirestore } from 'firebase-admin/firestore'
import { z } from 'zod'
import vision from '@google-cloud/vision'

const db = getFirestore()
const storage = getStorage()

// Initialize Vision API client
const client = new vision.ImageAnnotatorClient()

export const moderateImage = onCall(
  {
    region: 'us-central1',
    memory: '1GiB',
    timeoutSeconds: 120,
  },
  async (request) => {
    // Verify admin role for moderation
    if (!request.auth?.token.admin && !request.auth?.token.agent) {
      throw new Error('Unauthorized: Admin or Agent role required')
    }

    try {
      const { photoId, talentId } = z.object({
        photoId: z.string(),
        talentId: z.string(),
      }).parse(request.data)

      // Get photo document
      const photoRef = db
        .collection('talent_profiles')
        .doc(talentId)
        .collection('photos')
        .doc(photoId)

      const photoDoc = await photoRef.get()
      if (!photoDoc.exists) {
        throw new Error('Photo not found')
      }

      const photoData = photoDoc.data()
      if (!photoData?.path) {
        throw new Error('Photo path not found')
      }

      // Get download URL for Vision API
      const bucket = storage.bucket()
      const file = bucket.file(photoData.path)

      // Check if file exists
      const [exists] = await file.exists()
      if (!exists) {
        throw new Error('Photo file not found in storage')
      }

      // Get signed URL for Vision API
      const [signedUrl] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      })

      // Analyze image with Vision API
      const [result] = await client.safeSearchDetection(signedUrl)
      const detections = result.safeSearchAnnotation

      if (!detections) {
        throw new Error('Failed to analyze image')
      }

      // Determine moderation status
      const isSafe = (
        detections.adult !== 'LIKELY' &&
        detections.adult !== 'VERY_LIKELY' &&
        detections.violence !== 'LIKELY' &&
        detections.violence !== 'VERY_LIKELY' &&
        detections.racy !== 'LIKELY' &&
        detections.racy !== 'VERY_LIKELY'
      )

      const moderationStatus = isSafe ? 'approved' : 'rejected'
      const moderationNotes = isSafe
        ? 'Image passed content moderation'
        : 'Image flagged for potentially inappropriate content'

      // Update photo document with moderation results
      await photoRef.update({
        moderation: {
          status: moderationStatus,
          notes: moderationNotes,
          moderatedAt: new Date(),
          moderatedBy: request.auth.uid,
          visionResults: {
            adult: detections.adult,
            violence: detections.violence,
            racy: detections.racy,
            spoof: detections.spoof,
            medical: detections.medical,
          },
        },
      })

      // Log moderation action
      await db.collection('audit_logs').add({
        action: 'photo_moderated',
        actor: request.auth.uid,
        target: photoId,
        targetType: 'photo',
        details: {
          talentId,
          status: moderationStatus,
          visionResults: detections,
        },
        timestamp: new Date(),
      })

      return {
        success: true,
        status: moderationStatus,
        notes: moderationNotes,
        visionResults: detections,
      }
    } catch (error) {
      console.error('Error moderating image:', error)

      // Log failed moderation
      await db.collection('audit_logs').add({
        action: 'photo_moderation_failed',
        actor: request.auth?.uid || 'system',
        target: request.data.photoId,
        targetType: 'photo',
        details: { error: error instanceof Error ? error.message : 'Unknown error' },
        timestamp: new Date(),
      })

      throw new Error('Failed to moderate image')
    }
  }
)

// Batch moderate photos
export const batchModerateImages = onCall(
  {
    region: 'us-central1',
    memory: '2GiB',
    timeoutSeconds: 300,
  },
  async (request) => {
    // Verify admin role
    if (!request.auth?.token.admin) {
      throw new Error('Unauthorized: Admin role required')
    }

    try {
      const { photoIds } = z.object({
        photoIds: z.array(z.string()).min(1).max(50),
      }).parse(request.data)

      const results = []

      for (const photoId of photoIds) {
        try {
          // Parse photoId format: talentId_photoId
          const [talentId, actualPhotoId] = photoId.split('_')

          if (!talentId || !actualPhotoId) {
            results.push({
              photoId,
              success: false,
              error: 'Invalid photo ID format',
            })
            continue
          }

          // Call moderateImage function
          const result = await moderateImage({
            ...request,
            data: { photoId: actualPhotoId, talentId },
          })

          results.push({
            photoId,
            success: true,
            status: result.status,
            notes: result.notes,
          })
        } catch (error) {
          results.push({
            photoId,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }

        // Add small delay between requests to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 100))
      }

      const successCount = results.filter(r => r.success).length
      const failureCount = results.length - successCount

      return {
        success: true,
        results,
        summary: {
          total: results.length,
          successful: successCount,
          failed: failureCount,
        },
      }
    } catch (error) {
      console.error('Error batch moderating images:', error)
      throw new Error('Failed to batch moderate images')
    }
  }
)
