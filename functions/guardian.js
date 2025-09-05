"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unlinkGuardian = exports.linkGuardian = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
exports.linkGuardian = (0, https_1.onCall)({ region: 'us-central1', memory: '256MiB', timeoutSeconds: 60 }, async (request) => {
    if (!request.auth)
        throw new Error('Unauthorized');
    const { talentId } = zod_1.z.object({ talentId: zod_1.z.string().min(1) }).parse(request.data);
    const db = (0, firestore_1.getFirestore)();
    const talentRef = db.collection('talent_profiles').doc(talentId);
    const snap = await talentRef.get();
    if (!snap.exists)
        throw new Error('Talent not found');
    const data = snap.data();
    // Only admin or owner of the profile can assign a guardian link
    if (!request.auth.token.admin && data.ownerUserId !== request.auth.uid) {
        throw new Error('Unauthorized: only owner or admin can link guardian');
    }
    await talentRef.update({ guardianUserId: request.auth.uid, updatedAt: new Date() });
    await db.collection('audit_logs').add({
        action: 'guardian_linked',
        actor: request.auth.uid,
        target: talentId,
        targetType: 'talent',
        timestamp: new Date(),
    });
    return { success: true };
});
exports.unlinkGuardian = (0, https_1.onCall)({ region: 'us-central1', memory: '256MiB', timeoutSeconds: 60 }, async (request) => {
    if (!request.auth)
        throw new Error('Unauthorized');
    const { talentId } = zod_1.z.object({ talentId: zod_1.z.string().min(1) }).parse(request.data);
    const db = (0, firestore_1.getFirestore)();
    const talentRef = db.collection('talent_profiles').doc(talentId);
    const snap = await talentRef.get();
    if (!snap.exists)
        throw new Error('Talent not found');
    const data = snap.data();
    // Only admin, current guardian, or owner can unlink
    const isGuardian = data.guardianUserId === request.auth.uid;
    const isOwner = data.ownerUserId === request.auth.uid;
    if (!request.auth.token.admin && !isGuardian && !isOwner) {
        throw new Error('Unauthorized: only guardian, owner, or admin can unlink');
    }
    await talentRef.update({ guardianUserId: null, updatedAt: new Date() });
    await db.collection('audit_logs').add({
        action: 'guardian_unlinked',
        actor: request.auth.uid,
        target: talentId,
        targetType: 'talent',
        timestamp: new Date(),
    });
    return { success: true };
});
