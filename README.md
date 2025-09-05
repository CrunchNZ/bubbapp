# Bubblegum Talent PWA — Starter Monorepo (Firebase + Next.js)

This is a production‑grade starter aligned with the PRD and Technical Design.

## Stack
- **Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui style**
- **Firebase**: Hosting, Auth, Firestore, Storage, Functions Gen2
- **Cloud Run**: PDF service stub
- **Turborepo** + pnpm workspaces
- **ESLint + Prettier + Husky + lint‑staged + Commitlint**
- **PWA** manifest + SW scaffold

## Quick Start
1) **Prereqs**: Node 20+, pnpm, Firebase CLI: `npm i -g pnpm firebase-tools`
2) **Install**: `pnpm install`
3) **Set Firebase projects** (dev/stage/prod) in `.firebaserc` or run `firebase use` later.
4) **Emulators**: in one terminal `pnpm dev:emulators`; in another `pnpm dev:web`
5) **Web dev**: `pnpm dev:web` → http://localhost:3000
6) **Functions**: `pnpm dev:functions` (runs with emulators)
7) **PDF service (local)**: `pnpm dev:pdf`

## Deploy
- **Preview deploy (Web)**: `firebase hosting:channel:deploy pr-123 -P dev`
- **Prod deploy (all)**: `pnpm deploy` (web + functions + firestore rules/indexes). Cloud Run deploy TBD (see apps/pdf-service/README).

## Configure
- **Environment Variables**: Create `apps/web/.env.local` with:
  ```
  NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
  NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
  NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
  ```
- Set project aliases in `.firebaserc` to your Firebase project ids.
- Configure rules/indexes with: `firebase deploy --only firestore:rules,firestore:indexes`

See `docs/` for design principles and Cursor rules.
