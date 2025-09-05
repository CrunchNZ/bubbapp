"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bulkApproveTalents = exports.getPendingApprovals = exports.rejectTalent = exports.approveTalent = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
const db = (0, firestore_1.getFirestore)();
// Approve talent profile (admin only)
exports.approveTalent = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
}, async (request) => {
    // Verify admin role
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { talentId, approvalId, notes, reviewFieldNotes } = zod_1.z.object({
            talentId: zod_1.z.string(),
            approvalId: zod_1.z.string(),
            notes: zod_1.z.string().optional(),
            reviewFieldNotes: zod_1.z.record(zod_1.z.string()).optional(),
        }).parse(request.data);
        const batch = db.batch();
        // Update approval request
        const approvalRef = db
            .collection('talent_profiles')
            .doc(talentId)
            .collection('approvals')
            .doc(approvalId);
        batch.update(approvalRef, {
            status: 'approved',
            reviewedBy: request.auth.uid,
            reviewNotes: notes,
            reviewFieldNotes: reviewFieldNotes || {},
            reviewedAt: new Date(),
        });
        // Update talent status
        const talentRef = db.collection('talent_profiles').doc(talentId);
        batch.update(talentRef, {
            status: 'approved',
            updatedAt: new Date(),
        });
        // Create version snapshot
        const talentDoc = await talentRef.get();
        if (talentDoc.exists) {
            const currentVersion = talentDoc.data()?.version || 0;
            const versionRef = db
                .collection('talent_profiles')
                .doc(talentId)
                .collection('versions')
                .doc(`v${currentVersion + 1}`);
            batch.set(versionRef, {
                talentId,
                version: currentVersion + 1,
                data: talentDoc.data(),
                approvedBy: request.auth.uid,
                approvedAt: new Date(),
                reviewFieldNotes: reviewFieldNotes || {},
            });
            // Update version number
            batch.update(talentRef, { version: currentVersion + 1 });
        }
        await batch.commit();
        // Log audit event
        await db.collection('audit_logs').add({
            action: 'talent_approved',
            actor: request.auth.uid,
            target: talentId,
            targetType: 'talent',
            details: { approvalId, notes },
            timestamp: new Date(),
        });
        return {
            success: true,
            message: 'Talent profile approved successfully',
        };
    }
    catch (error) {
        console.error('Error approving talent:', error);
        throw new Error('Failed to approve talent profile');
    }
});
// Reject talent profile approval (admin only)
exports.rejectTalent = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
}, async (request) => {
    // Verify admin role
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { talentId, approvalId, notes, reviewFieldNotes } = zod_1.z.object({
            talentId: zod_1.z.string(),
            approvalId: zod_1.z.string(),
            notes: zod_1.z.string().min(1, 'Rejection notes are required'),
            reviewFieldNotes: zod_1.z.record(zod_1.z.string()).optional(),
        }).parse(request.data);
        // Update approval request
        await db
            .collection('talent_profiles')
            .doc(talentId)
            .collection('approvals')
            .doc(approvalId)
            .update({
            status: 'rejected',
            reviewedBy: request.auth.uid,
            reviewNotes: notes,
            reviewFieldNotes: reviewFieldNotes || {},
            reviewedAt: new Date(),
        });
        // Log audit event
        await db.collection('audit_logs').add({
            action: 'talent_rejected',
            actor: request.auth.uid,
            target: talentId,
            targetType: 'talent',
            details: { approvalId, notes },
            timestamp: new Date(),
        });
        return {
            success: true,
            message: 'Talent profile approval rejected',
        };
    }
    catch (error) {
        console.error('Error rejecting talent:', error);
        throw new Error('Failed to reject talent profile');
    }
});
// Get pending approvals (admin only)
exports.getPendingApprovals = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
}, async (request) => {
    // Verify admin role
    if (!request.auth?.token.admin && !request.auth?.token.agent) {
        throw new Error('Unauthorized: Admin or Agent role required');
    }
    try {
        const approvalsSnapshot = await db
            .collectionGroup('approvals')
            .where('status', '==', 'pending')
            .orderBy('submittedAt', 'desc')
            .limit(50)
            .get();
        const approvals = [];
        for (const doc of approvalsSnapshot.docs) {
            const approvalData = doc.data();
            // Get talent profile data
            const talentDoc = await db
                .collection('talent_profiles')
                .doc(approvalData.talentId)
                .get();
            if (talentDoc.exists) {
                const talentData = talentDoc.data();
                approvals.push({
                    id: doc.id,
                    talentId: approvalData.talentId,
                    talentName: talentData?.stageName || talentData?.legalName,
                    submittedBy: approvalData.submittedBy,
                    submittedAt: approvalData.submittedAt,
                    diff: approvalData.diff,
                });
            }
        }
        return { approvals };
    }
    catch (error) {
        console.error('Error getting pending approvals:', error);
        throw new Error('Failed to get pending approvals');
    }
});
// Bulk approve talents (admin only)
exports.bulkApproveTalents = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 120,
}, async (request) => {
    // Verify admin role
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { approvalIds } = zod_1.z.object({
            approvalIds: zod_1.z.array(zod_1.z.string()).min(1).max(50),
        }).parse(request.data);
        const batch = db.batch();
        const auditLogs = [];
        for (const approvalId of approvalIds) {
            // Parse approvalId format: talentId_approvalId
            const [talentId, actualApprovalId] = approvalId.split('_');
            if (!talentId || !actualApprovalId) {
                throw new Error(`Invalid approval ID format: ${approvalId}`);
            }
            // Update approval request
            const approvalRef = db
                .collection('talent_profiles')
                .doc(talentId)
                .collection('approvals')
                .doc(actualApprovalId);
            batch.update(approvalRef, {
                status: 'approved',
                reviewedBy: request.auth.uid,
                reviewedAt: new Date(),
            });
            // Update talent status
            const talentRef = db.collection('talent_profiles').doc(talentId);
            batch.update(talentRef, {
                status: 'approved',
                updatedAt: new Date(),
            });
            // Create version snapshot
            const talentDoc = await talentRef.get();
            if (talentDoc.exists) {
                const currentVersion = talentDoc.data()?.version || 0;
                const versionRef = db
                    .collection('talent_profiles')
                    .doc(talentId)
                    .collection('versions')
                    .doc(`v${currentVersion + 1}`);
                batch.set(versionRef, {
                    talentId,
                    version: currentVersion + 1,
                    data: talentDoc.data(),
                    approvedBy: request.auth.uid,
                    approvedAt: new Date(),
                });
                batch.update(talentRef, { version: currentVersion + 1 });
            }
            auditLogs.push({
                action: 'talent_bulk_approved',
                actor: request.auth.uid,
                target: talentId,
                targetType: 'talent',
                details: { approvalId: actualApprovalId },
                timestamp: new Date(),
            });
        }
        await batch.commit();
        // Log audit events
        const auditBatch = db.batch();
        auditLogs.forEach(log => {
            const auditRef = db.collection('audit_logs').doc();
            auditBatch.set(auditRef, log);
        });
        await auditBatch.commit();
        return {
            success: true,
            message: `Successfully approved ${approvalIds.length} talent profiles`,
        };
    }
    catch (error) {
        console.error('Error bulk approving talents:', error);
        throw new Error('Failed to bulk approve talent profiles');
    }
});
