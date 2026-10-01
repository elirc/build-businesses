> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Testing Strategy

## Current Test Layers

| Layer | Present? | Evidence |
| --- | --- | --- |
| Type check/build | Yes | `npm run build` in `package.json:7`. |
| Lint | Yes | `npm run lint` in `package.json:9`. |
| Unit tests | No | No test files or test script found. |
| Component tests | No | No test tooling found. |
| E2E tests | No | No Playwright/Cypress config found. |
| Contract tests | No | No API/schema layer yet. |

## What To Test First

1. `createInitialLedger` at `src/lib/local-business.ts:480-533`.
2. Template completeness at `src/lib/local-business.ts:118-471`.
3. Totals derivation at `src/components/LocalOperationsApp.tsx:227-252` after extracting to a helper.
4. Due reminder logic at `src/components/LocalOperationsApp.tsx:184-189`.
5. Inventory adjustment behavior at `src/components/LocalOperationsApp.tsx:1088-1111`.

## What Not To Test First

- Tailwind class names unless they encode behavior.
- Next.js framework behavior.
- Exact sample data values unless they are product requirements.

## Fixtures And Builders

Future tests should use a `makeLedger` builder based on `LedgerData` from `src/lib/local-business.ts:84-92`. Builders prevent every test from copying a large object.

## Flake Prevention

- Inject dates instead of calling `new Date()` directly in testable helpers.
- Avoid randomness in tests; `uid` at `src/components/LocalOperationsApp.tsx:147-148` should be wrapped or mocked.
- Keep localStorage tests isolated by clearing the key from `src/components/LocalOperationsApp.tsx:117`.

