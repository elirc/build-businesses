> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Type System And Contracts

## Contract: `LedgerData`

`LedgerData` is the current schema for all persisted app data at `src/lib/local-business.ts:84-92`.

Why it matters: every UI flow writes into one of these arrays. If you change this type, you are changing the persistence contract for saved browser data.

Failure modes:

- Removing a field breaks old localStorage records.
- Adding a required field without migration creates undefined runtime values.
- TypeScript will not validate old JSON.

Drill: Add a hypothetical `version: number` to `LedgerData`. Where would reads, writes, and seed data change?

## Contract: Operation Templates

`OperationTemplate` at `src/lib/local-business.ts:94-108` defines what every operation template must provide.

Examples:

- Pig raising template: `src/lib/local-business.ts:119-199`
- Rice mill template: `src/lib/local-business.ts:200-280`
- Custom template: `src/lib/local-business.ts:429-470`

Why it matters: template completeness lets the same UI work across several business types.

Drill: Check whether every template has at least one inventory item, asset, and reminder.

## Contract: Draft Types

Form draft types are local UI contracts:

- `DraftTransaction`: `src/components/LocalOperationsApp.tsx:63-72`
- `DraftInventory`: `src/components/LocalOperationsApp.tsx:74-81`
- `DraftAsset`: `src/components/LocalOperationsApp.tsx:83-91`
- `DraftLog`: `src/components/LocalOperationsApp.tsx:93-99`
- `DraftReminder`: `src/components/LocalOperationsApp.tsx:101-106`

Why it matters: form inputs are strings even when domain data is numeric. The conversion boundary matters.

Failure modes:

- Forgetting conversion stores strings in numeric fields.
- Casting form values to unions bypasses runtime checks.

## `unknown`, `any`, And Unsafe Casts

No explicit `any` was found in the main app. The important unsafe cast is `JSON.parse(saved) as LedgerData` at `src/components/LocalOperationsApp.tsx:161`.

Better future shape:

```ts
// Illustrative fake code: not from this repo.
const parsed: unknown = JSON.parse(saved);
const ledger = parseLedgerData(parsed);
```

Drill: Write a type guard signature for `isLedgerData(value: unknown): value is LedgerData`.

Self-grade:

- Basic: knows `as` is a cast.
- Solid: explains compile-time versus runtime validation.
- Strong: designs migration-safe parsing.

