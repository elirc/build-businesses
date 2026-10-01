> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Learning Rubrics

## Junior

Observable behaviors:

- Can run `npm run dev`, `npm run lint`, `npm run build`.
- Can explain `LedgerData` at `src/lib/local-business.ts:84-92`.
- Can trace one form submit to state update.
- Can make a small template or UI copy change without unrelated refactors.

Self-check:

- [ ] I can name the main files.
- [ ] I can explain localStorage persistence.
- [ ] I can identify missing tests.

## Mid-Level

Observable behaviors:

- Can design a small cross-view feature.
- Can identify validation and data migration implications.
- Can write or propose useful tests.
- Can review a PR for correctness, maintainability, and product risk.

Self-check:

- [ ] I can trace money, inventory, reminder, and template flows.
- [ ] I can explain why runtime validation matters.
- [ ] I can split a refactor from a behavior change.

## Senior

Observable behaviors:

- Can critique architecture with evidence.
- Can propose migration and rollback plans.
- Can reason about auth, persistence, performance, and reliability before implementation.
- Can teach juniors using concrete anchors.

Self-check:

- [ ] I can identify confirmed risks versus hypotheses.
- [ ] I can write an RFC for durable persistence.
- [ ] I can reduce blast radius across PR sequence planning.

