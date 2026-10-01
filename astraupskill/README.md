# LocalOps: from working forms to reliable CRUD

This course is for a junior engineer learning to own a complete change: understand the user problem, model the data, reject invalid operations, persist accepted work, handle failure in the interface, and prove the result. LocalOps is small enough to trace in one editor session. Its domains are ordinary business work: customers and suppliers, sales and expenses, stock, equipment, notes, recurring reminders and budgets.

Begin with the [root setup guide](../README.md). Use an empty workspace for your own experiments, or explicitly choose a fictional practice template. The app never silently introduces demonstration sales into an existing workspace. Export a backup before exercises that replace records. Keep the same browser profile and URL; IndexedDB is scoped to the origin, so switching from `127.0.0.1` to `localhost` shows a different store.

## Parity and scope

The component went from 3,398 lines to 1,444. Audit it with this table (built by searching the rewrite for each original section):

| original section | where it lives now |
|---|---|
| Dashboard | the "Your operating picture" hero, `totals()` |
| People | the People entity table (`labels`), now with the role filter |
| Money | transactions + payments tables and "Recorded commitments" |
| Inventory | "Stock to review" and the inventory entity table; stock is derived |
| Reminders | the reminders table, "Due work", recurring successors |
| Daily Log | daily closing records ("Earlier closing records") |
| Planning | "Budget review" per month |
| Reports | per-entity CSV export of the matching set (no report screen) |
| Assets | the assets entity table |

**This course covers no server, HTTP, SQL or auth.** Everything runs in one browser against IndexedDB. That is deliberate (the storage and invariant lessons are the point), but it means the CRUD stack you are training for is only sketched here in Ticket 4. Do a server-side course next: `newcodexJS/07` (Express + Postgres) or `buildCRMPYJS` chapter 8 (Prisma contacts CRUD through an auth gate).

## A practical study sequence

1. Read [the codebase map](01-CODEBASE-MAP.md) and find the contact form, domain command and transaction acknowledgement.
2. Work through [data and failure concepts](02-CONCEPTS.md). Calculate receivables and inventory quantities on paper before opening the reports.
3. Follow [the worked payment change](03-WORKED-CHANGE.md). Explain why an unpaid sale does not increase cash.
4. Run [the testing and debugging exercises](04-TESTING-AND-DEBUGGING.md). Observe a rejected operation and prove both the record and activity history stayed unchanged.
5. Attempt [the practice tickets](05-PRACTICE.md) before reading [review guidance](06-SOLUTIONS-AND-REVIEW.md).
6. Use [the trace lab](07-TRACE-LAB.md) to explain asynchronous IndexedDB behavior to another developer.
7. Read [verification and limits](VERIFICATION.md) before describing this project in a portfolio.

## What improved, and why it matters

The original app owned nearly every concern in one large component. It cast stored JSON into TypeScript types, supplied sample values when data looked missing, and wrote React state back through an effect. An invalid stored document could therefore be replaced by fictional records. A form also cleared before persistence had accepted the change. The new design validates unknown data at boundaries, leaves rejected originals untouched, and resolves writes only after IndexedDB completes the transaction.

Business behavior changed too. Money records represent commitments, while explicit payments represent settlement. Stock is opening quantity plus movement history, with no negative-stock clamp. Foreign keys prevent deleting referenced people or equipment. Repeating reminders retain a chain of occurrences rather than creating duplicates every time a checkbox is toggled. All ordinary entity forms support creation, editing and guarded deletion.

## How to practice like an owner

For each ticket, write a concrete before/after example, a data invariant, and one failure case before editing code. For example: “After recording a 3.01 payment against a 10.50 sale, receivables become 7.49; a further 7.50 payment must reject without adding activity.” That statement is stronger than “improve payments.” Keep notes about alternatives you rejected and why.

The earlier [curriculum](../docs/upskill/README.md) and [UI snapshot](../docs/original/LocalOperationsApp.tsx.txt) remain useful for comparison. They describe an older implementation. Use this course and the current source for commands and behavior. The goal is to develop judgment about boundaries, migrations and evidence, rather than memorize a particular component or library.
