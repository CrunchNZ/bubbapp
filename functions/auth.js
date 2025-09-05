"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDefaultUserRole = exports.getUserByEmailRoles = exports.getUserRoles = exports.setUserRole = void 0;
const https_1 = require("firebase-functions/v2/https");
const functionsV1 = __importStar(require("firebase-functions"));
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const zod_1 = require("zod");
// Known roles
const ROLE_KEYS = ['admin', 'agent', 'photographer', 'accounts', 'talent', 'casting'];
const setRoleSchema = zod_1.z.object({
    uid: zod_1.z.string().min(1, 'User ID is required'),
    role: zod_1.z.enum(['admin', 'agent', 'photographer', 'accounts', 'talent', 'casting']),
    enabled: zod_1.z.boolean(),
});
exports.setUserRole = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
}, async (request) => {
    // Verify caller has admin role
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { uid, role, enabled } = setRoleSchema.parse(request.data);
        const auth = (0, auth_1.getAuth)();
        const db = (0, firestore_1.getFirestore)();
        // Get current custom claims
        const user = await auth.getUser(uid);
        const currentClaims = user.customClaims || {};
        // Update the role claim
        const updatedClaims = {
            ...currentClaims,
            [role]: enabled,
        };
        // Set custom claims
        await auth.setCustomUserClaims(uid, updatedClaims);
        // Update user document in Firestore
        const userRef = db.collection('users').doc(uid);
        await userRef.set({
            uid,
            email: user.email,
            displayName: user.displayName,
            roles: updatedClaims,
            updatedAt: new Date(),
        }, { merge: true });
        // Log the action
        await db.collection('audit_logs').add({
            action: enabled ? 'role_granted' : 'role_revoked',
            actor: request.auth.uid,
            target: uid,
            targetType: 'user',
            details: { role, enabled },
            timestamp: new Date(),
        });
        return {
            success: true,
            message: `${enabled ? 'Granted' : 'Revoked'} ${role} role for user ${uid}`,
        };
    }
    catch (error) {
        console.error('Error setting user role:', error);
        throw new Error('Failed to update user role');
    }
});
exports.getUserRoles = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 30,
}, async (request) => {
    // Verify caller has admin role
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { uid } = zod_1.z.object({ uid: zod_1.z.string() }).parse(request.data);
        const auth = (0, auth_1.getAuth)();
        const user = await auth.getUser(uid);
        const claims = user.customClaims || {};
        const roles = {};
        ROLE_KEYS.forEach((r) => { roles[r] = !!claims[r]; });
        return { uid, email: user.email, displayName: user.displayName, roles };
    }
    catch (error) {
        console.error('Error getting user roles:', error);
        throw new Error('Failed to get user roles');
    }
});
exports.getUserByEmailRoles = (0, https_1.onCall)({
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 30,
}, async (request) => {
    if (!request.auth?.token.admin) {
        throw new Error('Unauthorized: Admin role required');
    }
    try {
        const { email } = zod_1.z.object({ email: zod_1.z.string().email() }).parse(request.data);
        const auth = (0, auth_1.getAuth)();
        const user = await auth.getUserByEmail(email);
        const claims = user.customClaims || {};
        const roles = {};
        ROLE_KEYS.forEach((r) => { roles[r] = !!claims[r]; });
        return { uid: user.uid, email: user.email, displayName: user.displayName, roles };
    }
    catch (error) {
        console.error('Error getting user by email roles:', error);
        throw new Error('Failed to get user by email');
    }
});
// Seed default role claims for new users (e.g., grant 'talent' by default)
exports.seedDefaultUserRole = functionsV1.auth.user().onCreate(async (user) => {
    const auth = (0, auth_1.getAuth)();
    const db = (0, firestore_1.getFirestore)();
    const uid = user.uid;
    const email = user.email || undefined;
    const defaultClaims = { talent: true };
    await auth.setCustomUserClaims(uid, defaultClaims);
    await db.collection('users').doc(uid).set({
        uid,
        email,
        roles: defaultClaims,
        createdAt: new Date(),
        updatedAt: new Date(),
    }, { merge: true });
});
