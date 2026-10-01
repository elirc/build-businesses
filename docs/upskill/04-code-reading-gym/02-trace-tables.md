> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Trace Tables

## Trace: UI-To-State Money Record

| Step | File/line | Value shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| Draft init | `src/components/LocalOperationsApp.tsx:851-860` | `DraftTransaction` | MoneyView | Starts as form strings. | Category tied to current template. |
| Amount parse | `src/components/LocalOperationsApp.tsx:865-868` | `string -> number` | MoneyView | `toNumber` conversion. | Silent rejection. |
| State append | `src/components/LocalOperationsApp.tsx:869-885` | `Transaction` | Ledger state | Prepends row. | No server validation. |
| Dashboard total | `src/components/LocalOperationsApp.tsx:227-252` | `LedgerTotals` | App shell | Reduces transactions. | Business rule untested. |

## Trace: Persistence

| Step | File/line | Value shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| Seed | `src/components/LocalOperationsApp.tsx:201-206` | `LedgerData` | React state | `createInitialLedger`. | Default shows before hydration. |
| Read | `src/components/LocalOperationsApp.tsx:150-165` | JSON string | Browser storage | Parse and cast. | Invalid shape accepted. |
| Hydrate | `src/components/LocalOperationsApp.tsx:208-217` | `LedgerData` | Effect | Sets ledger/mode. | No user-visible recovery. |
| Write | `src/components/LocalOperationsApp.tsx:219-223` | JSON string | Browser storage | Stringify. | Quota/private-mode failures. |

## Trace: Auth/Permission Boundary

| Step | File/line | Value shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| User action | `src/components/LocalOperationsApp.tsx:395-402` | `ViewKey` | UI | Switches local view. | No user identity. |
| Data write | `src/components/LocalOperationsApp.tsx:869-885` | `Transaction` | Local state | Appends. | No authorization possible yet. |
| Persistence | `src/components/LocalOperationsApp.tsx:219-223` | `LedgerData` | Browser | Saves local copy. | Anyone with browser profile can access. |

Lesson: there is no auth boundary today. Future permissions must live on the server, not only in UI.

## Trace: Error/Invalid Data

| Step | File/line | Value shape | Owner | Transformation | Risk |
| --- | --- | --- | --- | --- | --- |
| Bad localStorage JSON | `src/components/LocalOperationsApp.tsx:160-164` | invalid JSON | Browser | Catches parse error. | Resets to default silently. |
| Bad amount text | `src/components/LocalOperationsApp.tsx:167-170` | string | Helper | Converts to `0`. | User gets no error. |
| Blank transaction description | `src/components/LocalOperationsApp.tsx:865-868` | empty string | MoneyView | Returns early. | Silent no-op. |
| Missing linked asset | `src/components/LocalOperationsApp.tsx:813-815` | missing ID | DailyLogView | Hides badge. | Dangling reference hidden. |

