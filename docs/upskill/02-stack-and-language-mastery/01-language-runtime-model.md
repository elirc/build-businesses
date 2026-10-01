> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Language Runtime Model

## JavaScript Runtime: Browser First

Concept: JavaScript in this repo runs mainly in the browser because `LocalOperationsApp` is marked `"use client"` at `src/components/LocalOperationsApp.tsx:1`.

Why it matters: browser code can access `window.localStorage`, but server-rendered code cannot. The repo guards storage reads with `typeof window === "undefined"` at `src/components/LocalOperationsApp.tsx:150-153`.

Real code example:

- Storage read fallback: `src/components/LocalOperationsApp.tsx:150-165`
- Storage write effect: `src/components/LocalOperationsApp.tsx:219-223`

Failure modes:

- Reading `window` during server render crashes.
- Trusting parsed JSON can corrupt app state.
- Browser storage is not shared across devices.

Drill: Explain why `readStoredLedger` cannot be a plain top-level constant.

Self-grade:

- Basic: mentions `window` is browser-only.
- Solid: explains server render versus client mount.
- Strong: proposes validation and versioning for stored JSON.

## Event Loop And Effects

Concept: React effects run after render. The app hydrates saved data in an effect at `src/components/LocalOperationsApp.tsx:208-217`.

Why it matters: rendering defaults first avoids server/client mismatch, then saved data replaces state after mount.

Failure modes:

- Synchronous state changes in effects can create lint problems.
- Effects that write before hydration can overwrite saved data.

Drill: Trace `hydrated` from `src/components/LocalOperationsApp.tsx:206` to `src/components/LocalOperationsApp.tsx:219-223`.

## Numbers, Dates, And Money

Concept: JavaScript `Number` is floating point. The repo converts form strings with `Number(value)` at `src/components/LocalOperationsApp.tsx:167-170` and formats money with `Intl.NumberFormat` at `src/components/LocalOperationsApp.tsx:172-181`.

Why it matters: real money systems need a precision policy. This app is fine for phase-one estimates, but future accounting should use minor units or decimal handling.

Drill: Predict how `"12.50"`, `"abc"`, `""`, and `"-5"` behave in `addTransaction` at `src/components/LocalOperationsApp.tsx:865-868`.

## TypeScript Union Contracts

Concept: unions restrict valid strings at compile time. Examples:

- `BusinessMode` at `src/lib/local-business.ts:1`
- `OperationType` at `src/lib/local-business.ts:3-8`
- `TransactionType` and statuses at `src/lib/local-business.ts:10-13`

Why it matters: adding a new operation should force the engineer to update templates, icons, and UI choices.

Failure modes:

- `as OperationType` at `src/components/LocalOperationsApp.tsx:579` bypasses runtime validation.
- `JSON.parse(saved) as LedgerData` at `src/components/LocalOperationsApp.tsx:161` trusts external data.

Drill: Add a fake operation type mentally. List the files that must change.

## Python Interview Transfer

This repo does not contain Python. For interview prep, translate concepts:

- TypeScript union -> Python `Literal` or `Enum`.
- `LedgerData` object -> Python dataclass or Pydantic model.
- `localStorage` JSON validation risk -> Pydantic model parsing risk.
- React state immutability -> avoiding accidental mutation of shared Python dictionaries.

