> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Review Katas

## Kata 1: Add Negative Expenses

**Author intent:** Allow refunds by entering negative expenses.
**Fake diff summary:** Removes amount guard in `MoneyView`.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:865-896`
**Your task:** Review correctness and accounting clarity.
**Expected findings:**
Blocking:
- Negative values need explicit product rules.
Important:
- Add tests before changing totals.
Optional:
- Add helper text.
**Good review comment example:**
> Can we define refund behavior before accepting negative expenses? Right now totals at `src/components/LocalOperationsApp.tsx:227-252` assume income and expense sign comes from `type`, so negative values could double-invert reports.

## Kata 2: Save Parsed JSON Directly

**Author intent:** Simplify localStorage code.
**Fake diff summary:** Removes parse fallback.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:150-165`
**Expected findings:**
Blocking:
- Bad localStorage value can crash the app.
Important:
- Runtime validation would be better than a cast.
Optional:
- Add a reset message.

## Kata 3: Add Template By Copy-Paste

**Author intent:** Add `goat_raising`.
**Fake diff summary:** Adds template but not `OperationType` or icon map.
**Files this resembles:** `src/lib/local-business.ts:3-8`, `src/components/LocalOperationsApp.tsx:133-139`
**Expected findings:**
Blocking:
- Compile contract incomplete.
Important:
- Add reading docs update.
Optional:
- Consider shared livestock categories.

## Kata 4: Move Totals Into State

**Author intent:** Make dashboard faster.
**Fake diff summary:** Stores `income`, `expenses`, `profit` in ledger.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:227-252`
**Expected findings:**
Blocking:
- Redundant state can desync.
Important:
- Measure before optimizing.
Optional:
- Memoization already exists.

## Kata 5: Delete Asset Hard

**Author intent:** Let users remove old assets.
**Fake diff summary:** Filters asset from `assets`.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:813-815`, `src/lib/local-business.ts:71`
**Expected findings:**
Blocking:
- Must define log behavior for linked assets.
Important:
- Add confirmation.
Optional:
- Soft-delete may fit better.

## Kata 6: Add Real Repeat Reminders

**Author intent:** Auto-create tomorrow's reminder after done.
**Fake diff summary:** Toggle creates a new reminder every click.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:1430-1437`
**Expected findings:**
Blocking:
- Non-idempotent; repeated clicks duplicate tasks.
Important:
- Needs recurrence model and tests.
Optional:
- Record completed date.

## Kata 7: Split Component File

**Author intent:** Move `MoneyView` to its own file.
**Fake diff summary:** Moves code but also renames fields and changes behavior.
**Files this resembles:** `src/components/LocalOperationsApp.tsx:842-1050`
**Expected findings:**
Blocking:
- Refactor should preserve behavior.
Important:
- Keep props and tests stable.
Optional:
- One view per PR.

## Kata 8: Add Server API Without Auth

**Author intent:** Persist ledgers to a backend.
**Fake diff summary:** API accepts ledger ID and writes data.
**Files this resembles:** Future of `src/components/LocalOperationsApp.tsx:219-223`
**Expected findings:**
Blocking:
- No workspace/user authorization.
Important:
- Need schema validation.
Optional:
- Add idempotency for sync.

