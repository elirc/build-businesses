> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Performance Thinking

Measure first. This app is small, so many optimizations would be premature. The goal is to learn where performance problems would appear as data grows.

## Performance Domains

| Domain | Current hotspot candidates | Anchors |
| --- | --- | --- |
| Render | One large client component with many views. | `src/components/LocalOperationsApp.tsx:201-1961` |
| Derived compute | Totals over all transactions and inventory. | `src/components/LocalOperationsApp.tsx:227-252` |
| Sorting | Logs, reminders, transactions sorted during render. | `src/components/LocalOperationsApp.tsx:191-192`, `src/components/LocalOperationsApp.tsx:1483-1484` |
| Storage | Full ledger serialized on every ledger change. | `src/components/LocalOperationsApp.tsx:219-223` |
| Bundle | All views in one client file. | `src/components/LocalOperationsApp.tsx:1-1961` |

## What To Watch

- N+1: not present with a DB, but `ledger.assets.find` per log at `src/components/LocalOperationsApp.tsx:813-815` would become a concern server-side.
- Serial async: not present because there are no network calls.
- Expensive renders: as ledger arrays grow, derived totals and sorted lists need profiling.
- Oversized bundle: splitting views may help once phase two grows.
- Missing indexes: not applicable until database persistence exists.

## Drill

Create a 5,000-transaction sample in devtools and observe dashboard responsiveness. Do not optimize until you can describe the measured bottleneck.

