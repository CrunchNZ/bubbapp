"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.devCreateDemoUser = exports.devElevateSelf = void 0;
const https_1 = require("firebase-functions/v2/https");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
function isEmulator() {
    return !!(process.env.FUNCTIONS_EMULATOR || process.env.FIREBASE_AUTH_EMULATOR_HOST);
}
exports.devElevateSelf = (0, https_1.onCall)({ region: 'us-central1' }, async (request) => {
    if (!isEmulator()) {
        throw new Error('Not available in production');
    }
    if (!request.auth) {
        throw new Error('Authentication required');
    }
    const uid = request.auth.uid;
    const auth = (0, auth_1.getAuth)();
    const db = (0, firestore_1.getFirestore)();
    const user = await auth.getUser(uid);
    const claims = { ...(user.customClaims || {}), admin: true };
    await auth.setCustomUserClaims(uid, claims);
    await db.collection('users').doc(uid).set({ uid, email: user.email, roles: claims, updatedAt: new Date() }, { merge: true });
    return { ok: true, uid, claims };
});
exports.devCreateDemoUser = (0, https_1.onCall)({ region: 'us-central1' }, async (_request) => {
    if (!isEmulator()) {
        throw new Error('Not available in production');
    }
    const auth = (0, auth_1.getAuth)();
    const db = (0, firestore_1.getFirestore)();
    const email = 'demo@local.test';
    let user;
    try {
        user = await auth.getUserByEmail(email);
    }
    catch {
        user = await auth.createUser({ email, emailVerified: true, displayName: 'Demo Admin' });
    }
    const claims = { ...(user.customClaims || {}), admin: true };
    await auth.setCustomUserClaims(user.uid, claims);
    await db.collection('users').doc(user.uid).set({ uid: user.uid, email, roles: claims, updatedAt: new Date() }, { merge: true });
    const token = await auth.createCustomToken(user.uid);
    return { ok: true, uid: user.uid, email, customToken: token };
});
