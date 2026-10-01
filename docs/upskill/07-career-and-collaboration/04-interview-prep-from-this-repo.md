> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Interview Prep From This Repo

This file turns the repo into prep for mid-level software engineering interviews, especially JavaScript/TypeScript/React roles. The repo has no Python code, so Python prep is framed as transferable translation.

## JavaScript Runtime Questions

**Question:** Why does this app check `typeof window`?

- Junior answer: Because `window` is only in the browser.
- Mid-level answer: Next.js may render components on the server, while `localStorage` only exists after client mount; see `src/components/LocalOperationsApp.tsx:150-165`.
- Senior answer: Browser storage access is an external side effect. I would isolate it behind a storage adapter, validate parsed data, and design migration/recovery before relying on it for user records.

**Question:** What is risky about `Number(value)`?

- Junior: It can turn bad input into `0`.
- Mid-level: `toNumber` at `src/components/LocalOperationsApp.tsx:167-170` supports form conversion but silently collapses invalid values.
- Senior: Money needs a precision and validation policy; future accounting should use minor units or decimal handling.

## TypeScript Questions

**Question:** What do unions buy us here?

- Junior: They limit strings like operation types.
- Mid-level: `OperationType` at `src/lib/local-business.ts:3-8` creates compile-time pressure to update templates and UI maps.
- Senior: Unions are compile-time contracts; runtime data from localStorage still needs parsing because `as LedgerData` at `src/components/LocalOperationsApp.tsx:161` is not validation.

## React Questions

**Question:** Why derive totals instead of storing them?

- Junior: It avoids extra state.
- Mid-level: Totals at `src/components/LocalOperationsApp.tsx:227-252` are computed from transactions, inventory, and reminders, which reduces consistency bugs.
- Senior: This is correct while data is small; once persisted server-side, aggregate strategy should be measured and possibly moved to indexed queries or cached summaries.

## Framework Questions

**Question:** What is the purpose of `page.tsx` here?

- Junior: It renders the app.
- Mid-level: `src/app/page.tsx:1-5` is a thin route entry that keeps product logic in a component.
- Senior: Thin routing helps future auth/layout wrappers and route-level data loading without tangling feature logic.

## Debugging Questions

**Question:** A user says their money record did not save. What do you check?

- Junior: Check the form fields.
- Mid-level: Inspect `addTransaction` at `src/components/LocalOperationsApp.tsx:865-896`; invalid amount or blank description returns early.
- Senior: Reproduce, add visible validation, test invalid cases, and decide domain rules for zero/negative amounts.

## System Design Questions

**Question:** How would you move this from localStorage to server persistence?

Strong answer includes:

- Existing contract: `LedgerData` at `src/lib/local-business.ts:84-92`.
- Current persistence: `src/components/LocalOperationsApp.tsx:150-165`, `src/components/LocalOperationsApp.tsx:219-223`.
- New server schema, workspace scoping, auth, validation, migrations, import from localStorage, conflict handling, and rollback.

## Code Review Questions

**Question:** A PR adds a new operation template but forgets the icon map. How do you review it?

- Junior: "It does not compile."
- Mid-level: Point to `OperationType` at `src/lib/local-business.ts:3-8` and `operationIcons` at `src/components/LocalOperationsApp.tsx:133-139`.
- Senior: Suggest a template registration pattern or compile-time `Record<OperationType, ...>` coverage, plus a template completeness test.

## Python Translation Practice

The repo has no Python, but interviews may ask Python design:

- TypeScript `LedgerData` -> Python `@dataclass` or Pydantic model.
- `OperationType` union -> Python `Enum` or `typing.Literal`.
- Runtime parser for localStorage -> Pydantic validation.
- React immutable update -> Python pure function returning a copied structure.

Example prompt:

> Implement `create_initial_ledger(operation_type)` in Python. How would you validate template completeness?

Senior answer: use typed models, validate unknown operation types, keep seed data separate from persistence, and write tests for each template.

## "Tell Me About A Time" Prompts

- Tell me about a time you reduced data-loss risk. Use operation switching at `src/components/LocalOperationsApp.tsx:261-274` as the scenario.
- Tell me about a time you improved validation. Use money record validation at `src/components/LocalOperationsApp.tsx:865-868`.
- Tell me about a time you planned a migration. Use `LedgerData` at `src/lib/local-business.ts:84-92`.
- Tell me about a time you reviewed a risky refactor. Use the large component boundary at `src/components/LocalOperationsApp.tsx:201-1961`.

