"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateScheduleSlots = exports.createBookingSecure = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-admin/firestore");
exports.createBookingSecure = (0, https_1.onCall)({ region: 'us-central1' }, async (request) => {
    const db = (0, firestore_1.getFirestore)();
    const { scheduleId, slot, slotId } = (request.data || {});
    if (!request.auth)
        throw new Error('Unauthorized');
    if (!scheduleId || (!slot && !slotId))
        throw new Error('Missing scheduleId/slot');
    const scheduleRef = db.collection('schedules').doc(scheduleId);
    const bookingsRef = db.collection('bookings');
    const userId = request.auth.uid;
    await db.runTransaction(async (tx) => {
        const schedSnap = await tx.get(scheduleRef);
        if (!schedSnap.exists)
            throw new Error('Schedule not found');
        const sched = schedSnap.data();
        let slotStr = slot || '';
        if (slotId) {
            const slotRef = scheduleRef.collection('slots').doc(String(slotId));
            const sSnap = await tx.get(slotRef);
            if (!sSnap.exists)
                throw new Error('Slot not found');
            const s = sSnap.data();
            const capacity = Number(s.capacity ?? sched.capacity ?? 1);
            const reserved = Number(s.reserved ?? 0);
            if (reserved >= capacity)
                throw new Error('Slot full');
            slotStr = s.start || String(slotId);
            tx.update(slotRef, { reserved: firestore_1.FieldValue.increment(1) });
        }
        else {
            // Legacy path: free text slot string + capacity at schedule level
            const capacity = Number(sched.capacity || 1);
            const existingSnap = await tx.get(bookingsRef.where('scheduleId', '==', scheduleId).where('slot', '==', slot));
            if (existingSnap.size >= capacity)
                throw new Error('Slot full');
        }
        const newRef = bookingsRef.doc();
        tx.set(newRef, { scheduleId, slot: slotStr, slotId: slotId || null, createdBy: userId, createdAt: new Date().toISOString() });
        // Notification (basic)
        const notifRef = db.collection('notifications').doc();
        tx.set(notifRef, { type: 'booking_created', scheduleId, slot: slotStr, slotId: slotId || null, userId, createdAt: new Date() });
    });
    return { ok: true };
});
exports.generateScheduleSlots = (0, https_1.onCall)({ region: 'us-central1' }, async (request) => {
    const db = (0, firestore_1.getFirestore)();
    if (!request.auth)
        throw new Error('Unauthorized');
    const claims = request.auth.token;
    const allowed = claims.admin || claims.agent || claims.photographer;
    if (!allowed)
        throw new Error('Forbidden');
    const { scheduleId, date, startTime, endTime, slotLengthMinutes, capacity } = (request.data || {});
    if (!scheduleId || !date || !startTime || !endTime || !slotLengthMinutes)
        throw new Error('Missing inputs');
    const scheduleRef = db.collection('schedules').doc(scheduleId);
    const slotsRef = scheduleRef.collection('slots');
    // Compute time range in local date (naive). Convert to ISO for storage.
    const [sh, sm] = startTime.split(':').map((x) => Number(x));
    const [eh, em] = endTime.split(':').map((x) => Number(x));
    const base = new Date(`${date}T00:00:00`);
    const start = new Date(base);
    start.setHours(sh, sm, 0, 0);
    const end = new Date(base);
    end.setHours(eh, em, 0, 0);
    if (!(start < end))
        throw new Error('Invalid time range');
    const lengthMs = slotLengthMinutes * 60 * 1000;
    const batch = [];
    let b = db.batch();
    let countInBatch = 0;
    // Remove existing slots for this date first
    const existing = await slotsRef.where('date', '==', date).get();
    if (!existing.empty) {
        existing.docs.forEach((d) => {
            b.delete(d.ref);
            countInBatch++;
            if (countInBatch >= 450) {
                batch.push(b);
                b = db.batch();
                countInBatch = 0;
            }
        });
    }
    for (let t = start.getTime(); t < end.getTime(); t += lengthMs) {
        const s = new Date(t);
        const e = new Date(Math.min(t + lengthMs, end.getTime()));
        const ref = slotsRef.doc(`${date}-${String(s.getHours()).padStart(2, '0')}${String(s.getMinutes()).padStart(2, '0')}`);
        b.set(ref, {
            date,
            start: s.toISOString(),
            end: e.toISOString(),
            capacity: capacity ?? null,
            reserved: 0,
            status: 'open',
            createdAt: new Date(),
        });
        countInBatch++;
        if (countInBatch >= 450) {
            batch.push(b);
            b = db.batch();
            countInBatch = 0;
        }
    }
    batch.push(b);
    for (const bt of batch) {
        await bt.commit();
    }
    return { ok: true };
});
