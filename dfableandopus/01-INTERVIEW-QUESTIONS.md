# Interview questions on LocalOps

Every technical answer below cites a file and line you can open. Levels: **junior** means you should answer it from reading; **mid** means you must defend a trade-off.

## Screening

**S1. Describe the data model in thirty seconds. (junior)**
One aggregate, not a set of tables. `Workspace` holds seven ordinary collections that the user edits directly (`contacts`, `transactions`, `inventory`, `assets`, `logs`, `reminders`, `budgets`, enumerated at `src/lib/ledger-domain.ts:42`), plus two history collections that are only ever appended by commands (`payments`, `movements`), plus `profile`, `settings`, an `activity` log, a `workspaceId` and a `revision`. Every record carries `id` and `version`.

**S2. What is derived and what is stored? (junior)**
Settlement and stock are derived. `paid(w, transactionId)` at `src/lib/ledger-schema.ts:247` is `openingPaidCents` plus the sum of matching payment rows; `quantity(w, itemId)` at `src/lib/ledger-schema.ts:252` is `openingMilli` plus the sum of movement deltas. Nothing stores a cached balance, so a balance can never disagree with its history.

**S3. Trace one save from click to acknowledgement. (junior)**
The form submit calls `saveDraft` at `src/components/LocalOperationsApp.tsx:307`. It runs `parseDraft` (`src/lib/ledger-fields.ts:207`) to turn strings into integers, builds a `Command`, and calls `repository.command`. That opens a readwrite IndexedDB transaction, re-reads the stored workspace inside it, compares identity and revision, calls `applyCommand`, validates the result and puts it (`src/lib/ledger-storage.ts:126`-`185`). React is told the save succeeded only from `tx.oncomplete` at line 198.

**S4. Where does validation happen, and why there? (mid)**
Three times, deliberately. At input, `decimal` at `src/lib/ledger-schema.ts:366` rejects anything that is not a plain non-negative number with at most the allowed decimal places, so no float ever enters. At the command boundary, per-command Zod schemas with `.strict()` reject unknown keys, for example the payment schema at `src/lib/ledger-domain.ts:199`. At the end of every command the whole aggregate goes through `validateWorkspace` (`src/lib/ledger-schema.ts:266`), which re-checks every cross-record invariant. Only the last one is authoritative, because only it sees the whole graph.

**S5. What is `revision` for? (junior)**
Optimistic concurrency. `applyCommand` refuses immediately if `w.revision !== expectedRevision` (`src/lib/ledger-domain.ts:90`), and the repository repeats the check against the freshly read row inside the write transaction (`src/lib/ledger-storage.ts:151`). Two tabs editing the same workspace cannot both win.

**S6. Which fields can a form not set? (junior)**
`id`, `version`, `openingPaidCents`, `parentId`, `anchorDay`, `repeatStep` and `status`, rejected by the loop at `src/lib/ledger-domain.ts:103`-`116`. `status` is exempted for assets at line 113 because asset status is an editable business attribute while reminder status is workflow state.

**S7. Is the People filter a read or a write? (junior)**
A read. `matchContacts` (`src/lib/contact-filter.ts:12`) filters the already-accepted array and returns a new one; the component calls it at `src/components/LocalOperationsApp.tsx:514`. No command, no revision bump, no activity entry.

**S8. What is not in this project? (mid)**
No server, no HTTP API, no SQL, no authentication. The activity actor is an editable local label. Storage is one origin's IndexedDB. Saying this early is the strong move, because the rest of the interview is then about the boundaries that do exist.

## Deep dive

**D1. What was the money bug, and what shape fixed it? (mid)**
The original form stored a total plus a status string such as paid, owed or partial, and reports treated the total as cash. A "partial" record did not say whether one cent or ninety-nine dollars had arrived. The fix separates the commitment (`amountCents` on the transaction) from settlement (rows in `payments` with their own date, amount and notes), and derives cash from settlement only. `astraupskill/03-WORKED-CHANGE.md` states the target behavior: a 10.50 sale contributes 10.50 to receivables and 0 to cash until a payment exists.

**D2. Show me the overpayment invariant. (mid)**
`src/lib/ledger-schema.ts:298`:

```typescript
  for (const t of w.transactions) {
    requireRef(w.contacts, t.contactId, "Transaction contact");
    if (paid(w, t.id) > t.amountCents)
      throw new LedgerError("Payments cannot exceed a transaction amount.");
  }
```

It is in `validateWorkspace`, not in the payment command, which means it also catches an overpayment created by lowering a transaction amount rather than by adding a payment.

**D3. Why is "atomically" in the test name, and how would a weaker test pass while the code is wrong? (mid)**
`tests/domain.test.ts:158`, "overpayments and zero payments reject atomically", snapshots the workspace with `JSON.stringify` before the attempt and asserts byte equality after both throws. A test that only asserted the error message would pass even if the payment command had pushed a row onto `w.payments` (it does push at `src/lib/ledger-domain.ts:212`) before validation rejected. The reason that push is safe is that `applyCommand` works on a validated clone from `validateWorkspace(input)` at line 89 and the caller only ever sees the returned value.

**D4. What breaks if you delete the `oncomplete` handler at `src/lib/ledger-storage.ts:198` and resolve in `request.onsuccess` instead? (mid)**
The promise resolves when the put request succeeds, which is before the transaction commits. A later abort, a quota failure or a browser crash between those two moments would leave the UI showing an accepted save and a cleared draft while storage still holds the old workspace. `tests/storage.test.ts:80`, "a transaction abort after put is not acknowledged as saved", exists exactly to hold that line.

**D5. Why does `write` say the change callback must be synchronous? (mid)**
The comment at `src/lib/ledger-storage.ts:163` marks it. An IndexedDB transaction stays active only while requests keep being issued in its event loop turn; awaiting unrelated work between the read and the put deactivates it and the put throws `TransactionInactiveError`. This is the single most common way a correct-looking refactor breaks this file.

**D6. Where does the payment date rule live, and why not in the payment command? (mid)**
`src/lib/ledger-schema.ts:303`-`307`: for each payment, the referenced transaction must exist and `p.date < t.date` throws "Payment date precedes its transaction." Putting it in aggregate validation means editing the transaction's date later cannot orphan an existing payment in time either.

**D7. Deleting a contact that a transaction points at: what happens? (junior)**
The delete command splices the row out (`src/lib/ledger-domain.ts:189`-`193`) and does not check references itself; the comment at line 194 says so. `validateWorkspace` then calls `requireRef(w.contacts, t.contactId, ...)` at `src/lib/ledger-schema.ts:299`, throws, and the transaction aborts. `tests/domain.test.ts:317` is "contact references block delete instead of clearing history". The alternative, blanking references, would have destroyed history to satisfy a delete.

**D8. Explain `stockValue`. Why BigInt? (mid)**
`src/lib/ledger-schema.ts:257`-`261` computes `(BigInt(quantityMilli) * BigInt(unitCostCents) + BigInt(500)) / BigInt(1000)`. Quantities are milli-units and costs are cents, so the product can exceed the safe integer range at the 2,000-record limit; BigInt multiplies exactly and the `+500` before integer division is half-up rounding to whole cents. The total is then capped at 1,000,000,000,000 cents at line 322.

**D9. Why can a paid transaction not change its counterparty? (mid)**
`src/lib/ledger-domain.ts:126`-`135`: if settlement exists and `type`, `contactId` or `party` would change, the command throws and tells the user to add a correction record. Money that has moved should not be silently re-attributed. The same rule at line 178 blocks deleting a transaction with settlement history.

**D10. How does the contact filter avoid being a regex injection? (junior)**
`matchContacts` lowercases the query with `toLocaleLowerCase("en-US")` and uses `String.includes` (`src/lib/contact-filter.ts:13`-`17`). No pattern engine is involved, so `[` and `.*` match themselves. The test at `tests/domain.test.ts:596` asserts exactly that.

## Behavioral

**B1. Tell me about a time you changed a data model rather than patching a symptom. (mid)**
*Situation:* the operations app reported a sale's full total as cash on the day it was recorded. *Task:* make reported cash true without losing existing records. *Action:* I split commitment from settlement, added a `payments` collection keyed by `transactionId`, derived cash and receivables from it (`src/lib/ledger-schema.ts:247`), and kept an `openingPaidCents` field solely for migrated records whose real payment dates are unknown. *Result:* 39 domain tests cover the arithmetic, including the 10.50 / 3.01 / 7.49 partial case at `tests/domain.test.ts:150`, and the reviewed migration reconciles a 3.00 payment against a 10.00 commitment leaving 7.00 outstanding.

**B2. Tell me about a bug your own tests found. (mid)**
*Situation:* a browser scenario reported a "changed in another tab" warning in the tab that had just saved. *Task:* find whether the bug was in the advisory or the test. *Action:* it was the code: the component created a second `BroadcastChannel` object for sending, and a channel does not deliver to its own sending object but does deliver to a sibling object in the same tab. I kept one channel for the component lifetime, used at `src/components/LocalOperationsApp.tsx:142`-`164`, with the reason recorded in the comment at line 230. *Result:* regression assertions now check that a separate observer receives the change, the sending UI shows no advisory, and a different tab still does.

**B3. Describe a time you cut scope honestly. (junior)**
*Situation:* the practice backlog asked for a server-backed contacts slice. *Task:* decide whether to half-build it. *Action:* I left it as Ticket 4 in `astraupskill/05-PRACTICE.md` with a written design (ownership model, optimistic concurrency, export mapping, rollback plan) rather than shipping an unauthenticated endpoint. *Result:* the limits section of `astraupskill/VERIFICATION.md` states plainly that there is no auth, sync or server, so nobody can mistake the demo for a product.

**B4. When did you refuse to trust stored data? (mid)**
*Situation:* the old implementation cast stored JSON into TypeScript types and filled in sample values when data looked missing, which could replace a real but malformed workspace with fiction. *Task:* make bad data a rejection, not a rewrite. *Action:* `read()` at `src/lib/ledger-storage.ts:77` runs `validateWorkspace` on whatever came back, and initialization is a separate method (`initialize`, line 96) that can only run when the store is empty (`reference === null` requires `current === null`, line 151). *Result:* `tests/storage.test.ts:184`, "malformed stored workspace is exported intact and never auto-repaired", and `tests/storage.test.ts:32`, "two initializers cannot replace each other".

## Follow-ups the interviewer asks next

**F1. You said validation runs on the whole aggregate every write. What does that cost?**
It is O(records) per command with a `JSON.stringify` for the 8 MiB size check at `src/lib/ledger-schema.ts:268`. At the documented ceiling of 2,000 rows per collection that is acceptable and it is why the ceiling exists. On a server this becomes per-row constraints and a partial-update path.

**F2. You rejected a cached balance. When would you add one?**
When reads outgrow writes and history grows unbounded. Then I would keep `paid` as the definition, add a materialized column updated in the same transaction, and add a check that recomputes and compares in a nightly job. Today the derivation is cheap and the correctness argument is free.

**F3. Your conflict message tells the user to refresh. Why not retry automatically?**
Because the losing draft is a payment. `astraupskill/03-WORKED-CHANGE.md` is explicit that blindly retrying a stale payment is unsafe: the outstanding balance the user reasoned about has changed, and the retry could become an overpayment or a duplicate settlement. The draft stays on screen (the component only clears it after a resolved save) and the human decides.

**F4. If `validateWorkspace` throws inside the transaction, how does the user find out?**
`abort(error)` at `src/lib/ledger-storage.ts:141` stores the error and calls `tx.abort()`; `tx.onabort` at line 190 rejects with that stored error rather than a generic one, so the user sees "Payments cannot exceed a transaction amount." and not "storage failed".

**F5. What would you delete from this codebase if you owned it?**
Nothing yet, but I would split `LocalOperationsApp.tsx`; at 1,467 lines it is still the largest file and holds navigation, drafts, export and every entity table. The boundaries below it are clean enough that splitting it is mechanical.

**F6. Convince me the 67 checks mean something.**
They are distinct scenarios, not repeats: 39 domain, 13 storage, 15 real-browser, with typecheck, lint and a production build recorded separately in `astraupskill/VERIFICATION.md`. The browser suite runs against disposable profiles on a loopback server and covers the failure paths, including a real IndexedDB abort after a put. What it does not establish is production scale, accessibility compliance or cross-browser behavior, and that section says so.
