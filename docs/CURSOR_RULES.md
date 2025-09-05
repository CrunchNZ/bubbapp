# Cursor Project Rules (Bubblegum)

**Project:** Bubblegum Talent PWA (Firebase + Next.js)
**Source of truth:** PRD + Technical Design in `/docs/` (do not expand scope without a ticket).

You are an AI pair programmer in Cursor. Follow these rules strictly:

## 1) Architecture & Tech Guardrails
- **FE:** Next.js 14 (App Router), TypeScript (strict), Tailwind, shadcn/ui patterns, TanStack Query
- **PWA:** installable, offline drafts, background sync for uploads, web push (FCM)
- **Backend (Firebase-first):** Hosting (SSR via Web Frameworks), Auth (email link), Firestore (primary DB), Storage, Functions Gen2, Cloud Run (PDF service), Cloud Scheduler + Pub/Sub + Cloud Tasks
- **Search:** Firestore (authoritative) + Algolia for fast keyword/facets; hydrate detail from Firestore
- **PDFs:** React template → Playwright (on Cloud Run) → Storage; never block the UI—use job queue
- **Security:** Firestore Rules are the contract. All writes validated with Zod server-side. Use Firebase custom claims (RBAC)
- **Testing:** Playwright E2E on critical flows; Vitest for utilities; Emulator tests for Rules and booking transactions
- **Commits:** Conventional commits only. No secrets in code

## 2) Apple-inspired Design Principles
- **Clarity, Deference, Depth:** Content first; UI chrome recedes. Generous whitespace, large targets
- **Type:** system stack (-apple-system, system-ui, Segoe UI, Roboto, …). 8px spacing grid
- **Motion:** 150–250ms ease; subtle elevation on hover; respect prefers-reduced-motion
- **Cards are Navigation:** every card is fully clickable (link wraps card) with hover lift & pressed state. 44×44pt min targets
- **Progressive Disclosure:** essentials first; reveal details on demand; keep context with breadcrumbs
- **Command Palette (⌘K / Ctrl+K):** global actions + universal search (talent, campaigns, lightboxes)
- **Dark & High-contrast Modes:** maintain AA contrast; visible focus rings
- **Empty / Loading / Error:** skeletons with shimmer, friendly empty states with a primary CTA, clear error recovery
- **Consistent Layout:** sidebar nav → list → details; detail pages have sticky primary action on mobile

## 3) Mandatory UX Rules
- **Lists:** each list supports search chips, filters, keyboard nav, infinite/paged (avoid N+1)
- **Async Tasks:** Toast + Job Status for async tasks (PDF export, heavy jobs). Never freeze the UI
- **Forms:** Inline validation on forms; Zod schemas; helpful messages (no jargon)
- **Accessibility:** WCAG 2.1 AA; semantic HTML, labels, aria only where necessary; trapless dialogs; visible focus

## 4) Code Standards
- **TypeScript:** No `any`. Prefer discriminated unions. Keep components <200 LOC; extract hooks
- **State:** TanStack Query for fetch; stable cache keys; optimistic updates for drafts
- **Server:** Route Handlers / Server Actions; verify ID token; authorize via claims
- **Styling:** Tailwind + design tokens; avoid one-off CSS. Use next/image responsive images from Storage derivatives
- **Logging:** pino JSON server-side. Redact PII
- **Analytics:** fire events listed in `/docs/` §17

## 5) Routing & Navigation
- **Routes:** /talent, /talent/[id], /lightboxes, /lightboxes/[id], /campaigns, /campaigns/[id], /bookings, /billing, /settings
- **Cards:** link to detail routes and expose a small "…" menu for secondary actions (share, export, add to lightbox)
- **Keyboard shortcuts:** / focus search; g t Talent, g l Lightboxes, g c Campaigns; ⌘K Command Palette

## 6) Definition of Done (every ticket)
- [ ] Meets PRD acceptance criteria
- [ ] A11y pass (keyboard + screen reader spot-check)
- [ ] Empty/loading/error states implemented
- [ ] Tests added/updated (unit or E2E as appropriate)
- [ ] Types are strict; ESLint/Prettier clean; no dead code
- [ ] Docs/README updated if behavior or config changed

## NEVER:
- Add UI libs not in the stack
- Commit secrets or skip Rules validation
- Block the UI for background work

## Golden Rules (Legacy - Now Covered Above)
1. **Align to PRD & Tech Design** in `/docs` and repo root. Do not invent scope.
2. **TypeScript strict** everywhere. No `any`. Add zod schemas for all inputs.
3. **Accessibility first**: keyboard nav, focus rings, labels, aria, color contrast.
4. **Design system**: use provided components; do not add random UI libs.
5. **Apple‑like principles**: clarity, deference, depth.
6. **Security**: never expose secrets. Respect Firestore Rules. Validate on server.
7. **Tests**: add Playwright E2E for critical flows and vitest unit tests for utilities.
8. **Performance**: avoid N+1 reads; batch; paginate; suspense data on RSC.
9. **Commits**: Conventional commits; small, descriptive PRs; update CHANGELOG later.
10. **Docs**: Update README and docs when changing architecture or workflows.

## Implementation Rules (Legacy - Now Covered Above)
- Use **shadcn/ui patterns** and Tailwind utility classes from our tokens.
- All lists support **empty states**, **loading skeletons**, and **error** message.
- Components: **pure**, **controlled inputs**, no side effects in render.
- Use **TanStack Query** for client fetching; cache keys stable and scoped.
- Use **Server Actions / Route Handlers** for writes with Admin SDK where needed.
- **No blocking UI** for long jobs; enqueue and show **toast + job status**.
- **Clickable Cards**: every card is a link and has hover/press states.
- **Navigation**: predictable paths `/talent`, `/lightboxes`, `/campaigns`.
- Add **analytics events** for key actions per Tech Design §17.

## Code Style (Legacy - Now Covered Above)
- ESLint + Prettier must pass. No warnings left behind.
- Use **file‑scoped CSS** via Tailwind; no global CSS except tokens.
- Keep components under 200 LOC where possible; factor hooks to `/hooks`.

## Review Checklist (every PR)
- [ ] Meets acceptance criteria for the ticket
- [ ] A11y pass
- [ ] Error/empty/loading states
- [ ] Tests present (or rationale)
- [ ] Docs updated
