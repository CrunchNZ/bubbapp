# Bubblegum Talent PWA — Technical Design Document (v1.0, Firebase)

**Owner:** Cam Russell  
**Prepared by:** ChatGPT (assistant)  
**Date:** 5 Sep 2025 (Pacific/Auckland)  
**Status:** Draft for review → sign‑off

---

## 0) Overview & Principles

- **Firebase-first:** Hosting, Firestore, Auth, Storage, Functions Gen 2, Cloud Run (heavy jobs), Scheduler, Pub/Sub, Cloud Tasks, FCM, Extensions (Trigger Email, Resize Images, Firestore→BigQuery, Search with Algolia).
- **PWA:** Offline-tolerant UX, background sync for uploads, push notifications.
- **Moderation gate:** All talent-initiated changes flow through approvals before publish.
- **Data privacy:** Minors are protected (guardian gating, link-share minimalism, audit).
- **PDFs:** Pixel-perfect via server rendering (Cloud Run + Playwright).
- **Search:** Firestore for authoritative data; Algolia for fast FTS + facets; hydrate detail from Firestore on open.

---

## 1) High-Level Architecture

```
[Client PWA (Next.js 14 App Router)]
  │  Fetch (RSC/TanStack Query), Push (FCM), Uploads (Storage signed URLs)
  ▼
[Firebase Hosting ◀── Preview Channels]
  ├─ SSR via Web Frameworks → [Functions Gen 2] (light APIs, auth checks)
  ├─ Static assets cached @ CDN
  ▼
[Firestore]  [Auth]  [Storage]  [FCM]
  │         │        │
  │         └─ Custom Claims (RBAC)
  │               ▲
  │               └ Admin SDK (Functions) for privileged ops
  │
  ├─ Triggers → [Functions Gen 2]
  │     ├─ Index to Algolia
  │     ├─ Notifications (Trigger Email, SMS)
  │     └─ Audit logging
  │
  └─ Jobs → [Cloud Tasks] → [Cloud Run: PDF Service]
                         ↳ [External APIs: Gmail/Webhooks, Xero (Phase 2), Twilio]
```

---

## 2) Repos, Packages, and Folder Structure

**Monorepo (pnpm + Turborepo)**

```
/apps
  /web           # Next.js 14 (App Router), PWA, shadcn/ui, Tailwind
  /pdf-service   # Cloud Run service (Node + Playwright) for PDF rendering
/functions      # Firebase Functions Gen 2 (Node 20)
/packages
  /ui            # shared React components (Cards, Forms, PDF components)
  /lib           # shared libs (auth, rbac, firestore, algolia, emails, dates)
  /types         # zod + TS types (Firestore document schemas, API contracts)
/.github/workflows
/firebase.json
/firestore.indexes.json
/firestore.rules
/.firebaserc
```

**Key Dependencies:**
- TypeScript, React, Tailwind, shadcn/ui, TanStack Query
- React Hook Form + Zod, date-fns, firebase v11 SDK
- algoliasearch, @google-cloud/tasks, @google-cloud/pubsub
- @google-cloud/storage, puppeteer/playwright-core (in Cloud Run)
- zod-firestore, pino for logs

---

## 3) Environments & Config

- **Firebase projects:** bubblegum-dev, bubblegum-stage, bubblegum-prod
- **Emulators:** Auth, Firestore, Storage, Functions; seeded data via scripts
- **Secrets:** Google Secret Manager for ALGOLIA_APP_ID, ALGOLIA_API_KEY, SENDGRID_API_KEY, TWILIO_SID, XERO_CLIENT_ID/SECRET
- **Config:** .env.local uses NEXT_PUBLIC_ for client keys, server env via process.env

---

## 4) Authentication & RBAC

**Auth:** Firebase Authentication (Email Link / passwordless). Optional MFA (TOTP/SMS) for staff.

**Roles (Custom Claims):** admin, agent, photographer, accounts, talent, casting.

**RBAC Helper (`packages/lib/rbac.ts`):**

```typescript
export type Role = 'admin'|'agent'|'photographer'|'accounts'|'talent'|'casting';

export const can = {
  readTalent: (claims: Claims, targetUserId: string, talentOwnerId: string) => {
    if (claims.admin || claims.agent) return true;
    if (claims.talent && targetUserId === talentOwnerId) return true;
    return false;
  },
  // … more granular checks
}
```

---

## 5) Firestore Data Model

**Naming:** snake_case collection ids; camelCase fields; server timestamps.

### 5.1 Collections (Top-level)

- **users/{userId}**: profile (displayName, email, roles cache, guardian flags)
- **talent_profiles/{talentId}**
  - Fields: ownerUserId, slug, legalName, stageName, dob, gender, demographics, eyeColor, hairColor, heightCm, weightKg, measurements (map), accents (array), languages (array), skills (array), experience (array of {title,year,notes}), unionStatus, location ({city,country,lat,lng}), isMinor, guardianUserId, primaryPhotoId, status (draft|pending_review|approved|archived), updatedAt
  - **Sub:** versions/{versionId} (approved snapshots; diff, approvedBy, approvedAt)
  - **Sub:** photos/{photoId} ({path, kind, isPrimary, aiTags, capturedAt, moderation})
  - **Sub:** approvals/{approvalId} ({diff, submittedBy, status, reviewedBy})

- **family_links/{linkId}**: {aTalentId,bTalentId,relation} (separate collection for scalability)

- **campaigns/{campaignId}**: {title,client,productionCompany,description,scriptText,fees,location,startDate,endDate,status}
  - **Sub:** roles/{roleId}: {name,description,ageMin,ageMax,gender,demographics,requiredSkills,requiredAccents,locationReq,fees,notes}
  - **Sub:** documents/{docId}: {title, kind, storagePath, size, ext, uploadedBy}
  - **Sub:** auditions/{auditionId}: {roleId,talentId,type,startsAt,endsAt,venue,status,result,notes}
  - **Sub:** availabilities/{availabilityId}: {talentId,date,kind,status,respondedAt}

- **lightboxes/{lightboxId}**: {campaignId,roleId,name,share:{enabled,expiresAt,passwordHash},createdBy,createdAt}
  - **Sub:** items/{itemId}: {talentId,rank,notes,addedBy,createdAt}

- **schedules/{scheduleId}**: {name,location,slotMinutes,capacity,bufferMinutes,visibility}
  - **Sub:** slots/{slotId}: {startsAt,endsAt,capacity,booked} (denormalized for query)

- **bookings/{bookingId}**: {scheduleId,slotId,startsAt,endsAt,partySize,createdBy,status,notes}
  - **Sub:** party/{partyMemberId}: {talentId,relation}

- **invoices/{invoiceId}**: {number,campaignId,clientOrgId,status,currency,subtotal,tax,total,issuedAt,dueAt,paidAt}
  - **Sub:** lines/{lineId}: {description,qty,unitAmount,taxRate,total}

- **payments/{paymentId}**: {invoiceId,method,amount,receivedAt,reference}
- **payouts/{payoutId}**: {talentId,campaignId,amountGross,agencyFee,amountNet,paidAt,method,reference}
- **notifications/{notificationId}**: outbox style for email/SMS/push
- **email_ingest/{messageId}**: parsed payloads + links to storage of raw .eml
- **pdf_jobs/{jobId}**: {kind,payloadRef,status,progress,storagePath,error}
- **audit_logs/{logId}**: actor, action, target, before/after, ts (TTL cleanup)

### 5.2 Example: Talent Profile Document

```json
{
  "ownerUserId": "u_123",
  "slug": "amelia-rivera",
  "legalName": "Amelia Rivera",
  "stageName": "Amelia R.",
  "dob": "2012-07-14",
  "isMinor": true,
  "guardianUserId": "u_999",
  "gender": "female",
  "demographics": ["European"],
  "eyeColor": "blue",
  "hairColor": "blonde",
  "heightCm": 152,
  "measurements": {"shoes": 36, "waist": 60},
  "accents": ["American"],
  "skills": ["gymnastics", "swimming"],
  "location": {"city": "Auckland", "country": "NZ", "lat": -36.85, "lng": 174.76},
  "status": "approved",
  "primaryPhotoId": "ph_abc",
  "updatedAt": {"_seconds": 0, "_nanoseconds": 0}
}
```

### 5.3 Indexing Plan

**firestore.indexes.json** examples:
- talent_profiles: (status ASC, updatedAt DESC)
- talent_profiles: (gender ASC, eyeColor ASC, hairColor ASC)
- talent_profiles: (location.city ASC, status ASC)

---

## 6) Security Rules (Blueprint)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function hasRole(r) { return request.auth.token[r] == true; }
    function isOwner(uid) { return request.auth.uid == uid; }

    match /users/{uid} {
      allow read: if isSignedIn() && (isOwner(uid) || hasRole('admin'));
      allow write: if hasRole('admin');
    }

    match /talent_profiles/{tid} {
      allow read: if hasRole('admin') || hasRole('agent') || (isSignedIn() && isOwner(resource.data.ownerUserId));
      allow create: if isSignedIn();
      allow update, delete: if hasRole('admin') || (isSignedIn() && isOwner(resource.data.ownerUserId));

      match /approvals/{aid} {
        allow read: if hasRole('admin') || hasRole('agent');
        allow create: if isOwner(get(/databases/$(database)/documents/talent_profiles/$(tid)).data.ownerUserId);
        allow update: if hasRole('admin') || hasRole('agent');
      }

      match /photos/{pid} {
        allow read: if true; // public headshots
        allow write: if hasRole('admin') || isOwner(get(/databases/$(database)/documents/talent_profiles/$(tid)).data.ownerUserId);
      }
    }

    // ... additional rules for campaigns, lightboxes, bookings, invoices, etc.
  }
}
```

---

## 7) Storage (Cloud Storage for Firebase)

**Paths:**
- /photos/{talentId}/{photoId}.jpg
- /campaigns/{campaignId}/docs/{filename}
- /pdfs/lightboxes/{lightboxId}/{timestamp}.pdf
- /pdfs/invoices/{invoiceId}.pdf
- /email_ingest/{messageId}/raw.eml

**Extensions:** Resize Images on /photos/** to generate w=320,640,1280 derivatives into /photos/_thumbs/...

---

## 8) Search with Algolia

**Index:** profiles (primary) with replicas: profiles_updated_desc, profiles_height_asc, etc.

**Index Record Shape:**
```json
{
  "objectID": "talentId",
  "name": "Amelia Rivera",
  "age": 13,
  "gender": "female",
  "demographics": ["European"],
  "eyeColor": "blue",
  "hairColor": "blonde",
  "heightCm": 152,
  "accents": ["American"],
  "skills": ["gymnastics"],
  "locationCity": "Auckland",
  "updatedAt": 1693881600,
  "primaryPhotoUrl": "https://...",
  "tokens": "18-21 european blue eyes american accent"
}
```

**Settings (algolia.json):**
```json
{
  "searchableAttributes": ["name", "unordered(tokens)", "skills", "accents", "demographics"],
  "attributesForFaceting": ["gender", "demographics", "eyeColor", "hairColor", "accents", "skills", "locationCity"],
  "customRanking": ["desc(updatedAt)"]
}
```

---

## 9) PDFs (Cloud Run + Playwright)

**Service:** /apps/pdf-service (Node 20 + playwright-aws-lambda)

**Endpoints:**
- POST /one-pager { lightboxId } | { talentIds:[], campaignId? } → returns storagePath
- POST /contact-sheet { lightboxId }
- POST /call-sheet { campaignId, date }
- POST /invoice { invoiceId }

**Pipeline:**
1. Agent requests export → create pdf_jobs/{jobId} (status: queued)
2. Cloud Function → Cloud Task → Cloud Run endpoint
3. Fetch Firestore data (Admin SDK) → render React templates → Playwright PDF
4. Upload to Storage → update job → notify user

---

## 10) Email Ingestion → Campaign Drafts

**Options:**
- **A:** Gmail API watcher (label "Casting Briefs")
- **B:** Mailgun/SendGrid inbound to HTTPS Function

**Parser:** Extract title, client, dates, roles, fees, attachments → campaigns/{id} draft (needsReview: true)

---

## 11) Headshot Booking & Concurrency

**Transaction Flow:**
1. Start Firestore transaction on slotId
2. Read booked/capacity; check if booked + partySize > capacity
3. Create booking + party docs; increment booked
4. Commit → send confirmation email

---

## 12) Availability & Auditions

- Availability requests create campaigns/{cid}/availabilities docs
- Talent responds via magic link → RBAC checks
- Slotting detects overlaps via range queries

---

## 13) Notifications (Email, Push, SMS)

- **Email:** Firebase Trigger Email extension
- **Push:** FCM with device tokens in users/{userId}/devices/{token}
- **SMS:** HTTPS Function → Twilio (rate-limited)

**Templates:** MJML/React Email in /packages/ui/emails

---

## 14) Frontend (Next.js PWA)

- **Routing:** App Router; protected routes via server components
- **State:** TanStack Query; optimistic updates
- **UI:** shadcn/ui + Tailwind; WCAG accessible
- **PWA:** Custom Workbox SW with strategies:
  - StaleWhileRevalidate for static assets
  - NetworkFirst for dynamic pages
  - Background Sync for uploads

---

## 15) API Contracts (Selected)

**Next.js Route Handlers:**
```
POST /api/auth/magic-link           Body:{email}
GET  /api/me                        → claims, linked talent ids
GET  /api/talent/search             Query:{q, facets}
POST /api/talent/:id/photos         Body:{uploadUrl?}
POST /api/talent/:id/edits          Body:{diff}
POST /api/approvals/:id/approve     Body:{comment}
POST /api/lightboxes                Body:{name,campaignId?,roleId?}
POST /api/lightboxes/:id/items      Body:{talentId}
GET  /api/lightboxes/:id/pdf        → enqueue job; returns jobId
POST /api/schedules                 Body:{...}
POST /api/bookings                  Body:{scheduleId,slotId,party:[talentId]}
POST /api/invoices                  Body:{campaignId, lines:[...]}
POST /api/invoices/:id/send         → Trigger Email
```

---

## 16) Observability & Ops

- **Logging:** pino JSON logs; cloud logging; request IDs
- **Errors:** Sentry DSN in web, Functions, Cloud Run
- **Metrics:** Custom log-based metrics (PDF latency, export success)
- **Alerts:** Uptime checks; error rate monitoring

---

## 17) Analytics (GA4 + BigQuery)

**Events:** lightbox_created, lightbox_shared, pdf_export_started/succeeded/failed, search_performed, booking_created, invoice_sent, availability_confirmed

**Enable:** Firestore→BigQuery extension for analytical queries

---

## 18) Testing Strategy

- **Unit:** Vitest for lib functions (chip parser, RBAC, mappers)
- **Integration:** Firestore Emulator tests for Rules and transactions
- **E2E:** Playwright for critical flows (signup, approve, search→lightbox→PDF, booking, invoice)
- **Load:** k6 against search & PDF endpoints
- **Visual:** Percy/Playwright snapshots for PDF templates

---

## 19) CI/CD (GitHub Actions + Firebase CLI)

- **PRs:** lint, typecheck, unit tests, emulator integration tests
- **Preview:** Firebase Hosting preview channels
- **Main:** Deploy Hosting, Functions, Rules & Indexes; build/deploy Cloud Run
- **Releases:** Semver tags; rollback plan with pinned revisions

---

## 20) Data Migration & Import

- **CSV Templates:** Cloud Function POST /admin/import/talent
- **Photo Bulk Upload:** Multi-part to Storage; map via CSV (talentId, photoPath, isPrimary)

---

## 21) Performance & Cost Guardrails

- **Images:** Max 8MB; auto-resize; serve derivatives
- **Pagination:** Search results; limit exports to 100/page
- **Budget:** SSR caching; Cloud Run min instances = 0; warm pools for peaks

---

## 22) Phase 2: Xero & Payments

- **Xero Integration:** Service account for Contacts, Invoices, Payments
- **Talent Payouts:** Stripe Connect (KYC, transfers) or bank file CSV + PDFs

---

## 23) Risks & Mitigations (Tech)

- **Chromium in Functions:** Use Cloud Run for PDFs
- **Algolia Sync Drift:** Nightly reconciliation cron
- **Rules Complexity:** Comprehensive emulator tests
- **PII in Logs:** Structured logs with field allowlist; redact content

---

## 24) Appendices

### 24.1 Firestore Composite Indexes

```json
{
  "indexes": [
    {
      "collectionGroup": "talent_profiles",
      "queryScope": "COLLECTION",
      "fields": [
        {"fieldPath": "status", "order": "ASCENDING"},
        {"fieldPath": "updatedAt", "order": "DESCENDING"}
      ]
    },
    {
      "collectionGroup": "lightboxes/items",
      "queryScope": "COLLECTION",
      "fields": [
        {"fieldPath": "lightboxId", "order": "ASCENDING"},
        {"fieldPath": "rank", "order": "ASCENDING"}
      ]
    }
  ]
}
```

### 24.2 Algolia Settings

```json
{
  "searchableAttributes": ["name", "unordered(tokens)", "skills", "accents", "demographics"],
  "attributesForFaceting": ["gender", "demographics", "eyeColor", "hairColor", "accents", "skills", "locationCity"],
  "customRanking": ["desc(updatedAt)"]
}
```

### 24.3 Environment Variables

```
ALGOLIA_APP_ID, ALGOLIA_ADMIN_KEY, ALGOLIA_INDEX_PROFILES
SENDGRID_API_KEY (or SMTP creds)
TWILIO_SID, TWILIO_TOKEN, TWILIO_NUMBER
SENTRY_DSN
XERO_CLIENT_ID, XERO_CLIENT_SECRET (Phase 2)
FIREBASE_PROJECT_ID, GCP_PROJECT_NUMBER
```

### 24.4 Example Cloud Task Payload

```json
{
  "jobId": "job_123",
  "kind": "one-pager",
  "lightboxId": "lb_456",
  "requestedBy": "u_789"
}
```

### 24.5 Workflows Sequence

```
Talent Edit → Firestore (approvals/pending)
  → Agent approves → Function writes version snapshot
  → Trigger: Algolia index update

Lightbox Export → create pdf_jobs → Cloud Task → Cloud Run
  → Generate → Storage → update job → notify

Email Ingest → HTTPS Function → Storage raw + parse → campaign draft
  → Agent review → start search & lightbox
```

---

## 25) Sign-off

- [ ] **Engineering Lead**
- [ ] **Product (Cam)**
- [ ] **Operations**
- [ ] **Accounts**

---

**Ready for Build:** This TDD provides the complete technical blueprint for implementing the Bubblegum Talent PWA with Firebase-first architecture. All components, data models, security rules, and integration points are specified for immediate development.

