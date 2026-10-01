> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# System Map

## Repo Shape

This is a single Next.js app. There are no workspace packages, backend services, workers, database migrations, or shared SDK packages in the current file inventory.

```text
buildbusinesses/
  src/
    app/
      page.tsx          # route entry
      layout.tsx        # metadata and root HTML
      globals.css       # Tailwind and global styles
    components/
      LocalOperationsApp.tsx # client app, state, forms, views
    lib/
      local-business.ts # domain types, templates, seed ledger
  public/               # starter static assets
  package.json          # npm scripts and dependencies
```

## Ownership Map

| Area | Owner | Anchors | Notes |
| --- | --- | --- | --- |
| Route entry | Next.js App Router | `src/app/page.tsx:1-5` | Renders one client component. |
| Root shell | Next.js layout | `src/app/layout.tsx:15-33` | Metadata, fonts, body class. |
| Domain model | TypeScript module | `src/lib/local-business.ts:1-108` | Types are the main internal contract. |
| Templates | TypeScript data | `src/lib/local-business.ts:118-471` | Five operation templates. |
| App state | React client component | `src/components/LocalOperationsApp.tsx:201-330` | `ledger`, active view, mode, nav. |
| Persistence | Browser localStorage | `src/components/LocalOperationsApp.tsx:150-165`, `src/components/LocalOperationsApp.tsx:219-223` | No schema validation of saved data yet. |
| UI flows | React subcomponents | `src/components/LocalOperationsApp.tsx:707-1638` | Daily, money, inventory, assets, reminders, reports. |
| Future modes | UI shell | `src/components/LocalOperationsApp.tsx:1640-1759` | Clickable but not real feature layers yet. |

## Public Interfaces And Internals

Public to the browser:

- Route `/`, provided by `src/app/page.tsx:1-5`.
- Browser `localStorage` key `local-operation-ledger-v1` at `src/components/LocalOperationsApp.tsx:117`.

Private internals:

- `OperationType`, `LedgerData`, and related TypeScript types at `src/lib/local-business.ts:1-108`.
- Helper functions such as `toNumber`, `formatMoney`, and `isDueSoon` at `src/components/LocalOperationsApp.tsx:167-189`.

Planned but not implemented:

- Auth, authorization, server APIs, database persistence, background jobs, CI, test runner, telemetry.

## Mermaid Overview

```mermaid
flowchart TD
  Browser["Browser user"] --> Page["src/app/page.tsx"]
  Page --> App["LocalOperationsApp client component"]
  App --> Domain["local-business.ts types/templates"]
  App --> LocalStorage["window.localStorage"]
  App --> Views["Dashboard / Daily / Money / Inventory / Assets / Reminders / Reports"]
  Views --> App
```

## Verification Notes

- Ran file inventory with `rg --files`.
- Inspected `package.json`, `src/app/*`, `src/components/LocalOperationsApp.tsx`, and `src/lib/local-business.ts`.
- No `api`, `pages/api`, `server`, `prisma`, `drizzle`, `supabase`, `.github/workflows`, or test directories found.

