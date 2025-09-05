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
exports.ping = exports.allocateInvoiceNumber = exports.queueInvoicePdf = exports.devCreateDemoUser = exports.devElevateSelf = exports.generateScheduleSlots = exports.createBookingSecure = exports.queueLightboxPdf = exports.unlinkGuardian = exports.linkGuardian = exports.photoDeleted = exports.photoUpdated = exports.photoCreated = exports.seedDefaultUserRole = exports.getUserByEmailRoles = exports.getUserRoles = exports.setUserRole = void 0;
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
const auth_1 = require("./auth");
Object.defineProperty(exports, "setUserRole", { enumerable: true, get: function () { return auth_1.setUserRole; } });
Object.defineProperty(exports, "getUserRoles", { enumerable: true, get: function () { return auth_1.getUserRoles; } });
Object.defineProperty(exports, "getUserByEmailRoles", { enumerable: true, get: function () { return auth_1.getUserByEmailRoles; } });
Object.defineProperty(exports, "seedDefaultUserRole", { enumerable: true, get: function () { return auth_1.seedDefaultUserRole; } });
const photos_1 = require("./photos");
Object.defineProperty(exports, "photoCreated", { enumerable: true, get: function () { return photos_1.photoCreated; } });
Object.defineProperty(exports, "photoUpdated", { enumerable: true, get: function () { return photos_1.photoUpdated; } });
Object.defineProperty(exports, "photoDeleted", { enumerable: true, get: function () { return photos_1.photoDeleted; } });
const guardian_1 = require("./guardian");
Object.defineProperty(exports, "linkGuardian", { enumerable: true, get: function () { return guardian_1.linkGuardian; } });
Object.defineProperty(exports, "unlinkGuardian", { enumerable: true, get: function () { return guardian_1.unlinkGuardian; } });
const https_2 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-admin/firestore");
// import { onPdfJobCreated } from './pdf'
// import { getSharedLightbox } from './lightbox'
const booking_1 = require("./booking");
Object.defineProperty(exports, "createBookingSecure", { enumerable: true, get: function () { return booking_1.createBookingSecure; } });
const booking_2 = require("./booking");
Object.defineProperty(exports, "generateScheduleSlots", { enumerable: true, get: function () { return booking_2.generateScheduleSlots; } });
// import { approveTalent, rejectTalent, getPendingApprovals, bulkApproveTalents } from './talent'
// import { onAvailabilityCreated, onBookingCreatedEmail } from './notifications'
const dev_1 = require("./dev");
Object.defineProperty(exports, "devElevateSelf", { enumerable: true, get: function () { return dev_1.devElevateSelf; } });
Object.defineProperty(exports, "devCreateDemoUser", { enumerable: true, get: function () { return dev_1.devCreateDemoUser; } });
// (onCall already imported above)
admin.initializeApp();
// Queue a PDF job for a lightbox (onepager or contactsheet)
exports.queueLightboxPdf = (0, https_2.onCall)({ region: 'us-central1' }, async (request) => {
    if (!request.auth?.token.admin && !request.auth?.token.agent) {
        throw new Error('Unauthorized');
    }
    const { lightboxId, kind } = request.data;
    if (!lightboxId || (kind !== 'onepager' && kind !== 'contactsheet'))
        throw new Error('Invalid input');
    const db = (0, firestore_1.getFirestore)();
    const ref = await db.collection('pdf_jobs').add({
        kind,
        lightboxId,
        status: 'queued',
        createdBy: request.auth.uid,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
    return { jobId: ref.id, status: 'queued' };
});
// Queue Invoice PDF job
exports.queueInvoicePdf = (0, https_2.onCall)({ region: 'us-central1' }, async (request) => {
    if (!request.auth?.token.admin && !request.auth?.token.accounts) {
        throw new Error('Unauthorized');
    }
    const { invoiceId } = request.data;
    if (!invoiceId)
        throw new Error('invoiceId required');
    const db = (0, firestore_1.getFirestore)();
    const ref = await db.collection('pdf_jobs').add({
        kind: 'invoice',
        invoiceId,
        status: 'queued',
        createdBy: request.auth.uid,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
    return { jobId: ref.id, status: 'queued' };
});
// Allocate sequential invoice number atomically
exports.allocateInvoiceNumber = (0, https_2.onCall)({ region: 'us-central1' }, async (request) => {
    if (!request.auth?.token.admin && !request.auth?.token.accounts) {
        throw new Error('Unauthorized');
    }
    const { invoiceId } = request.data;
    if (!invoiceId)
        throw new Error('invoiceId required');
    const db = (0, firestore_1.getFirestore)();
    const billingRef = db.collection('settings').doc('billing');
    const invRef = db.collection('invoices').doc(invoiceId);
    const res = await db.runTransaction(async (tx) => {
        const invSnap = await tx.get(invRef);
        if (!invSnap.exists)
            throw new Error('Invoice not found');
        const inv = invSnap.data();
        if (inv.number) {
            return { number: inv.number, alreadyAssigned: true };
        }
        const billSnap = await tx.get(billingRef);
        const next = Number((billSnap.exists ? billSnap.get('nextInvoiceNumber') : undefined) ?? 1000);
        const number = next;
        const numberKey = String(number).padStart(6, '0');
        tx.set(billingRef, { nextInvoiceNumber: number + 1 }, { merge: true });
        tx.update(invRef, { number, numberKey, finalizedAt: firestore_1.FieldValue.serverTimestamp() });
        return { number, alreadyAssigned: false };
    });
    return { ok: true, ...res };
});
// Keep ping for health checks
exports.ping = (0, https_1.onRequest)({ region: 'us-central1' }, (_req, res) => {
    res.json({ ok: true, ts: Date.now() });
});
