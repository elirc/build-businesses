> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Writing Tests Here

No test runner is installed yet. A pragmatic path would be Vitest plus React Testing Library.

## Suggested Setup Commands

Inferred, not run:

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

Add a `test` script to `package.json`.

## Test Recipes

1. Happy path: `createInitialLedger("rice_mill")` returns rice mill profile and seeded stock (`src/lib/local-business.ts:200-280`, `src/lib/local-business.ts:480-533`).
2. Validation failure: blank money description does not append (`src/components/LocalOperationsApp.tsx:865-868`).
3. Permission failure: not applicable yet; add when auth exists.
4. Cross-resource rejection: future test for log asset IDs after referential policy is defined (`src/components/LocalOperationsApp.tsx:813-815`).
5. Async side effect: localStorage parse fallback (`src/components/LocalOperationsApp.tsx:150-165`).
6. Cache/query invalidation: not applicable yet; no remote cache.
7. Migration/schema behavior: future versioned parser test.
8. UI state: clicking "Use 1" changes quantity and appends movement (`src/components/LocalOperationsApp.tsx:1088-1111`).

## Suggested Checks

Verified existing:

```bash
npm run lint
npm run build
```

Inferred after test setup:

```bash
npm run test
npm run test -- LocalOperationsApp
```

