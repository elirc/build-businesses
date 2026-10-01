# Verification and practical limits

The final application passed 67 distinct automated checks on September 9, 2026: 39 domain tests, 13 deterministic storage tests and 15 real-browser scenarios. TypeScript, ESLint and the Next production build also passed. Repeated runs and responsive screenshot rechecks are not added to the distinct-check count. The central implementation report records delivery separately from verification.

## Recorded results

| Gate | Result | Central evidence under `checks/localops` |
| --- | --- | --- |
| Domain and storage | 52 passed, none failed or skipped | `tests-01.log` and `tests-01-execution.json` |
| TypeScript | Exit 0 | `typecheck-01-execution.json` |
| Full ESLint, then changed-component ESLint | Both exit 0 | `lint-02-execution.json`, `lint-03-execution.json` |
| Final production build | Exit 0; compiled, typechecked and generated static routes | `build-02.log`, `build-02-execution.json` |
| Disposable Chromium browser scenarios | All 15 passed | `browser-04/results.json`, `browser-04-execution.json` |

The browser suite proved contact creation and editing, payment rejection with a retained draft, fractional stock, reference-protected deletion, linked asset/log/budget forms, recurrence, concurrent-tab conflicts, malformed import rejection, export/reload, responsive drafts, a real IndexedDB transaction abort after a put, literal pagination and formula-safe CSV, reviewed replacement and exact legacy source preservation. Its migration fixture reconciles a 3.00 payment against a 10.00 commitment, leaving 7.00 outstanding. These are concrete examples of accepted behavior; they do not establish untested production guarantees.

## Corrections discovered during verification

An earlier browser run exposed a misleading same-tab change warning. Creating a second BroadcastChannel object for sending allowed the listening object in the same tab to receive that message. The component now keeps one channel object for its lifetime and uses it for both sending and listening. Regression assertions check that a separate observer receives the change while the sending UI has no false advisory, and that a different tab still receives the advisory.

Two later automation runs timed out while interacting with background tabs. The verifier now foregrounds each target tab before navigation, waits explicitly for asynchronous notifications, and waits for the editor to close before treating an existing success notice as a new save acknowledgement. The final run passed against the rebuilt application. Earlier failed logs remain available; they are not represented as passing evidence.

## Visual examples

- [Rejected overpayment and retained amount](images/01-payment-rejection.png)
- [Fractional inventory and rejected overdraw](images/02-inventory.png)
- [January 31 recurrence clamped to February 28](images/03-reminders.png)
- [Concurrent edit with the losing draft intact](images/04-conflict-draft.png)
- [Cash and outstanding commitments](images/05-overview.png)
- [Desktop form](images/06-form-1440.png), [tablet form](images/06-form-800.png) and [phone form](images/06-form-390.png)
- [Reviewed migration with preserved legacy text](images/07-migrated-overview.png)

## Behavior covered by the verification design

The domain suite exercises explicit sample versus empty initialization, exact decimal parsing, strict shapes and real dates, CRUD versions, stale revisions, cash versus commitments, partial and complete settlements, overpayment rejection, date and reference rules, fractional stock, atomic overdraw rejection, protected history, case-insensitive uniqueness, contact and asset references, calendar recurrence, daily checklists, currency guards, CSV escaping and reviewed migration.

The storage suite exercises missing-workspace reads, persistence across reopening, two initializers, competing connections, rejected domain operations, an abort after put, an injected quota failure, recovery snapshots, raw legacy preservation, stale replacement, workspace identity checks, malformed stored data and recovery capacity. The fake IndexedDB implementation is useful for deterministic failures. It does not replace real-browser interaction checks.

The production build, typecheck and lint provide separate evidence about the source and toolchain. Reproduction starts with the commands in [the testing guide](04-TESTING-AND-DEBUGGING.md). The browser runner owns only its loopback server and disposable profiles; tests do not open an existing personal workspace. A failed storage acknowledgement must keep the draft visible and the previously accepted aggregate unchanged, which is checked independently of success-message text.

## Limits to explain accurately

LocalOps stores one bounded workspace aggregate in IndexedDB. It supports up to 2,000 records in each ordinary collection, 10,000 activity entries, 30 checklist labels and an 8 MiB serialized workspace. Replacement snapshots have a separate capacity of 20. Capacity errors reject changes rather than silently truncating history. The current design reads and validates the aggregate; it is not a normalized, indexed, large-data backend.

Browser data belongs to a particular origin and profile and can be cleared or evicted. Recovery snapshots inside the same database are not independent backups. Export separate files. There is no cross-device synchronization, authenticated user, shared server, encrypted vault, role model or public deployment certification. The activity actor is an editable local label.

Money supports four two-decimal currencies, and quantities use three decimal places. Stock-value multiplication uses BigInt before rounding to cents, and the total estimate is capped at 1,000,000,000,000 cents. Cash is derived from recorded settlement, including migrated opening paid amounts, with a zero initial cash baseline. It is not a reconciled bank balance. Inventory value is an estimate using current unit cost, not cost-layer accounting. There is no tax, bank reconciliation, statutory reporting, payment reversal, lot tracking or full general ledger.

Migration accepts the supported schema 2 shape and validated schema 3 exports. It rejects unknown older layouts, inconsistent references and ambiguous precision. Partial amounts require explicit reconciliation; old payment dates and recurring ancestry cannot be recovered from missing information. Draft exports support manual review and do not implement automatic form restoration. Full accessibility compliance, all-browser behavior, power-loss recovery and production scale remain outside the verification claim.

## Screenshot review follow-up

Nine delivered images were inspected. The six workflow images come from browser-04; the three form images come from the separate layout-02 recheck against the same production build. That recheck asserted all five contact controls were visible, checked the retained Name and selected Role, waited for two animation frames after each resize, and captured 1440, 800 and 390 pixel widths without horizontal overflow. An earlier tablet capture omitted the Role control in its pixels; the fresh capture displays it correctly. The first layout helper dismissed the initialization confirmation by default and therefore did not initialize; adding the dialog handler allowed all three layout checks to pass. No application change was needed for that helper correction. The repeated layout checks are not counted again among the67distinct scenarios.
