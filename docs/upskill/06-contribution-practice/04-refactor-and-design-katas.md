> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Refactor And Design Katas

## Kata 1: Identify A Boundary Leak

Find one place where UI, validation, and persistence are too close together. Start with `MoneyView` at `src/components/LocalOperationsApp.tsx:842-1050`.

Self-grade: strong answer names what to extract and why not to over-extract.

## Kata 2: Propose An Outbox Change

Design an outbox for future server-side reminder notifications. Current reminders are local only at `src/components/LocalOperationsApp.tsx:1397-1529`.

Self-grade: strong answer includes idempotency and retry visibility.

## Kata 3: Split A Large Module

Propose a PR sequence to split `src/components/LocalOperationsApp.tsx:201-1961`.

Self-grade: strong answer moves one feature per PR and preserves behavior.

## Kata 4: Improve Type Safety

Replace unsafe parsed JSON casting at `src/components/LocalOperationsApp.tsx:161` with a runtime parser design.

Self-grade: strong answer handles old versions and unknown extra fields.

## Kata 5: Design A Migration

Add `completedAt` to reminders defined at `src/lib/local-business.ts:75-82`.

Self-grade: strong answer handles old localStorage records.

## Kata 6: Reduce N+1

Plan a future server version of linked asset lookup currently done at `src/components/LocalOperationsApp.tsx:813-815`.

Self-grade: strong answer batches by IDs and scopes by workspace.

## Kata 7: Write An RFC

Write an RFC for durable persistence. Include risks from `docs/upskill/08-reference/risk-register.md`.

## Kata 8: Review A Flawed PR

Use [04-code-reading-gym/04-review-katas.md](../04-code-reading-gym/04-review-katas.md). Write blocking, important, and optional comments.

