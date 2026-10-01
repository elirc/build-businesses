> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Mid-Level Feature Tickets

Before implementing any ticket here, write a short design note: data contract, UI flow, tests, risks, rollback.

## Ticket 1: Versioned LocalStorage Migration

Anchors: `src/lib/local-business.ts:84-92`, `src/components/LocalOperationsApp.tsx:150-165`.

Requires: parser, migration tests, recovery UI.

Risk: corrupting saved user data.

Rollback: keep old key and write migrated data to a new key first.

## Ticket 2: Extract Feature Views Into Modules

Anchors: `src/components/LocalOperationsApp.tsx:707-1638`.

Requires: move one view per PR, preserve props, add barrel only if useful.

Risk: behavior drift during refactor.

## Ticket 3: Add Vitest Test Infrastructure

Anchors: `package.json:5-10`, `src/lib/local-business.ts:480-533`.

Requires: test script, first tests for templates and ledger factory.

Risk: adding tooling noise without useful coverage.

## Ticket 4: Add Import/Export Ledger JSON

Anchors: `src/lib/local-business.ts:84-92`, `src/components/LocalOperationsApp.tsx:219-223`.

Requires: runtime validation, user confirmation before import.

Risk: importing invalid data.

## Ticket 5: Add Real Reminder Recurrence

Anchors: `src/lib/local-business.ts:75-82`, `src/components/LocalOperationsApp.tsx:1430-1437`.

Requires: recurrence model, idempotent completion, tests around dates.

Risk: duplicate reminders.

## Ticket 6: Add Dashboard Date Filters

Anchors: `src/components/LocalOperationsApp.tsx:227-252`, `src/components/LocalOperationsApp.tsx:602-627`.

Requires: filter state, date comparisons, tests for totals.

Risk: confusing all-time versus filtered totals.

## Ticket 7: Add Asset-Scoped Activity Timeline

Anchors: `src/lib/local-business.ts:55-73`, `src/components/LocalOperationsApp.tsx:813-815`.

Requires: combine logs, stock movements, transactions if linked later.

Risk: unclear event ownership.

## Ticket 8: Add Transaction Edit Flow

Anchors: `src/components/LocalOperationsApp.tsx:898-903`, `src/components/LocalOperationsApp.tsx:998-1047`.

Requires: edit draft, save/cancel, validation.

Risk: accidental data loss.

## Ticket 9: Add Operation Switch Migration

Anchors: `src/components/LocalOperationsApp.tsx:261-274`, `src/lib/local-business.ts:480-533`.

Requires: preserve transactions/logs, remap categories where possible.

Risk: surprising mixed templates.

## Ticket 10: Add Accessible Keyboard Navigation Review

Anchors: navigation at `src/components/LocalOperationsApp.tsx:390-414`, forms across `src/components/LocalOperationsApp.tsx:707-1638`.

Requires: tab order review, labels, focus states.

Risk: purely visual fixes that miss keyboard users.

