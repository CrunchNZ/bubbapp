# Bubblegum Talent PWA — Product Requirements Document (PRD) v1.0

**Owner:** Cam Russell (Bubblegum)  
**Prepared by:** ChatGPT (assistant)  
**Date:** 5 Sep 2025 (Pacific/Auckland)  
**Document type:** Product Requirements (for build in Cursor)  
**Status:** In progress (updated)

---

## 1) Executive Summary

Bubblegum needs a mobile‑first PWA that manages talent profiles, casting campaigns, shortlists ("Lightboxes"), auditions & availability, headshot bookings, and billing/payouts. The system reduces manual email work, improves search & selection, and generates polished exports (PDFs) for casting agents. This PRD defines scope, users, flows, functional/non‑functional requirements, acceptance criteria, and phased delivery. Technical design will be a separate document.

---

## 2) Goals & Non‑Goals

### 2.1 Goals
- End‑to‑end workflow from talent signup → profile approval → search & lightboxes → auditions → shoot → invoicing & payouts.
- Advanced search with natural keyword chips + structured facets.
- Lightbox sharing and print‑perfect PDFs (1 page per talent; contact sheets; call sheets).
- Booking system for headshots with multi‑member (family) support.
- Email ingestion of casting briefs into Campaigns.
- Moderated updates: talent self‑edits require admin approval.
- RBAC with audit logs; privacy controls for minors.

### 2.2 Non‑Goals (for V1)
- Public browsing marketplace of talent (SEO site) — optional future phase.
- In‑app payments to talent (Stripe Connect) — plan for Phase 2.
- Full union contract management — out of scope; store notes only.
- Complex DAM/retouch workflows — basic photo upload/crop & album tagging only.

---

### 2.3 Platform Constraint: Firebase (host + services)
- **Hosting & SSR:** Firebase Hosting + Web Frameworks integration for Next.js (App Router). SSR via Cloud Functions (Gen 2) or Cloud Run behind Hosting.
- **Database:** Cloud Firestore (Native mode) as the primary data store. Composite indexes for facets; strict Security Rules + server-side Admin SDK for privileged ops.
- **Auth:** Firebase Authentication (Email link aka passwordless; optional TOTP 2FA via MFA). Use Custom Claims for RBAC (Admin/Agent/Accounts/Photographer/Talent/Casting).
- **Storage:** Cloud Storage for Firebase for headshots, portfolios, and generated PDFs (signed URLs).
- **Queues & Jobs:** Cloud Functions (Gen 2) + Cloud Tasks for background jobs; Cloud Scheduler + Pub/Sub for cron workflows.
- **Search:** Structured filters in Firestore; full‑text & keyword relevance via Firebase Extension: Search with Algolia (profiles index). (Similarity search can integrate later with Vertex AI or Algolia vectors.)
- **Email & SMS:** Firebase Extension: Trigger Email (with SendGrid/Mailgun/SMTP). SMS via Twilio from Cloud Functions.
- **Images:** Firebase Extension: Resize Images to auto‑generate responsive renditions; optional Cloud Vision for moderation/labels.
- **PDF Generation:** Headless Chromium (Playwright/Puppeteer) in Cloud Run (preferred) or Functions Gen 2; assets stored in Storage.
- **Push:** Firebase Cloud Messaging (FCM) for web push in the PWA.
- **Analytics & Data:** Google Analytics (GA4) + BigQuery Export; Extension: Firestore → BigQuery.
- **Security:** App Check for abuse protection; per‑env projects (dev/stage/prod); Emulator Suite for local dev; CI via Firebase CLI.

## 3) Users & Personas
- **Talent (T):** performer or guardian (if minor) maintaining profiles, confirming availability, booking headshots.
- **Guardian/Parent (G):** manages linked talent profiles from a single login; books family sessions.
- **Bubblegum Agent (A):** reads briefs, searches talent, builds lightboxes, manages auditions, communicates with talent/casting.
- **Accounts/Admin (AA):** invoices clients, records payments, calculates payouts, manages approvals & settings.
- **Photographer (P):** runs headshot days, checks in talent, uploads photos to profiles.
- **Casting Agent (External) (C):** views shared lightboxes, selects audition candidates, leaves notes.

---

## 4) Success Metrics (V1)
- ⬇️ 70% reduction in back‑and‑forth emails for headshots (baseline: manual booking emails per week).
- ⬆️ 50% faster shortlist creation (time from brief to lightbox).
- 95%+ of talent self‑service edits approved within 2 business days.
- 0 critical P1 incidents/month; 99.9% monthly availability.
- All lightbox & invoice PDFs render under 5s server time, 99% of the time.

---

## 5) Scope Overview (Epics)

1. Identity & Accounts (auth, guardians, RBAC)
2. Talent Profiles & Approvals (versions, media)
3. Search & Lightboxes (chips, facets, PDF exports)
4. Campaigns & Email Ingestion
5. Auditions, Availability & Scheduling
6. Headshot Bookings (Calendly‑like)
7. Notifications (email, push, SMS)
8. Billing: Invoices, Payments, Payouts
9. Admin, Settings, Analytics, Audit

---

## 6) Detailed Requirements & Acceptance Criteria

**Notation:** Each requirement is uniquely numbered (e.g., FR‑S.1). Gherkin scenarios follow key features for unambiguous acceptance.

### 6.1 Identity & Accounts (FR‑IA)

**FR‑IA.1** Users can sign up/in via email magic link.  
**FR‑IA.2** A user can own multiple Talent Profiles (guardian controls).  
**FR‑IA.3** Roles: Admin, Agent, Photographer, Accounts, Talent, Casting (external read‑only).  
**FR‑IA.4** Passwordless default; 2FA available for staff (Admin/Agent/Accounts).  
**FR‑IA.5** Row‑level security: talent/guardians can only access their profiles.  
**FR‑IA.6** Audit all role changes and logins.

**Acceptance (IA‑A1):**

```
Scenario: Guardian manages multiple talent profiles
  Given I sign up as a guardian via magic link
  And I create Talent profiles for two children
  When I open "My Family"
  Then I see both profiles and can navigate to each
  And I can add both to a single booking
```

### 6.2 Talent Profiles & Approvals (FR‑TP)

**FR‑TP.1** Profile fields: legal & stage name, DoB, gender, demographics/ethnicity, eye/hair color, height, weight, measurements (JSON: shoes, dress/clothing, waist, chest, etc), accents, languages, skills, experience/credits, union status, location (suburb/city, country), guardian contacts, notes, consent docs.  
**FR‑TP.2** Photos: primary headshot + gallery; mark primary; drag‑reorder; auto face‑safe crop; max file size & types.  
**FR‑TP.3** Talent self‑edits create a Pending Approval (diff); Admin can approve/reject with comments.  
**FR‑TP.4** Version history retained (approved snapshots).  
**FR‑TP.5** Family links display on profile with quick navigation and bulk "Add to lightbox".  
**FR‑TP.6** Media moderation: block unsupported or unsafe files; virus scan.

**Acceptance (TP‑A1):**

```
Scenario: Talent submits profile edits for approval
  Given a published profile exists
  When Talent updates height and uploads two new headshots
  Then an approval request is created with a diff summary
  And Admin receives a notification
  And upon approval the profile version increments and goes live
```

### 6.3 Search & Lightboxes (FR‑SL)

**FR‑SL.1** Single smart search bar converts space‑separated terms into removable chips on Enter (e.g., 18-21, European, blue eyes, American accent).  
**FR‑SL.2** Facets: age range, gender, ethnicity/demographics, eye/hair color, height range, measurements, skills, accents, languages, location radius, union, experience tags, last‑updated, availability on dates.  
**FR‑SL.3** Result grid: responsive Talent Cards (primary image, age, height, key tags, last updated). Quick‑add to lightbox.  
**FR‑SL.4** Save search; name + subscribe to new matches.  
**FR‑SL.5** Create Lightbox (per Campaign or standalone), rank order, per‑talent notes.  
**FR‑SL.6** Share lightbox via secure URL (optional password, expiry). Casting can select audition picks and leave notes.  
**FR‑SL.7** Export: Talent One‑Pager PDF (one page per talent) + Contact Sheet PDF (multi‑up grid). Both print‑ready (A4) with margins, header/footer, QR to full profile.  
**FR‑SL.8** PDF generation succeeds for lightboxes up to 100 talents under 10s server time.

**Acceptance (SL‑A1):**

```
Scenario: Build and export a lightbox
  Given I searched and added 12 profiles to "Role A Lightbox"
  When I click Export → One‑Pager PDF
  Then a PDF is generated with 12 pages, one per talent, in ranked order
  And each page shows name, age, key stats, 1–3 photos, and a QR link
```

### 6.4 Campaigns & Email Ingestion (FR‑CE)

**FR‑CE.1** Admin/Agent can create Campaigns manually with: title, client, production company, description, roles, fees, dates/times, locations, documents (attachments), script text.  
**FR‑CE.2** Optional inbox ingestion: messages to briefs@... (or Gmail label) auto‑create Campaign drafts with parsed fields and attach originals.  
**FR‑CE.3** Roles within Campaign: name, description, age min/max, gender, demographics, required skills/accents, location requirements, fees, notes.  
**FR‑CE.4** Change history & activity log on Campaign.

**Acceptance (CE‑A1):**

```
Scenario: Ingest brief email into a Campaign draft
  Given an email with attachments arrives at the briefs inbox
  When the system parses it
  Then a Campaign draft is created with title, dates, roles and attached files
  And it is flagged "Needs Review"
```

### 6.5 Auditions, Availability & Scheduling (FR‑AA)

**FR‑AA.1** Casting selects audition candidates from a shared lightbox or sends list via email; system updates Audition List per role.  
**FR‑AA.2** Bubblegum triggers availability requests (Audition, Callback, Wardrobe, Shoot) per date/time; talent respond Yes/No/Maybe.  
**FR‑AA.3** Agents can bulk‑assign audition slots; conflict detection with existing commitments.  
**FR‑AA.4** Generate Call Sheet PDF for selected dates.  
**FR‑AA.5** Track status per talent: invited → responded → confirmed → auditioned → result.

**Acceptance (AA‑A1):**

```
Scenario: Availability confirmation
  Given 8 talents were invited to audition on Oct 2
  When 6 confirm and 2 decline
  Then the dashboard shows 6 confirmed, 2 unavailable
  And I can assign 10‑minute slots automatically starting 9:00 AM with buffers
```

### 6.6 Headshot Bookings (FR‑HB)

**FR‑HB.1** Admin defines Schedules: location, slot length, capacity per slot, buffers, blackout dates, visibility (public/private).  
**FR‑HB.2** Booking page shows available slots in local time; once booked, slot capacity decrements; supports multi‑member (family) selection.  
**FR‑HB.3** Confirmations, reminders, reschedule/cancel (policy‑based), waitlist.  
**FR‑HB.4** Photographer view: daily roster, check‑in, upload photos to each attendee.

**Acceptance (HB‑A1):**

```
Scenario: Family booking with two linked profiles
  Given a schedule with 20‑minute slots and capacity 3
  When a guardian books 10:40 AM and adds two children
  Then the slot shows 2/3 capacity booked and appears unavailable once full
```

### 6.7 Notifications (FR‑NO)

**FR‑NO.1** Channels: Email (default), Push (PWA), optional SMS for time‑sensitive notices.  
**FR‑NO.2** Templated notifications: profile approval/decline, availability request, audition confirmation, booking reminders, invoice sent, payment received.  
**FR‑NO.3** All sends are logged with delivery status and errors.

### 6.8 Billing: Invoices, Payments, Payouts (FR‑BI)

**FR‑BI.1** Create invoices to clients per talent or consolidated per campaign; line items for day rates, usage, overtime, wardrobe, agency fee, etc.  
**FR‑BI.2** Taxes (GST) configurable; branded PDF with sequential numbers.  
**FR‑BI.3** Record payments (date, method, amount); allow partials & credits.  
**FR‑BI.4** Payouts to talent after payment receipt; compute agency fee; generate remittance advice PDF/Email.  
**FR‑BI.5** Export CSV ledger; Phase 2: Xero sync for invoices & payments.

**Acceptance (BI‑A1):**

```
Scenario: Invoice, payment and payout
  Given a campaign with two confirmed talents
  When Accounts creates a consolidated invoice and sends it
  And later records full payment
  Then payouts are calculated per talent net of agency fee
  And remittance PDFs are generated and sent
```

### 6.9 Admin, Settings, Analytics, Audit (FR‑AS)

**FR‑AS.1** Settings: branding (logo, colors), PDF templates, tax, invoice numbering, email templates, SMS sender, push keys.  
**FR‑AS.2** Analytics dashboard: talent count, new signups, profile freshness, campaign throughput, time‑to‑lightbox, invoice aging.  
**FR‑AS.3** Audit logs for sensitive actions (approvals, profile edits, billing).

---

## 7) UX Flows (High Level)

1. Talent Signup → create profile → upload photo → pending approval → publish.
2. Agent Search → chips + facets → review cards → add to Lightbox → share → export.
3. Campaign Intake → parse email → review roles → attach docs → start search.
4. Auditions → import casting picks → availability requests → slotting → call sheet.
5. Bookings → select slot → add family → confirm → reminders → photographer upload.
6. Billing → draft invoice → send → record payment → payouts.

---

## 8) Current State (As‑Built Summary)

- Auth & RBAC:
  - Custom claims roles with Cloud Functions: set/get roles; default seeding on signup.
  - Helper library in `packages/lib/src/rbac.ts` used by web app.
- Firestore Rules: hardened collections for `talent_profiles/*`, `lightboxes/*`, `campaigns/*`, `schedules/*/slots`, `bookings`, `invoices/lines`, `notifications`, `pdf_jobs`, `audit_logs`.
- Talent:
  - Schema defined in `packages/lib/src/talent.ts` (zod). Approvals flow with functions `approveTalent`, `rejectTalent`, `bulkApproveTalents`.
  - Photo triggers (created/updated/deleted) in Cloud Functions.
- Lightboxes:
  - Server function `getSharedLightbox` and client route `/l/[id]` for share view.
  - PDF export job queue for one‑pager and contact sheet.
- Campaigns:
  - Basic CRUD via `apps/web/lib/campaign-service.ts`; roles subcollection; availability requests + response setter; campaign detail UI.
- Bookings:
  - Schedules collection and booking creation via callable `createBookingSecure` with capacity check per slot string; basic check‑in flag; admin guard in UI.
- Notifications:
  - Triggers on availability created and booking created to enqueue emails using the `mail` collection; recipients from `settings/notifications` doc arrays.
- Billing:
  - Invoice list and detail UI at `/billing` and `/billing/[id]`.
  - Cloud Function to queue invoice PDF job; PDF generator supports invoice kind.

Gaps discovered:
- Invoice line items stored under `invoices/{id}/items` in web, but Rules + PDF expect `lines`. Results in writes being denied and PDF missing data.
- Invoice PDF lacks branding, tax, custom fields, and numbering.
- Bookings use free‑text `slot` field; no `schedules/{sid}/slots` docs generated; no “Today” view for photographers.
- Campaigns: no activity log UI; no availability export; no linking to lightboxes.
- Notifications: plain‑text emails; recipients not dynamic per campaign/schedule; no delivery log UI.

---

## 9) Implementation Plan (Next Steps)

### Phase 1 — Settings & Schema Hygiene
- Create `settings/billing` with: `companyName`, `logoPath`, `address` (multiline), `taxRate` (0..1), `nextInvoiceNumber` (int), `customFields` (map).
- Align invoice subcollection name: `lines` (not `items`). Update web and functions accordingly. Migrate existing docs manually (low volume) or via one‑off script.

### Phase 2 — Invoices Polish
- Edit/remove line items in UI; recalc totals.
- Branding + tax in PDF; render custom fields in header.
- Sequential invoice numbering on first finalize; uniqueness enforced.

### Phase 3 — Bookings
- Generate slots from schedule rules into `schedules/{sid}/slots/*`.
- Enforce booking selection from generated slots; capacity/atomic counters.
- Photographer “Today” view with quick filters.

### Phase 4 — Campaigns
- Activity log view per campaign; server‑only writers; filterable list.
- Availability export (CSV) with selected fields and filters.
- Link availability records to lightboxes and surface in flows.

### Phase 5 — Notifications
- HTML templates and variables; storage in settings.
- Dynamic recipients resolution: schedule → campaign → global.
- Delivery logging UI with status filters.

---

## 10) Engineering Tickets (with file pointers & AC)

1) Billing: Align invoice line items subcollection to `lines`
- Files: `apps/web/lib/billing-service.ts`, `apps/web/app/billing/[id]/page.tsx`, `functions/src/pdf.ts`, `firestore.rules`
- Changes:
  - Replace reads/writes from `invoices/{id}/items` → `invoices/{id}/lines`.
  - Ensure PDF generator reads `lines` and totals correctly.
  - Verify Rules already allow `invoices/{inv}/lines/*` (present).
- Acceptance:
  - Can add a line item in UI; appears immediately; no permission errors.
  - Exported invoice PDF includes all lines; subtotal/total match UI.

2) Billing: Edit and delete invoice line items
- Files: `apps/web/lib/billing-service.ts`, `apps/web/app/billing/[id]/page.tsx`
- Changes:
  - Add `updateInvoiceLine()` and `deleteInvoiceLine()` helpers.
  - UI controls to edit qty/price and delete a line; recompute totals client‑side.
- Acceptance:
  - Editing qty/price updates totals; persisted in Firestore.
  - Deleting a line removes it from UI and subsequent PDF exports.

3) Billing: Branding, tax, and custom fields in Invoice PDF
- Files: `functions/src/pdf.ts`, `settings/billing` doc
- Changes:
  - Read `settings/billing` for `companyName`, `logoPath`, `address`, `taxRate`, `customFields`.
  - Compute and display `Subtotal`, `Tax`, `Total` in PDF; draw company header/footer; include logo if available.
- Acceptance:
  - PDF shows company name/logo/address; tax applied per settings; custom fields displayed.

4) Billing: Sequential invoice numbering
- Files: `functions/src/index.ts` (new callable), UI finalize action
- Changes:
  - Callable `allocateInvoiceNumber(invoiceId)` performs transaction: increments `settings/billing.nextInvoiceNumber`, sets `invoices/{id}.number` and `numberKey` (zero‑padded string) if unset.
  - UI button “Finalize & Assign Number”; disabled once number exists.
- Acceptance:
  - First call assigns next number atomically; retries safe; duplicate prevention guaranteed.

5) Bookings: Generate slots and enforce selection from grid
- Files: `functions/src/booking.ts` (new callable `generateScheduleSlots`), `apps/web/lib/booking-service.ts`, UI grid page
- Changes:
  - Generate `{ start, end, date, capacity, reserved }` docs under `schedules/{sid}/slots/*` based on rules.
  - Update booking to validate slot doc exists and capacity remains; increment reserved in transaction.
- Acceptance:
  - Grid shows generated slots; bookings only succeed for available slots; capacity decrements consistently.

6) Bookings: Photographer “Today” view
- Files: `apps/web/app/bookings/today/page.tsx` (new), `apps/web/lib/booking-service.ts`
- Changes:
  - List today’s slots and bookings with quick filters (location, campaign, status); role‑guard for photographers.
- Acceptance:
  - Photographer can see their day view; fast filtering; respects RBAC.

7) Campaigns: Activity log view
- Files: `functions/src/audit.ts` (server writer), `apps/web/app/campaigns/[id]/activity/page.tsx` (new)
- Changes:
  - Standardize audit entries in `/audit_logs` with `{ actorId, action, targetType, targetId, metadata, ts }`.
  - UI tab to show logs for the campaign.
- Acceptance:
  - Actions appear in log with actor and timestamp; UI filters by action type.

8) Campaigns: Availability export and lightbox linking
- Files: `apps/web/app/campaigns/[id]/page.tsx`, `apps/web/lib/campaign-service.ts`
- Changes:
  - Export button to download CSV for `availabilities`; choose fields; respect filters.
  - Add `lightboxId` to availability; UI selector to attach.
- Acceptance:
  - CSV downloads with correct rows/columns; lightbox linkage persisted and visible.

9) Notifications: Templates, dynamic recipients, and delivery log UI
- Files: `functions/src/notifications.ts`, `apps/web/app/notifications/page.tsx` (new), `settings/notifications`
- Changes:
  - Support HTML templates with variables; resolve recipients schedule → campaign → global.
  - Persist delivery attempts with status/errors; UI to browse and filter.
- Acceptance:
  - Emails send with HTML; recipients vary by context; log shows success/failures with details.

---

## 11) Definition of Done (epic subset for this iteration)
- All invoice CRUD operations work under current Rules (no denials).
- Invoice PDF shows branding + tax; totals match UI.
- Slot generation and booking enforcement validated with emulator tests.
- Activity log view and availability export available in Campaigns.
- Notification triggers upgraded to HTML + dynamic recipients; delivery log visible.
*Wireframes will be defined in the Design Spec; this PRD focuses on behavior and outcomes.*

---

## 8) Content & PDF Specifications

### PDF One‑Pager (per talent):
- A4 portrait, 20mm margins, header: Bubblegum logo + Campaign + generation timestamp.
- Hero headshot (min 1200px short edge), optional 2–3 thumbnails.
- Name, age (auto‑calc), height, key measurements, eyes/hair, location, skills, accents, experience bullets (up to 6), contact/QR.
- Optional internal notes toggle (excluded by default in shared PDFs).

### Contact Sheet PDF:
Grid 12–24 per page, names + IDs, page numbers.

### Call Sheet PDF:
Date, venue, contact list, schedule table with timeslots, wardrobe notes, embedded map link/QR.

### Invoice PDF:
Legal entity details, NZBN, GST %, terms, line items, totals, payment info, remittance.

---

## 9) Privacy, Security, Compliance
- **NZ Privacy Act 2020:** consent for data collection; right to access/correct; retention & deletion policy surfaced in UI.
- **Minors:** guardian consent is mandatory; store consent artefacts; restrict external sharing to essentials.
- **PII protection:** encrypt in transit; restrict fields in lightbox links.
- **Audit:** log access to minors' profiles and exports.
- **Data retention defaults:** raw email ingest kept for 24 months unless linked to active Campaigns.

---

## 10) Non‑Functional Requirements (NFRs)
- **Performance:** p95 API < 300 ms for search/filter queries on datasets up to 50k profiles; PDF export ≤ 10s for 100‑profile lightboxes.
- **Availability:** 99.9% monthly; no single region dependency.
- **Scalability:** support 100k profiles, 1M photos; background queues for exports.
- **PWA:** installable; offline drafts for profile edits and queued uploads; push notifications.
- **Accessibility:** WCAG 2.1 AA for forms and controls.
- **Browser support:** Latest Chrome/Safari/Edge/iOS Safari; graceful degradation on Android WebView.

---

## 11) Dependencies & Integrations (Firebase‑first)
- **Firebase Hosting + Web Frameworks** for Next.js SSR (App Router).
- **Cloud Firestore** as source of truth; Security Rules enforced; Admin SDK for server ops.
- **Firebase Auth** with Email Link; Custom Claims for roles; optional MFA for staff.
- **Cloud Storage** for media & PDFs; signed URLs; public CDN for resized derivatives.
- **Cloud Functions (Gen 2)** for APIs/webhooks (email ingestion, Xero sync, PDF jobs, notifications).
- **Cloud Run** for heavy/long‑running jobs (Playwright PDF rendering).
- **Cloud Scheduler + Pub/Sub + Cloud Tasks** for cron and background processing.
- **Extensions:**
  - Trigger Email (templated emails).
  - Resize Images (thumbnails/renditions).
  - Search with Algolia (FTS over profiles).
  - Firestore to BigQuery (analytics).
- **Third‑party:** Xero (Phase 2 sync), Twilio (SMS), Algolia (search), Gmail API or Mailgun/SendGrid inbound webhooks (brief ingestion).

**Implementation Notes (non‑blocking to PRD):** If Firestore query limits affect complex facet combos, offload keyword relevance to Algolia and keep strict facets in Firestore; hydrate detail from Firestore after search hit.

## 12) Release Plan & Milestones

### MVP (target 6–10 weeks)
- Auth + RBAC + guardian linking
- Talent profiles + approvals + photo upload
- Search (chips + core facets) + Lightboxes + share + PDF One‑Pager & Contact Sheet
- Campaign CRUD (manual) + Audition availability requests
- Headshot booking (native) + family support
- Basic Invoices + PDFs + CSV ledger
- Notifications (email) + Audit log

### V1 (post‑MVP)
- Email ingestion parser with review queue
- Slotting & Call Sheet generator
- Payouts & remittances; Xero sync
- Push + SMS notifications
- Photographer day‑of flow & bulk photo import
- Similarity search (lookalikes)

---

## 13) Risks & Mitigations
- **Email parsing accuracy** → Human review queue; keep original email attached.
- **PDF performance at scale** → Headless Chromium with caching; queue & notify on completion.
- **PII leakage via shared links** → Minimal fields in shared views; expire links; optional passwords.
- **Guardian/talent confusion** → Clear onboarding; family dashboard tab; contextual help.
- **Invoice edge cases** → Line item templates; manual override; audit every change.

---

## 14) QA Strategy & Test Plan
- **Unit & API tests:** validations, RBAC checks, search query building.
- **E2E (Playwright):** critical flows (signup, approval, search→lightbox→export, booking, invoice lifecycle).
- **Accessibility checks:** aria labels, focus order, contrast, keyboard nav.
- **PDF visual tests:** snapshot compare key templates.
- **Load tests:** search and PDF export under concurrent users.

### Sample E2E (search/lightbox):

```
Feature: Search and Lightbox Export
  Scenario: Keyword chips and facet filters
    Given 5k profiles exist
    When Agent types "18-21 European blue eyes American accent" and hits Enter between terms
    And sets height 170-185 cm
    Then results update under 500 ms and show at least 20 matches
  Scenario: Export One-Pager
    Given a lightbox with 25 talents
    When I export as One-Pager
    Then I receive a 25-page A4 PDF under 10 seconds
```

---

## 15) Analytics & Reporting
- **KPIs:** time from brief to lightbox, approval turnaround, booking utilization, invoice aging, payment cycle time, talent profile freshness.
- **Export CSV** for all grids; admin dashboard with weekly trends.

---

## 16) Open Questions (for sign‑off)

1. Finalize brand kit (logo, color palette, fonts) for PDFs & PWA.
2. Confirm email ingestion method (dedicated inbox vs Gmail label).
3. Confirm accounting system (Xero) and tax specifics (GST % defaults, terms).
4. SMS provider preference & volume expectations.
5. Minimum photo requirements per talent (dimensions, count).
6. Data migration: source spreadsheets/CRM available?

---

## 17) Definition of Done (per Epic)
- Meets all FRs & Acceptance scenarios in this PRD.
- Design sign‑off on key screens and PDFs.
- QA pass on E2E + accessibility.
- Analytics events implemented for KPIs.
- Runbooks for backups, exports queue, and on‑call alerts.

---

## 18) Work Breakdown (for Cursor Agents)

Create tickets labeled by epic (IA/TP/SL/CE/AA/HB/NO/BI/AS) and platform (FB).

### Platform bootstrap (FB):
- **FB‑00:** Create Firebase projects (dev/stage/prod), enable Hosting, Firestore, Auth, Storage, Functions Gen 2, Scheduler, Pub/Sub, App Check; set up Emulator Suite.
- **FB‑01:** Configure Firebase Web Frameworks for Next.js SSR; CI via Firebase CLI; per‑env configs.
- **FB‑02:** Security Rules v1 (read/write matrices for roles); App Check tokens on web.
- **FB‑03:** Extensions: Trigger Email, Resize Images, Firestore→BigQuery (optional), Search with Algolia.

### Suggested initial product tickets:
1. **IA‑01:** Magic‑link auth (Firebase Auth Email Link) + role claims seeding (Admin SDK).
2. **TP‑01:** Talent model (Firestore) + CRUD + approval versions (subcollection) with Rules + Admin SDK.
3. **TP‑02:** Photo upload (Storage) with primary & reorder; hook Resize Images ext; Vision moderation (optional).
4. **SL‑01:** Search chips parser + Firestore facets; Algolia indexing via Cloud Functions.
5. **SL‑02:** Talent Card grid + add‑to‑lightbox (Firestore).
6. **SL‑03:** Lightbox share link (Hosting rewrites) + password/expiry (Firestore doc).
7. **SL‑04:** One‑Pager PDF export (Cloud Run + Storage) + signed download.
8. **HB‑01:** Schedules + slot generation (Firestore + Security Rules for capacity).
9. **HB‑02:** Booking flow + family add; transactional writes; ICS email via Trigger Email.
10. **BI‑01:** Invoice model (Firestore) + PDF template (Cloud Run).
11. **NO‑01:** Email notifications via Trigger Email; FCM push setup.
12. **AS‑01:** Audit log MVP (Cloud Functions onWrite triggers).

**Definition of Done:** unchanged (see §17).
