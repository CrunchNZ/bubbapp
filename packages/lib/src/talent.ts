import { z } from 'zod'

// Talent profile status
export type TalentStatus = 'draft' | 'pending_review' | 'approved' | 'archived'

// Gender options
export type Gender = 'male' | 'female' | 'non_binary' | 'prefer_not_to_say'

// Eye and hair colors
export type EyeColor = 'blue' | 'green' | 'brown' | 'hazel' | 'grey' | 'amber'
export type HairColor = 'blonde' | 'brunette' | 'black' | 'red' | 'grey' | 'white'

// Demographics
export type Demographic = 'European' | 'Maori' | 'Pacific Islander' | 'Asian' | 'African' | 'Middle Eastern' | 'Latin American' | 'Other'

// Accents
export type Accent = 'American' | 'British' | 'Australian' | 'New Zealand' | 'Canadian' | 'Irish' | 'Scottish' | 'Welsh' | 'South African' | 'Indian' | 'Other'

// Languages
export type Language = 'English' | 'Maori' | 'Samoan' | 'Tongan' | 'Fijian' | 'Hindi' | 'Mandarin' | 'Spanish' | 'French' | 'German' | 'Other'

// Skills
export type Skill = 'acting' | 'singing' | 'dancing' | 'sports' | 'music' | 'comedy' | 'voice_over' | 'presenting' | 'modeling' | 'other'

// Union status
export type UnionStatus = 'MEAA' | 'non_union' | 'other'

// Measurements schema
export const measurementsSchema = z.object({
  shoes: z.number().min(20).max(50).optional(),
  clothing: z.string().optional(),
  waist: z.number().min(40).max(150).optional(),
  chest: z.number().min(60).max(150).optional(),
  height: z.number().min(100).max(220).optional(), // in cm
  weight: z.number().min(30).max(150).optional(), // in kg
})

export type Measurements = z.infer<typeof measurementsSchema>

// Experience entry
export const experienceSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  year: z.number().min(1900).max(new Date().getFullYear() + 1),
  notes: z.string().optional(),
})

export type Experience = z.infer<typeof experienceSchema>

// Location
export const locationSchema = z.object({
  city: z.string().min(1, 'City is required'),
  country: z.string().min(1, 'Country is required'),
  lat: z.number().optional(),
  lng: z.number().optional(),
})

export type Location = z.infer<typeof locationSchema>

// Talent profile schema
export const talentProfileSchema = z.object({
  // Firestore doc id (app-level convenience)
  id: z.string().optional(),
  // Basic info
  ownerUserId: z.string().min(1, 'Owner user ID is required'),
  slug: z.string().min(1, 'Slug is required'),
  legalName: z.string().min(1, 'Legal name is required'),
  stageName: z.string().min(1, 'Stage name is required'),

  // Personal details
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  isMinor: z.boolean(),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']),
  demographics: z.array(z.string()).min(1, 'At least one demographic is required'),
  eyeColor: z.enum(['blue', 'green', 'brown', 'hazel', 'grey', 'amber']),
  hairColor: z.enum(['blonde', 'brunette', 'black', 'red', 'grey', 'white']),

  // Physical attributes
  measurements: measurementsSchema.optional(),

  // Professional details
  accents: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  experience: z.array(experienceSchema).optional(),
  unionStatus: z.enum(['MEAA', 'non_union', 'other']).optional(),

  // Location
  location: locationSchema,

  // Status and metadata
  status: z.enum(['draft', 'pending_review', 'approved', 'archived']),
  primaryPhotoId: z.string().optional(),
  primaryPhotoPath: z.string().optional(),
  // Derived
  ageYears: z.number().optional(),

  // Guardian info (for minors)
  guardianUserId: z.string().optional(),
  guardianContact: z.string().optional(),

  // Additional notes
  notes: z.string().optional(),
  consentDocs: z.array(z.string()).optional(), // Array of document IDs

  // Timestamps
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
})

export type TalentProfile = z.infer<typeof talentProfileSchema>

// Approval request schema
export const approvalRequestSchema = z.object({
  talentId: z.string().min(1, 'Talent ID is required'),
  submittedBy: z.string().min(1, 'Submitted by is required'),
  diff: z.record(z.any()), // JSON diff of changes
  status: z.enum(['pending', 'approved', 'rejected']),
  reviewedBy: z.string().optional(),
  reviewNotes: z.string().optional(),
  submittedAt: z.date(),
  reviewedAt: z.date().optional(),
})

export type ApprovalRequest = z.infer<typeof approvalRequestSchema>

// Photo schema
export const photoSchema = z.object({
  // Firestore doc id (app-level convenience)
  id: z.string().optional(),
  talentId: z.string().min(1, 'Talent ID is required'),
  path: z.string().min(1, 'Path is required'),
  kind: z.enum(['headshot', 'portfolio', 'other']),
  isPrimary: z.boolean(),
  order: z.number().optional(),
  aiTags: z.array(z.string()).optional(),
  moderation: z.object({
    status: z.enum(['pending', 'approved', 'rejected']),
    notes: z.string().optional(),
  }).optional(),
  capturedAt: z.date().optional(),
  uploadedAt: z.date(),
})

export type Photo = z.infer<typeof photoSchema>

// Version history schema
export const versionSchema = z.object({
  talentId: z.string().min(1, 'Talent ID is required'),
  version: z.number().min(1),
  data: talentProfileSchema,
  approvedBy: z.string().min(1, 'Approved by is required'),
  approvedAt: z.date(),
  diff: z.record(z.any()).optional(),
})

export type Version = z.infer<typeof versionSchema>

// Create talent form schema (subset for creation)
export const createTalentSchema = talentProfileSchema.omit({
  ownerUserId: true,
  slug: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  // Add any additional validation for creation
  legalName: z.string().min(2, 'Legal name must be at least 2 characters'),
  stageName: z.string().min(2, 'Stage name must be at least 2 characters'),
})

export type CreateTalentInput = z.infer<typeof createTalentSchema>

// Update talent form schema
export const updateTalentSchema = talentProfileSchema.omit({
  ownerUserId: true,
  slug: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).partial()

export type UpdateTalentInput = z.infer<typeof updateTalentSchema>

// Search and filter schemas
export const talentSearchSchema = z.object({
  query: z.string().optional(),
  status: z.enum(['draft', 'pending_review', 'approved', 'archived']).optional(),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).optional(),
  demographics: z.array(z.string()).optional(),
  eyeColor: z.enum(['blue', 'green', 'brown', 'hazel', 'grey', 'amber']).optional(),
  hairColor: z.enum(['blonde', 'brunette', 'black', 'red', 'grey', 'white']).optional(),
  minAge: z.number().min(0).max(100).optional(),
  maxAge: z.number().min(0).max(100).optional(),
  minHeight: z.number().min(100).max(220).optional(),
  maxHeight: z.number().min(100).max(220).optional(),
  locationRadius: z.number().min(0).optional(),
  locationLat: z.number().optional(),
  locationLng: z.number().optional(),
  skills: z.array(z.string()).optional(),
  accents: z.array(z.string()).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
})

export type TalentSearchInput = z.infer<typeof talentSearchSchema>
