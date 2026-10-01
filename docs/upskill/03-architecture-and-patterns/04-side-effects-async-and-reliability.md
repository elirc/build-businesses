> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Side Effects, Async, And Reliability

## Current Side Effects

| Side effect | Anchor | Reliability notes |
| --- | --- | --- |
| Read browser storage | `src/components/LocalOperationsApp.tsx:150-165` | Fallback on parse failure. |
| Write browser storage | `src/components/LocalOperationsApp.tsx:219-223` | No try/catch for quota/private mode failures. |
| Generate IDs | `src/components/LocalOperationsApp.tsx:147-148` | Random/time IDs are fine locally but not durable distributed IDs. |

No emails, webhooks, queues, jobs, external APIs, file uploads, caches, or server writes exist today.

## Reliability Concepts

### Idempotency

Idempotency means repeating an operation produces the same final result. `adjustStock(item, 1)` at `src/components/LocalOperationsApp.tsx:1088-1111` is not idempotent; every click increments stock.

Use idempotency when adding future retries for server writes, reminders, or imports.

### Retries

No retry logic exists. When server persistence is added, retries must avoid duplicate transactions or stock movements.

### Outbox Pattern

Not needed today. A future outbox could queue notifications or exports after a ledger write commits.

### Backpressure And Timeouts

Not relevant yet because there are no network calls. Future APIs should set request timeouts and loading/error states.

## Risky Places To Watch

- localStorage write without error handling: `src/components/LocalOperationsApp.tsx:219-223`.
- Non-validated parsed JSON: `src/components/LocalOperationsApp.tsx:161`.
- Stock movement and quantity update in same local state closure: `src/components/LocalOperationsApp.tsx:1088-1111`; fine locally, but future server persistence will need atomicity.

## Drill

Design a future "sync ledger to server" side effect. Include retry policy, idempotency key, conflict handling, and user-visible failure state.

