"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSharedLightbox = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-admin/firestore");
const db = (0, firestore_1.getFirestore)();
exports.getSharedLightbox = (0, https_1.onCall)({ region: 'us-central1' }, async (request) => {
    const { lightboxId, password } = (request.data || {});
    if (!lightboxId)
        throw new Error('lightboxId required');
    const lbRef = db.collection('lightboxes').doc(lightboxId);
    const lb = await lbRef.get();
    if (!lb.exists)
        throw new Error('Not found');
    const data = lb.data();
    if (!data.shareEnabled)
        throw new Error('Not shared');
    if (data.sharePassword && data.sharePassword !== password)
        throw new Error('Invalid password');
    const itemsSnap = await lbRef.collection('items').orderBy('order', 'asc').get();
    const items = itemsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { name: data.name, items };
});
