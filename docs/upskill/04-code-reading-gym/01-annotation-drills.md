> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Annotation Drills

For each drill, annotate inputs, outputs, dependencies, invariants, side effects, and failure modes.

## Drill 1: Domain Union Types

Excerpt: `src/lib/local-business.ts:1-13`

Questions:

- Which strings are valid product modes?
- Which unions are likely to grow?
- Which casts in the UI depend on these unions?

Self-grade:

- Basic: names unions.
- Solid: connects unions to UI choices.
- Strong: identifies runtime validation gap.

## Drill 2: Ledger Contract

Excerpt: `src/lib/local-business.ts:84-92`

Questions:

- Which arrays are source-of-truth?
- Which relationships are represented by IDs?
- What would break if one array became optional?

## Drill 3: Operation Template

Excerpt: `src/lib/local-business.ts:94-108` and one template from `src/lib/local-business.ts:118-199`

Questions:

- What must every operation provide?
- Which fields are user-facing labels?
- Which fields become initial records?

## Drill 4: Initial Ledger Factory

Excerpt: `src/lib/local-business.ts:480-533`

Questions:

- Which values are copied from the template?
- Which IDs are deterministic?
- What assumptions does this make about template completeness?

## Drill 5: Storage Hydration

Excerpt: `src/components/LocalOperationsApp.tsx:150-165` and `src/components/LocalOperationsApp.tsx:208-223`

Questions:

- Why is `typeof window` checked?
- What happens on bad JSON?
- What could still go wrong?

## Drill 6: Derived Totals

Excerpt: `src/components/LocalOperationsApp.tsx:227-252`

Questions:

- Which records feed each total?
- What is the invariant between income, expenses, and profit?
- How would unpaid transactions affect accounting if rules changed?

## Drill 7: Money Save Path

Excerpt: `src/components/LocalOperationsApp.tsx:851-896`

Questions:

- What validates input?
- What converts strings to domain data?
- What should be tested before accepting a change here?

## Drill 8: Inventory Adjustment

Excerpt: `src/components/LocalOperationsApp.tsx:1088-1111`

Questions:

- Which two arrays change?
- How is negative stock prevented?
- Why would this need a transaction in a server/database version?

## Drill 9: Future Mode Shell

Excerpt: `src/components/LocalOperationsApp.tsx:1640-1759`

Questions:

- What is real functionality versus roadmap preview?
- How does selected flow state work?
- What should become typed config if this grows?

## Drill 10: Shared UI Primitives

Excerpt: `src/components/LocalOperationsApp.tsx:1761-1961`

Questions:

- Which props are behavioral?
- Which props are presentation-only?
- How could over-abstraction hurt readability?

