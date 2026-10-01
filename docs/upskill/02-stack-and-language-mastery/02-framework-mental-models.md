> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Framework Mental Models

## Next.js App Router

Concept: the `app` directory maps files to routes and layouts. The route `/` is implemented by `src/app/page.tsx:1-5`; the shared HTML shell is `src/app/layout.tsx:20-33`.

Why it matters: route files should stay thin when the actual product is a reusable component. This repo follows that by rendering `LocalOperationsApp` from `page.tsx`.

Failure modes:

- Putting all product logic in `page.tsx` makes routing and feature logic harder to separate.
- Adding server-only code to a client component breaks runtime boundaries.

Drill: Explain why `src/app/page.tsx:1-5` is intentionally small.

## React Client State

Concept: state is colocated in `LocalOperationsApp` and passed down to view components. The top-level state appears at `src/components/LocalOperationsApp.tsx:201-206`.

Why it matters: small apps can move quickly with local state. As features grow, large components become harder to test and reason about.

Real examples:

- Active view routing: `src/components/LocalOperationsApp.tsx:291-330`
- Money view receives `ledger`, `setLedger`, and `template` at `src/components/LocalOperationsApp.tsx:842-850`
- Inventory view receives `ledger` and `setLedger` at `src/components/LocalOperationsApp.tsx:1052-1058`

Failure modes:

- Prop drilling grows as views become deeper.
- All writes can mutate the same large ledger object.
- Large client bundles can grow if everything stays in one component.

Drill: Draw the state ownership tree from `LocalOperationsApp` to `MoneyView`.

## React Effects

Concept: effects synchronize React state with external systems. Here the external system is browser storage.

Anchors:

- Hydrate from storage: `src/components/LocalOperationsApp.tsx:208-217`
- Persist to storage: `src/components/LocalOperationsApp.tsx:219-223`

Failure modes:

- Infinite loops if effect dependencies are wrong.
- Data loss if writes happen before reads.

## Derived Data With `useMemo`

Concept: derived data should not be stored if it can be computed from source data. Totals are computed at `src/components/LocalOperationsApp.tsx:227-252`.

Why it matters: storing both transactions and totals can create consistency bugs.

Failure modes:

- Recomputing over huge arrays can become slow.
- Derived logic can hide business rules if not tested.

Drill: Identify every UI section that depends on `totals`.

## Tailwind Styling

Concept: Tailwind classes are inline utility contracts. Global tokens are minimal at `src/app/globals.css:1-38`.

Why it matters: styling is close to markup, so component boundaries and consistent helper components matter.

Sharp edge: long class strings in `LocalOperationsApp` make some UI changes noisy. Shared primitives such as `Panel`, `Field`, and `MetricCard` at `src/components/LocalOperationsApp.tsx:1761-1961` reduce repetition.

