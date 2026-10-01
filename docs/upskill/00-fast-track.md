> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Weekend Fast Track

## Install, Run, Check

Verified commands from `package.json:5-10`:

```bash
npm install
npm run dev
npm run lint
npm run build
```

Open `http://localhost:3000` after `npm run dev`. The README also points to this local URL at `README.md:5-17`.

No test command exists yet in `package.json:5-10`. Treat test-related docs as planned guidance until a test runner is added.

## First 10 Files To Open

1. `README.md:1-36` - starter project notes; notice it still says the default Next.js text.
2. `package.json:5-25` - scripts and dependency surface.
3. `src/app/page.tsx:1-5` - route entry point.
4. `src/app/layout.tsx:15-33` - metadata, fonts, and root shell.
5. `src/app/globals.css:1-38` - Tailwind import and global tokens.
6. `src/lib/local-business.ts:1-108` - domain types and contracts.
7. `src/lib/local-business.ts:118-471` - operation templates.
8. `src/lib/local-business.ts:480-533` - initial ledger factory.
9. `src/components/LocalOperationsApp.tsx:201-330` - app state and view routing.
10. `src/components/LocalOperationsApp.tsx:842-1050` - money entry flow.

## Trace Two Flows

### Flow 1: Add Money Record

Open `src/components/LocalOperationsApp.tsx:851-896`. Predict what happens if `amount` is `"abc"` or the description is blank. Then inspect `toNumber` at `src/components/LocalOperationsApp.tsx:167-170`.

### Flow 2: Change Operation Template

Open `src/components/LocalOperationsApp.tsx:261-274` and `src/lib/local-business.ts:480-533`. Notice that changing operation creates a fresh ledger and preserves owner/location/currency only.

## One Small Safe Change

Add a new transaction category to one template in `src/lib/local-business.ts:126-129` or `src/lib/local-business.ts:207-210`. This is low blast radius because categories are template strings read by selects in `src/components/LocalOperationsApp.tsx:942-951`.

## One Check To Run

Run:

```bash
npm run lint
npm run build
```

## Teach-Back Exercise

Explain in five sentences:

1. Where the domain model lives.
2. Where app state lives.
3. How data persists.
4. What is not implemented yet.
5. One risk in the current persistence design.

## What This Fast Path Does Not Cover

It does not cover database persistence, auth, API design, CI, production observability, or automated tests because those layers are not present in this repo yet.

## Verification Notes

- Inspected `package.json`, `README.md`, `src/app/*`, `src/lib/local-business.ts`, and `src/components/LocalOperationsApp.tsx`.
- Previously verified `npm run lint` and `npm run build` passed after the app implementation.
- No test files or CI workflows found in the file inventory.

