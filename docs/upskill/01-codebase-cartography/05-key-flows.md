> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Key Flows

## Flow: App Boot And Local Ledger Hydration

**Why this flow matters:** It decides what data the user sees when the app opens. A broken hydration path can overwrite local records or show stale defaults.

**Open these files first:**
- `src/app/page.tsx:1-5` - route entry.
- `src/components/LocalOperationsApp.tsx:150-165` - localStorage read.
- `src/components/LocalOperationsApp.tsx:201-223` - state initialization and write-back.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Route | `src/app/page.tsx:1-5` | Renders `LocalOperationsApp`. | React component | None direct. |
| 2 | State | `src/components/LocalOperationsApp.tsx:201-206` | Initializes default ledger and mode. | `LedgerData` | Default briefly appears before hydration. |
| 3 | Effect | `src/components/LocalOperationsApp.tsx:208-217` | Reads saved ledger after mount. | JSON cast to `LedgerData` | No runtime validation. |
| 4 | Effect | `src/components/LocalOperationsApp.tsx:219-223` | Writes ledger to localStorage after hydrated. | Serialized `LedgerData` | Browser storage can fail or be cleared. |

**Validation and authorization:** No auth. Validation is limited to JSON parse fallback at `src/components/LocalOperationsApp.tsx:160-164`.

**Persistence and side effects:** Browser localStorage only, no database.

**Tests that cover it:** No direct coverage found; no test files or test script in `package.json:5-10`.

**What juniors usually miss:**
- `as LedgerData` does not validate runtime data.
- Effects run only in the browser.

**What seniors notice:**
- This is acceptable for a prototype but needs schema migration/versioning before serious user data.
- Data ownership is local to a browser profile.

**Drill:** Corrupt the localStorage value in devtools and predict the fallback.

**Self-grade:**
- Basic: names localStorage.
- Solid: explains default -> hydrate -> persist.
- Strong: proposes versioned schema validation and recovery UI.

## Flow: Operation Template Selection

**Why this flow matters:** Templates make the app feel specific to pigs, rice mills, crops, or food stands.

**Open these files first:**
- `src/lib/local-business.ts:118-471` - templates.
- `src/lib/local-business.ts:480-533` - ledger factory.
- `src/components/LocalOperationsApp.tsx:261-274` - operation change.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | User | `src/components/LocalOperationsApp.tsx:367-388` | Clicks operation tab. | `OperationType` | Small buttons can reset data. |
| 2 | App | `src/components/LocalOperationsApp.tsx:261-274` | Creates fresh ledger. | `LedgerData` | Existing transactions are discarded. |
| 3 | Domain | `src/lib/local-business.ts:480-533` | Seeds profile, transactions, stock, assets, logs, reminders. | `LedgerData` | No migration between templates. |

**Validation and authorization:** Operation type is cast from select/button values; TypeScript narrows code paths but runtime validation is not present.

**Persistence and side effects:** New ledger writes to localStorage through the persistence effect.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** Template change is not just a filter; it rebuilds the ledger.

**What seniors notice:** A production version should ask for confirmation or migrate compatible records.

**Drill:** Add a new `OperationType` and list every compile error you expect.

**Self-grade:**
- Basic: can find templates.
- Solid: predicts reset behavior.
- Strong: designs a non-destructive template switch.

## Flow: Add Money Record

**Why this flow matters:** Money records drive the dashboard and reports.

**Open these files first:**
- `src/lib/local-business.ts:24-34` - transaction contract.
- `src/components/LocalOperationsApp.tsx:851-896` - draft and save.
- `src/components/LocalOperationsApp.tsx:227-252` - totals.
- `src/components/LocalOperationsApp.tsx:1539-1548` - category report.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI | `src/components/LocalOperationsApp.tsx:851-860` | Initializes draft. | `DraftTransaction` | Category depends on template. |
| 2 | Validation | `src/components/LocalOperationsApp.tsx:865-868` | Requires numeric amount and description. | number/string | `0` and non-numeric are rejected silently. |
| 3 | State write | `src/components/LocalOperationsApp.tsx:869-885` | Prepends transaction. | `Transaction[]` | No decimal/currency precision model. |
| 4 | Derived data | `src/components/LocalOperationsApp.tsx:227-252` | Recomputes income/expenses/profit. | `LedgerTotals` | Recomputed from all transactions on each ledger change. |

**Validation and authorization:** Minimal client validation only; no auth.

**Persistence and side effects:** Local state, then localStorage write.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** The dashboard does not store totals; it derives them.

**What seniors notice:** Amount should eventually use a money type, minor units, or decimal strategy.

**Drill:** Write test cases for blank description, `"abc"`, `"-5"`, and `"12.50"`.

**Self-grade:**
- Basic: traces submit to state.
- Solid: explains derived totals.
- Strong: identifies money precision and validation risks.

## Flow: Inventory Adjustment

**Why this flow matters:** Stock levels and low-stock alerts are core to small local operations.

**Open these files first:**
- `src/lib/local-business.ts:36-53` - inventory and movement types.
- `src/components/LocalOperationsApp.tsx:1068-1111` - add and adjust stock.
- `src/components/LocalOperationsApp.tsx:237-239` - low-stock derivation.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI | `src/components/LocalOperationsApp.tsx:1059-1066` | Holds draft stock item. | `DraftInventory` | Strings must become numbers. |
| 2 | Validation | `src/components/LocalOperationsApp.tsx:1068-1086` | Requires only name. | `InventoryItem` | Negative or weird thresholds possible. |
| 3 | Adjustment | `src/components/LocalOperationsApp.tsx:1088-1111` | Updates quantity and appends movement. | item + movement | Not transactional outside React state. |
| 4 | Alert | `src/components/LocalOperationsApp.tsx:237-239` | Finds low stock. | `InventoryItem[]` | Alert depends on accurate reorder level. |

**Validation and authorization:** Client-only; no tenant or permission boundary.

**Persistence and side effects:** Local state and localStorage.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** `Math.max(0, ...)` prevents negative stock for quick buttons only.

**What seniors notice:** Movement history is written but not surfaced, and concurrency would matter with multi-user storage.

**Drill:** Design an edit flow for movement reason without changing the data contract casually.

**Self-grade:**
- Basic: can use add/use buttons.
- Solid: traces movement append.
- Strong: explains transactionality and concurrency concerns.

## Flow: Daily Log Linked To Asset

**Why this flow matters:** It connects narrative work records to assets such as animals, machines, or fields.

**Open these files first:**
- `src/lib/local-business.ts:55-73` - asset and log contracts.
- `src/components/LocalOperationsApp.tsx:716-747` - log draft and save.
- `src/components/LocalOperationsApp.tsx:811-837` - log rendering and asset lookup.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI | `src/components/LocalOperationsApp.tsx:716-722` | Creates log draft with template category. | `DraftLog` | Category may become stale if template changes. |
| 2 | Validation | `src/components/LocalOperationsApp.tsx:724-725` | Requires title or notes. | string | No date validation. |
| 3 | State write | `src/components/LocalOperationsApp.tsx:726-739` | Prepends log. | `DailyLog[]` | Optional asset link can point nowhere later. |
| 4 | Render | `src/components/LocalOperationsApp.tsx:813-815` | Finds linked asset by ID. | `Asset | undefined` | Missing asset silently hides badge. |

**Validation and authorization:** Client-only.

**Persistence and side effects:** Local state and localStorage.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** Optional links introduce dangling-reference risk.

**What seniors notice:** Future database schema should enforce or intentionally relax referential integrity.

**Drill:** Explain whether deleting an asset should delete, preserve, or detach logs.

**Self-grade:**
- Basic: can find the select.
- Solid: traces linked asset lookup.
- Strong: defines referential integrity policy.

## Flow: Reminder Due State

**Why this flow matters:** Users depend on reminders for recurring operational tasks.

**Open these files first:**
- `src/lib/local-business.ts:75-82` - reminder contract.
- `src/components/LocalOperationsApp.tsx:184-189` - due-soon logic.
- `src/components/LocalOperationsApp.tsx:1411-1437` - add and toggle status.
- `src/components/LocalOperationsApp.tsx:1481-1526` - reminder list.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | Utility | `src/components/LocalOperationsApp.tsx:184-189` | Compares due date to today. | boolean | Past dates are also due soon. |
| 2 | Add | `src/components/LocalOperationsApp.tsx:1411-1428` | Prepends open reminder. | `Reminder` | Repeat label does not generate future tasks. |
| 3 | Toggle | `src/components/LocalOperationsApp.tsx:1430-1437` | Switches open/done. | `ReminderStatus` | No completed date. |
| 4 | Alert | `src/components/LocalOperationsApp.tsx:240-242` | Open due reminders feed dashboard. | `Reminder[]` | Date parsing is local-time sensitive. |

**Validation and authorization:** Client-only.

**Persistence and side effects:** No notification, cron, email, or background job.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** `repeat` is display text, not behavior.

**What seniors notice:** Real recurrence needs idempotency and time-zone policy.

**Drill:** Draft a recurrence rule design that keeps old completed reminders immutable.

**Self-grade:**
- Basic: explains open/done.
- Solid: explains due-soon derivation.
- Strong: identifies recurrence/time-zone/idempotency needs.

## Flow: Future Mode Entry

**Why this flow matters:** Phase two and three need extension points without breaking phase one.

**Open these files first:**
- `src/lib/local-business.ts:1` - business mode union.
- `src/components/LocalOperationsApp.tsx:276-282` - mode change.
- `src/components/LocalOperationsApp.tsx:291-300` - view routing to future mode.
- `src/components/LocalOperationsApp.tsx:1640-1759` - future shell.

**Trace:**

| Step | Owner | File | What happens | Data shape | Risk |
| --- | --- | --- | --- | --- | --- |
| 1 | UI | `src/components/LocalOperationsApp.tsx:438-463` | User clicks mode. | `BusinessMode` | Hidden on small screens. |
| 2 | State | `src/components/LocalOperationsApp.tsx:276-282` | Updates mode in profile. | `BusinessProfile` | Persists mode even if future mode is shell. |
| 3 | Router | `src/components/LocalOperationsApp.tsx:291-300` | Shows `FutureMode`. | JSX | No feature data yet. |
| 4 | Shell | `src/components/LocalOperationsApp.tsx:1649-1663` | Chooses flows for growing/enterprise. | string arrays | Not typed as durable product contract. |

**Validation and authorization:** None; modes are product flows, not permissions.

**Persistence and side effects:** Mode persists in localStorage through profile.

**Tests that cover it:** No direct coverage found.

**What juniors usually miss:** A clickable shell is not a finished feature.

**What seniors notice:** Future mode should likely get a route/module boundary before it grows.

**Drill:** Propose a folder/module split for phase two without duplicating ledger logic.

**Self-grade:**
- Basic: finds `FutureMode`.
- Solid: explains persisted mode.
- Strong: proposes route, data, and migration boundaries.

