> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Runtime And Tooling Map

## Package Manager And Scripts

This repo uses npm. Verified scripts in `package.json:5-10`:

| Command | Purpose | Status |
| --- | --- | --- |
| `npm run dev` | Start Next.js dev server. | Verified earlier. |
| `npm run build` | Production build and type check through Next.js. | Verified earlier. |
| `npm run start` | Serve production build. | Inferred, not run. |
| `npm run lint` | ESLint with Next.js rules. | Verified earlier. |

## Runtime Boundaries

| Runtime | Present? | Anchors | Notes |
| --- | --- | --- | --- |
| Browser/client | Yes | `src/components/LocalOperationsApp.tsx:1`, `src/components/LocalOperationsApp.tsx:201-428` | `"use client"` puts this component in browser runtime. |
| Next.js server rendering | Minimal | `src/app/page.tsx:1-5`, `src/app/layout.tsx:20-33` | Server renders shell that includes client app. |
| API/server actions | No | No route handlers found. | Future persistence/auth will need this. |
| Database | No | No schema/migration files found. | LocalStorage is current persistence. |
| Worker/cron/queue | No | No worker files found. | Reminder repeat is descriptive only. |

## TypeScript And Build

- Strict TypeScript is enabled at `tsconfig.json:7`.
- App alias `@/*` maps to `./src/*` at `tsconfig.json:21-23`.
- Next.js plugin is configured at `tsconfig.json:16-20`.
- ESLint uses Next core web vitals and TypeScript presets at `eslint.config.mjs:5-7`.

## Environment Variables And Secrets

No `.env.example` or environment variable reads were found. There are no secrets in the app today. Future auth/database work should add documented env names and server-only access patterns.

## Verification Notes

- Inspected `package.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, and `postcss.config.mjs`.
- No Docker, devcontainer, CI, codegen, migrations, or env example found.

