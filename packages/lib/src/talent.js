"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.talentSearchSchema = exports.updateTalentSchema = exports.createTalentSchema = exports.versionSchema = exports.photoSchema = exports.approvalRequestSchema = exports.talentProfileSchema = exports.locationSchema = exports.experienceSchema = exports.measurementsSchema = void 0;
const zod_1 = require("zod");
// Measurements schema
exports.measurementsSchema = zod_1.z.object({
    shoes: zod_1.z.number().min(20).max(50).optional(),
    clothing: zod_1.z.string().optional(),
    waist: zod_1.z.number().min(40).max(150).optional(),
    chest: zod_1.z.number().min(60).max(150).optional(),
    height: zod_1.z.number().min(100).max(220).optional(), // in cm
    weight: zod_1.z.number().min(30).max(150).optional(), // in kg
});
// Experience entry
exports.experienceSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required'),
    year: zod_1.z.number().min(1900).max(new Date().getFullYear() + 1),
    notes: zod_1.z.string().optional(),
});
// Location
exports.locationSchema = zod_1.z.object({
    city: zod_1.z.string().min(1, 'City is required'),
    country: zod_1.z.string().min(1, 'Country is required'),
    lat: zod_1.z.number().optional(),
    lng: zod_1.z.number().optional(),
});
// Talent profile schema
exports.talentProfileSchema = zod_1.z.object({
    // Basic info
    ownerUserId: zod_1.z.string().min(1, 'Owner user ID is required'),
    slug: zod_1.z.string().min(1, 'Slug is required'),
    legalName: zod_1.z.string().min(1, 'Legal name is required'),
    stageName: zod_1.z.string().min(1, 'Stage name is required'),
    // Personal details
    dob: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    isMinor: zod_1.z.boolean(),
    gender: zod_1.z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']),
    demographics: zod_1.z.array(zod_1.z.string()).min(1, 'At least one demographic is required'),
    eyeColor: zod_1.z.enum(['blue', 'green', 'brown', 'hazel', 'grey', 'amber']),
    hairColor: zod_1.z.enum(['blonde', 'brunette', 'black', 'red', 'grey', 'white']),
    // Physical attributes
    measurements: exports.measurementsSchema.optional(),
    // Professional details
    accents: zod_1.z.array(zod_1.z.string()).optional(),
    languages: zod_1.z.array(zod_1.z.string()).optional(),
    skills: zod_1.z.array(zod_1.z.string()).optional(),
    experience: zod_1.z.array(exports.experienceSchema).optional(),
    unionStatus: zod_1.z.enum(['MEAA', 'non_union', 'other']).optional(),
    // Location
    location: exports.locationSchema,
    // Status and metadata
    status: zod_1.z.enum(['draft', 'pending_review', 'approved', 'archived']),
    primaryPhotoId: zod_1.z.string().optional(),
    primaryPhotoPath: zod_1.z.string().optional(),
    // Guardian info (for minors)
    guardianUserId: zod_1.z.string().optional(),
    guardianContact: zod_1.z.string().optional(),
    // Additional notes
    notes: zod_1.z.string().optional(),
    consentDocs: zod_1.z.array(zod_1.z.string()).optional(), // Array of document IDs
    // Timestamps
    createdAt: zod_1.z.date().optional(),
    updatedAt: zod_1.z.date().optional(),
});
// Approval request schema
exports.approvalRequestSchema = zod_1.z.object({
    talentId: zod_1.z.string().min(1, 'Talent ID is required'),
    submittedBy: zod_1.z.string().min(1, 'Submitted by is required'),
    diff: zod_1.z.record(zod_1.z.any()), // JSON diff of changes
    status: zod_1.z.enum(['pending', 'approved', 'rejected']),
    reviewedBy: zod_1.z.string().optional(),
    reviewNotes: zod_1.z.string().optional(),
    submittedAt: zod_1.z.date(),
    reviewedAt: zod_1.z.date().optional(),
});
// Photo schema
exports.photoSchema = zod_1.z.object({
    talentId: zod_1.z.string().min(1, 'Talent ID is required'),
    path: zod_1.z.string().min(1, 'Path is required'),
    kind: zod_1.z.enum(['headshot', 'portfolio', 'other']),
    isPrimary: zod_1.z.boolean(),
    order: zod_1.z.number().optional(),
    aiTags: zod_1.z.array(zod_1.z.string()).optional(),
    moderation: zod_1.z.object({
        status: zod_1.z.enum(['pending', 'approved', 'rejected']),
        notes: zod_1.z.string().optional(),
    }).optional(),
    capturedAt: zod_1.z.date().optional(),
    uploadedAt: zod_1.z.date(),
});
// Version history schema
exports.versionSchema = zod_1.z.object({
    talentId: zod_1.z.string().min(1, 'Talent ID is required'),
    version: zod_1.z.number().min(1),
    data: exports.talentProfileSchema,
    approvedBy: zod_1.z.string().min(1, 'Approved by is required'),
    approvedAt: zod_1.z.date(),
    diff: zod_1.z.record(zod_1.z.any()).optional(),
});
// Create talent form schema (subset for creation)
exports.createTalentSchema = exports.talentProfileSchema.omit({
    ownerUserId: true,
    slug: true,
    status: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    // Add any additional validation for creation
    legalName: zod_1.z.string().min(2, 'Legal name must be at least 2 characters'),
    stageName: zod_1.z.string().min(2, 'Stage name must be at least 2 characters'),
});
// Update talent form schema
exports.updateTalentSchema = exports.talentProfileSchema.omit({
    ownerUserId: true,
    slug: true,
    status: true,
    createdAt: true,
    updatedAt: true,
}).partial();
// Search and filter schemas
exports.talentSearchSchema = zod_1.z.object({
    query: zod_1.z.string().optional(),
    status: zod_1.z.enum(['draft', 'pending_review', 'approved', 'archived']).optional(),
    gender: zod_1.z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).optional(),
    demographics: zod_1.z.array(zod_1.z.string()).optional(),
    eyeColor: zod_1.z.enum(['blue', 'green', 'brown', 'hazel', 'grey', 'amber']).optional(),
    hairColor: zod_1.z.enum(['blonde', 'brunette', 'black', 'red', 'grey', 'white']).optional(),
    minAge: zod_1.z.number().min(0).max(100).optional(),
    maxAge: zod_1.z.number().min(0).max(100).optional(),
    minHeight: zod_1.z.number().min(100).max(220).optional(),
    maxHeight: zod_1.z.number().min(100).max(220).optional(),
    locationRadius: zod_1.z.number().min(0).optional(),
    locationLat: zod_1.z.number().optional(),
    locationLng: zod_1.z.number().optional(),
    skills: zod_1.z.array(zod_1.z.string()).optional(),
    accents: zod_1.z.array(zod_1.z.string()).optional(),
    limit: zod_1.z.number().min(1).max(100).default(20),
    offset: zod_1.z.number().min(0).default(0),
});
