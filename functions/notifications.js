"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onBookingCreatedEmail = exports.onAvailabilityCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const firestore_2 = require("firebase-admin/firestore");
const db = (0, firestore_2.getFirestore)();
exports.onAvailabilityCreated = (0, firestore_1.onDocumentCreated)({ region: 'us-central1', document: 'campaigns/{cid}/availabilities/{aid}' }, async (event) => {
    const data = event.data?.data();
    if (!data)
        return;
    await db.collection('notifications').add({
        type: 'availability_created',
        campaignId: event.params.cid,
        availabilityId: event.params.aid,
        when: data.date,
        createdAt: new Date(),
    });
    // Send emails if settings/notifications configured
    const settingsSnap = await db.collection('settings').doc('notifications').get();
    const recipients = (settingsSnap.exists && Array.isArray(settingsSnap.get('availabilityRecipients')))
        ? settingsSnap.get('availabilityRecipients')
        : [];
    await Promise.all(recipients.map(email => db.collection('mail').add({
        to: email,
        message: {
            subject: 'New availability request',
            text: `A new ${data.type} availability request has been created for ${data.date}.`,
        }
    })));
});
exports.onBookingCreatedEmail = (0, firestore_1.onDocumentCreated)({ region: 'us-central1', document: 'bookings/{bid}' }, async (event) => {
    const data = event.data?.data();
    if (!data)
        return;
    const settingsSnap = await db.collection('settings').doc('notifications').get();
    const recipients = (settingsSnap.exists && Array.isArray(settingsSnap.get('bookingRecipients')))
        ? settingsSnap.get('bookingRecipients')
        : [];
    await Promise.all(recipients.map(email => db.collection('mail').add({
        to: email,
        message: {
            subject: 'New booking created',
            text: `A new booking was created for schedule ${data.scheduleId} at ${data.slot}.`,
        }
    })));
});
