"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.onPdfJobCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const firestore_2 = require("firebase-admin/firestore");
const storage_1 = require("firebase-admin/storage");
const pdfkit_1 = __importDefault(require("pdfkit"));
const db = (0, firestore_2.getFirestore)();
exports.onPdfJobCreated = (0, firestore_1.onDocumentCreated)({
    region: 'us-central1',
    document: 'pdf_jobs/{jobId}',
}, async (event) => {
    const data = event.data?.data();
    if (!data)
        return;
    const jobRef = event.data?.ref;
    const { lightboxId, kind, invoiceId } = data;
    if (!((lightboxId && (kind === 'onepager' || kind === 'contactsheet')) || (kind === 'invoice' && invoiceId))) {
        await jobRef.update({ status: 'failed', error: 'Invalid job payload', finishedAt: firestore_2.FieldValue.serverTimestamp() });
        return;
    }
    try {
        await jobRef.update({ status: 'processing', startedAt: firestore_2.FieldValue.serverTimestamp() });
        // Fetch lightbox items if needed
        let items = [];
        if (lightboxId) {
            const lbRef = db.collection('lightboxes').doc(lightboxId);
            const itemsSnap = await lbRef.collection('items').orderBy('order', 'asc').get();
            items = itemsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
        // Render a simple PDF (text placeholders) and upload to Storage
        const bucket = (0, storage_1.getStorage)().bucket();
        const filePath = `pdfs/lightboxes/${lightboxId}/${kind}-${Date.now()}.pdf`;
        const file = bucket.file(filePath);
        const stream = file.createWriteStream({ contentType: 'application/pdf' });
        const doc = new pdfkit_1.default({ autoFirstPage: true, margin: 50 });
        doc.pipe(stream);
        const drawHeader = (subtitle) => {
            const ts = new Date().toLocaleString();
            doc.fontSize(10).fillColor('#666').text(`Bubblegum — ${subtitle || 'Export'}`, 50, 30);
            doc.text(ts, { align: 'right' });
            doc.moveTo(50, 45).lineTo(doc.page.width - 50, 45).strokeColor('#ddd').stroke();
        };
        const drawFooter = () => {
            const p = String(doc._pageBuffer?.length || 1);
            doc.moveTo(50, doc.page.height - 45).lineTo(doc.page.width - 50, doc.page.height - 45).strokeColor('#ddd').stroke();
            doc.fontSize(9).fillColor('#999').text(`Page ${p}`, 50, doc.page.height - 40, { align: 'right' });
        };
        if (kind === 'invoice') {
            // Render invoice PDF
            const invRef = db.collection('invoices').doc(String(invoiceId));
            const invSnap = await invRef.get();
            if (!invSnap.exists)
                throw new Error('Invoice not found');
            const inv = invSnap.data();
            const itemsSnap = await invRef.collection('lines').orderBy('createdAt', 'asc').get();
            const invItems = itemsSnap.docs.map(d => d.data());
            // Load billing settings for branding/tax/custom
            const settingsSnap = await db.collection('settings').doc('billing').get();
            const companyName = settingsSnap.get('companyName');
            const logoPath = settingsSnap.get('logoPath');
            const address = settingsSnap.get('address');
            const taxRate = Number(settingsSnap.get('taxRate') || 0);
            const customFields = (settingsSnap.get('customFields') || {});
            // Header with branding
            if (logoPath) {
                try {
                    const [logoBuf] = await bucket.file(logoPath).download();
                    doc.image(logoBuf, 50, 60, { fit: [120, 60] });
                }
                catch { }
            }
            doc.fontSize(18).text(companyName || 'Invoice', logoPath ? 180 : 50, logoPath ? 70 : undefined, { align: 'left' });
            if (address) {
                doc.fontSize(10).fillColor('#555').text(String(address), 50, (logoPath ? 120 : doc.y + 4), { width: 260 });
            }
            doc.fontSize(18).fillColor('#000').text('Invoice', { align: 'right' });
            doc.moveDown(1);
            doc.fontSize(12).fillColor('#000').text(`Client: ${inv.client || ''}`);
            if (inv.number)
                doc.text(`Invoice #: ${inv.number}`);
            doc.text(`Date: ${new Date().toLocaleDateString()}`);
            Object.entries(customFields).forEach(([k, v]) => {
                if (v != null && v !== '')
                    doc.text(`${k}: ${v}`);
            });
            const subtotal = invItems.reduce((s, it) => s + Number(it.total || 0), 0);
            const tax = Number((subtotal * taxRate).toFixed(2));
            const grand = Number((subtotal + tax).toFixed(2));
            doc.moveDown(1);
            doc.fontSize(12);
            doc.text('Description', 50, doc.y);
            doc.text('Qty', 300, doc.y);
            doc.text('Unit', 350, doc.y);
            doc.text('Total', 420, doc.y);
            doc.moveDown(0.5);
            invItems.forEach(it => {
                doc.text(String(it.description), 50, doc.y);
                doc.text(String(it.qty), 300, doc.y);
                doc.text(`$${Number(it.unitPrice).toFixed(2)}`, 350, doc.y);
                doc.text(`$${Number(it.total).toFixed(2)}`, 420, doc.y);
                doc.moveDown(0.2);
            });
            doc.moveDown(1);
            doc.text(`Subtotal: $${subtotal.toFixed(2)}`, { align: 'right' });
            if (taxRate > 0)
                doc.text(`Tax (${(taxRate * 100).toFixed(1)}%): $${tax.toFixed(2)}`, { align: 'right' });
            doc.font('Helvetica-Bold').text(`Total: $${grand.toFixed(2)}`, { align: 'right' }).font('Helvetica');
        }
        else if (kind === 'onepager') {
            // One page per talent with large image and labels
            for (let idx = 0; idx < items.length; idx++) {
                const it = items[idx];
                if (idx > 0)
                    doc.addPage();
                drawHeader('One‑Pager');
                const name = it.talentName || it.talentId;
                doc.fontSize(20).fillColor('#000').text(name, { align: 'left' });
                doc.moveDown(0.5);
                doc.fontSize(10).fillColor('#666').text(`ID: ${it.talentId}`);
                doc.moveDown(0.5);
                // Fetch up to 3 photos (primary first)
                const photosSnap = await db.collection('talent_profiles').doc(String(it.talentId)).collection('photos').orderBy('isPrimary', 'desc').limit(3).get();
                const photoBufs = [];
                for (const ph of photosSnap.docs) {
                    const p = ph.data().path;
                    if (!p)
                        continue;
                    try {
                        const [buf] = await bucket.file(p).download();
                        photoBufs.push(buf);
                    }
                    catch { }
                }
                if (photoBufs.length > 0) {
                    const maxW = doc.page.width - 100;
                    const maxH = doc.page.height - 260;
                    // Main image
                    doc.image(photoBufs[0], 50, undefined, { fit: [maxW, maxH], align: 'center', valign: 'center' });
                    // Thumbnails row
                    if (photoBufs.length > 1) {
                        const thumbY = doc.y + 10;
                        const thumbW = (maxW - 20) / Math.min(3, photoBufs.length - 1);
                        for (let i = 1; i < photoBufs.length; i++) {
                            const x = 50 + (i - 1) * (thumbW + 10);
                            doc.image(photoBufs[i], x, thumbY, { fit: [thumbW, 90] });
                        }
                        doc.moveDown(6);
                    }
                }
                else {
                    doc.moveDown().fontSize(12).fillColor('#999').text('No image', { align: 'left' });
                }
                drawFooter();
            }
        }
        else {
            // Contact sheet: grid of small images + names
            const margin = 50;
            const cols = 3;
            const cellW = (doc.page.width - margin * 2) / cols;
            const cellH = 220;
            let row = 0;
            let col = 0;
            drawHeader('Contact Sheet');
            doc.moveDown(0.5);
            for (let idx = 0; idx < items.length; idx++) {
                if (row > 0 && col === 0 && (margin + row * cellH + cellH) > (doc.page.height - margin)) {
                    doc.addPage();
                    drawHeader('Contact Sheet');
                    row = 0;
                    col = 0;
                }
                const it = items[idx];
                const x = margin + col * cellW;
                const y = margin + 40 + row * cellH;
                doc.rect(x, y, cellW - 10, cellH - 20).strokeColor('#eee').stroke();
                if (it.primaryPhotoPath) {
                    try {
                        const imgFile = bucket.file(it.primaryPhotoPath);
                        const [buf] = await imgFile.download();
                        doc.image(buf, x + 5, y + 5, { fit: [cellW - 20, cellH - 80], align: 'center', valign: 'center' });
                    }
                    catch { }
                }
                doc.fontSize(10).fillColor('#000').text(it.talentName || it.talentId, x + 5, y + cellH - 30, { width: cellW - 20 });
                col++;
                if (col >= cols) {
                    col = 0;
                    row++;
                }
            }
            drawFooter();
        }
        doc.end();
        await new Promise((resolve, reject) => {
            stream.on('finish', () => resolve());
            stream.on('error', (e) => reject(e));
        });
        // Signed URL for download (1 week)
        const [signedUrl] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 7 * 24 * 60 * 60 * 1000 });
        await jobRef.update({
            status: 'completed',
            finishedAt: firestore_2.FieldValue.serverTimestamp(),
            filePath,
            downloadUrl: signedUrl,
        });
    }
    catch (e) {
        await jobRef.update({ status: 'failed', error: e?.message || String(e), finishedAt: firestore_2.FieldValue.serverTimestamp() });
    }
});
