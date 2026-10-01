> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Data Model And Persistence

## Current Schema

The schema is TypeScript, not a database:

- `BusinessProfile`: `src/lib/local-business.ts:15-22`
- `Transaction`: `src/lib/local-business.ts:24-34`
- `InventoryItem`: `src/lib/local-business.ts:36-44`
- `InventoryMovement`: `src/lib/local-business.ts:46-53`
- `Asset`: `src/lib/local-business.ts:55-64`
- `DailyLog`: `src/lib/local-business.ts:66-73`
- `Reminder`: `src/lib/local-business.ts:75-82`
- `LedgerData`: `src/lib/local-business.ts:84-92`

## Relationships

| Relationship | Current implementation | Anchor | Risk |
| --- | --- | --- | --- |
| Log -> Asset | `linkedAssetId` string, optional lookup. | `src/lib/local-business.ts:71`, `src/components/LocalOperationsApp.tsx:813-815` | No referential integrity. |
| Movement -> Inventory item | `itemId` string. | `src/lib/local-business.ts:48`, `src/components/LocalOperationsApp.tsx:1099-1109` | No UI for movement history. |
| Template -> Ledger | Factory copies template rows and assigns IDs. | `src/lib/local-business.ts:477-533` | Template changes do not migrate existing ledgers. |

## Persistence

Persistence is browser localStorage:

- Key: `src/components/LocalOperationsApp.tsx:117`
- Read: `src/components/LocalOperationsApp.tsx:150-165`
- Write: `src/components/LocalOperationsApp.tsx:219-223`

There are no migrations, indexes, query helpers, transactions, or seed scripts beyond `createInitialLedger`.

## How To Safely Change The Schema

1. Add a `version` field to persisted data.
2. Parse saved data as `unknown`, not directly as `LedgerData`.
3. Write migration functions from old versions.
4. Add tests for missing fields, extra fields, and invalid enum values.
5. Keep UI fallbacks for corrupted local data.

## Drill

Design a database version of this model. Which entities become tables? Which fields need indexes? What happens to localStorage data on migration?

