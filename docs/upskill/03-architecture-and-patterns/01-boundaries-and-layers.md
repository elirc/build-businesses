> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Boundaries And Layers

## Current Layers

| Layer | Owns | Must not own | Anchors |
| --- | --- | --- | --- |
| Route | Selecting page component. | Domain writes. | `src/app/page.tsx:1-5` |
| Root layout | Metadata, root HTML, fonts. | Product state. | `src/app/layout.tsx:15-33` |
| Domain/types | Data shape and templates. | React state or browser APIs. | `src/lib/local-business.ts:1-533` |
| App shell | State, persistence, view selection. | Deep business-specific templates. | `src/components/LocalOperationsApp.tsx:201-428` |
| View components | Forms and rendering for each feature. | Global persistence policy. | `src/components/LocalOperationsApp.tsx:707-1638` |
| Shared UI helpers | Reusable panel/field/card rendering. | Domain rules. | `src/components/LocalOperationsApp.tsx:1761-1961` |

## Good Boundaries

- `page.tsx` stays thin at `src/app/page.tsx:1-5`.
- Domain types are isolated from JSX at `src/lib/local-business.ts:1-108`.
- Seed data is centralized through `createInitialLedger` at `src/lib/local-business.ts:480-533`.

## Boundary Leaks

Possible risks, not confirmed bugs:

- `LocalOperationsApp.tsx` combines app shell, all feature views, and UI primitives in one large file (`src/components/LocalOperationsApp.tsx:201-1961`). This is acceptable for a prototype but will slow review as phase two grows.
- Persistence shape is implicit in TypeScript types plus localStorage write, not in a runtime schema (`src/components/LocalOperationsApp.tsx:150-165`).
- Future mode shell stores mode in the same profile used by phase-one data (`src/components/LocalOperationsApp.tsx:276-282`) even though future flows are not real yet.

## Drill

Choose `MoneyView`. Mark each line group as UI, validation, domain write, or presentation using `src/components/LocalOperationsApp.tsx:842-1050`.

Self-grade:

- Basic: can separate view from route.
- Solid: can identify data ownership.
- Strong: can propose a module split with low migration risk.

