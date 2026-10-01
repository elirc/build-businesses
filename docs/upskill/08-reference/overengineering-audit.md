> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Overengineering Audit

Date: 2026-05-23

Scope: product source plus documentation footprint. This audit looks for places where the code may be carrying complexity before the product needs it. It does not recommend removing useful extension points just because the app is small.

## Executive Summary

The app is not heavily overengineered overall. The current stack and domain model are reasonable for a phase-one Next.js/TypeScript prototype that is meant to grow into larger business modes. The clearest overengineering risk is that future business modes are already interactive and persisted even though their workflows are placeholder shells. The second real risk is hidden inventory movement history: the data is written and stored, but not exposed to the user yet.

The highest-value simplification would be to keep the phase-one experience dominant and either remove persistence of future mode selection or make those modes non-stateful roadmap cards until phase two begins.

## Findings

| ID | Finding | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| OE-1 | Future modes are implemented as interactive product state before the workflows exist. | Medium | `BusinessMode` includes future modes at `src/lib/local-business.ts:1`; `mode` persists in profile at `src/lib/local-business.ts:20`; `ModeSwitch` exposes modes at `src/components/LocalOperationsApp.tsx:431-465`; `currentView` routes away from phase one at `src/components/LocalOperationsApp.tsx:291-300`; `FutureMode` renders shells at `src/components/LocalOperationsApp.tsx:1640-1759`. | Keep the visual roadmap if useful, but avoid persisting future mode as real profile state until the workflows exist. Consider a non-persistent "preview" state or a compact "coming later" panel. |
| OE-2 | Inventory movement history is stored but not surfaced. | Medium | `InventoryMovement` is part of persisted `LedgerData` at `src/lib/local-business.ts:46-53` and `src/lib/local-business.ts:88`; stock adjustment appends movements at `src/components/LocalOperationsApp.tsx:1099-1109`; no movement history UI is present in the inventory view around `src/components/LocalOperationsApp.tsx:1114-1215`. | Either show recent movements in the inventory view or remove movements until an audit/history UI is implemented. Since stock audit is useful, showing them is probably better than deleting the model. |
| OE-3 | The docs suite is much larger than the app. | Low | The app source is mainly `src/lib/local-business.ts` and `src/components/LocalOperationsApp.tsx`; `docs/upskill` now contains 46 Markdown files. | This is acceptable because the user explicitly requested a training curriculum. For normal product docs, add a short top-level README path so contributors are not forced through the full curriculum. |
| OE-4 | `LocalOperationsApp.tsx` contains many small UI primitives in the same large file. | Low | Shared primitives live at `src/components/LocalOperationsApp.tsx:1761-1961`; the same file also owns state and all feature views from `src/components/LocalOperationsApp.tsx:201-1638`. | Do not split purely for aesthetics yet. Split one feature at a time when adding tests or real phase-two flows. Premature folder architecture would be more overengineered than the current single-file shape. |
| OE-5 | `useMemo` for totals is mildly more sophisticated than needed for current data volume. | Low | Derived totals use `useMemo` at `src/components/LocalOperationsApp.tsx:227-252`. | Keep it. It correctly communicates "derived data" and has low complexity. Do not add more caching layers until measurement shows a problem. |
| OE-6 | Operation templates are intentionally broad, but currently mix seed data and product configuration. | Low | `OperationTemplate` defines seed categories/items/assets/reminders at `src/lib/local-business.ts:94-108`; `createInitialLedger` turns templates into records at `src/lib/local-business.ts:480-533`. | This is a reasonable phase-one design. If templates grow much larger, move seed data into separate files or JSON modules. Do not introduce a plugin system yet. |

## What Is Not Overengineered

### Next.js, React, And TypeScript

The stack is appropriate. `src/app/page.tsx:1-5` is thin, `src/app/layout.tsx:15-33` handles normal app metadata, and TypeScript strict mode is enabled at `tsconfig.json:7`. This is standard, not excessive.

### Domain Union Types

Unions such as `BusinessMode`, `OperationType`, and statuses at `src/lib/local-business.ts:1-13` are useful compile-time contracts. They are not overengineering as long as runtime validation is added before untrusted/server data enters the system.

### Template-Driven Operations

The template approach at `src/lib/local-business.ts:94-108` and `src/lib/local-business.ts:118-471` fits the product goal: one simple app that can adapt to pigs, rice mills, crops, stands, and custom operations. A separate app per operation would be worse.

### Shared UI Components

`Workspace`, `FormPanel`, `Panel`, `MetricCard`, `Field`, and related helpers at `src/components/LocalOperationsApp.tsx:1761-1961` reduce obvious repetition. They are simple presentation helpers, not a heavy design system.

## Recommended Simplification Plan

1. Decide whether future modes should be persisted.
   - Current behavior: `changeMode` stores mode inside `profile` at `src/components/LocalOperationsApp.tsx:276-282`.
   - Simpler behavior: keep future mode preview in local UI state only, or show future mode cards from the dashboard without changing the saved profile.

2. Surface or remove inventory movement history.
   - If keeping movements, add a "Recent stock changes" section.
   - If deferring audit history, remove `movements` from `LedgerData` before real users rely on it.

3. Avoid premature architecture splits.
   - Do not create `features/`, `services/`, `repositories/`, or `adapters/` folders just because the file is long.
   - Split only when a change needs it: tests, phase-two flows, or repeated logic.

4. Keep the template model boring.
   - Add more templates as plain objects.
   - Defer plugin architecture, dynamic imports, admin template editors, or schema-driven form generation.

## Senior Judgment Notes

Overengineering is not "more code than a tiny demo needs." It is complexity that creates obligations before the product has earned them. In this repo, compile-time types and templates are useful obligations because the product is explicitly meant to support several small-business modes. Persisted future-mode state and hidden movement history are weaker obligations because they introduce behavior or data the user cannot meaningfully use yet.

## Verification Notes

Commands and files inspected:

- `rg -n "BusinessMode|modeLabels|currentView|FutureMode|InventoryMovement|movements|useMemo|operationTemplates|ModeSwitch|Workspace|FormPanel|Panel|MetricCard|inputClass" src docs/upskill`
- Line-numbered reads of `src/components/LocalOperationsApp.tsx`
- Line-numbered reads of `src/lib/local-business.ts`
- `git status --short -- .`

No product code was changed for this audit.

