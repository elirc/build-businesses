> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Architecture Critique

## Strongest Design Choices

1. The route entry is thin (`src/app/page.tsx:1-5`), which keeps routing separate from product logic.
2. Domain contracts live in one module (`src/lib/local-business.ts:1-108`), making the current schema easy to inspect.
3. Templates share a common shape (`src/lib/local-business.ts:94-108`) and support multiple local business types without branching the whole UI.
4. Totals are derived from source records (`src/components/LocalOperationsApp.tsx:227-252`) rather than stored separately.
5. Future modes are visible but separated from phase-one views (`src/components/LocalOperationsApp.tsx:291-300`, `src/components/LocalOperationsApp.tsx:1640-1759`).

## Confirmed Gaps

| Gap | Evidence | Impact | Priority |
| --- | --- | --- | --- |
| No tests | No test files and no test script in `package.json:5-10`. | Regressions are easy. | High |
| No runtime schema validation | Parsed JSON is cast at `src/components/LocalOperationsApp.tsx:161`. | Corrupted local data can shape-break UI. | High |
| No backend persistence | Only localStorage read/write at `src/components/LocalOperationsApp.tsx:150-165`, `src/components/LocalOperationsApp.tsx:219-223`. | Data is device/browser-bound. | Medium |
| Large component file | `LocalOperationsApp.tsx` spans app shell, feature views, and UI primitives (`src/components/LocalOperationsApp.tsx:201-1961`). | Harder review and testing as features grow. | Medium |
| No auth/permissions | No auth files/routes found. | Required before multi-user mode. | Medium |

## Hypotheses To Investigate

- Operation switching may surprise users because it rebuilds the ledger at `src/components/LocalOperationsApp.tsx:261-274`.
- Money handling may need minor units because `Number` conversion is used at `src/components/LocalOperationsApp.tsx:167-170`.
- Reminder recurrence will become complex once repeat labels need real behavior (`src/components/LocalOperationsApp.tsx:1411-1428`).

## Three-Month Ownership Plan

1. Add tests around pure helpers and critical flows.
   - Migration path: extract helpers from component where useful.
   - Test strategy: unit tests for `createInitialLedger`, `toNumber` replacement, totals, due reminders.
2. Add runtime validation and data versioning.
   - Migration path: `LedgerDataV1`, parser, localStorage migration.
   - Test strategy: invalid JSON, old schema, missing fields.
3. Split `LocalOperationsApp` into modules.
   - Migration path: move views one at a time, keep props unchanged.
   - Test strategy: lint/build after each move, add component tests later.
4. Prepare server persistence.
   - Migration path: define repository interface before selecting DB.
   - Test strategy: contract tests for create/read/update ledger.
5. Add auth/workspace isolation before phase-three features.
   - Migration path: workspace model, membership, server-side permission checks.
   - Test strategy: cross-workspace rejection and IDOR tests.

## Senior Kata

Write a one-page RFC for step 2. Include:

- Data version field.
- Parser strategy.
- User recovery flow.
- Tests.
- Rollback plan.

