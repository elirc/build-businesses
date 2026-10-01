# Stories and resume material

## Story 1: cash that was not cash

**Situation.** LocalOps recorded a sale as a total plus a status word (paid, owed, partial). The dashboard added those totals into cash, so an owner who had invoiced 10.50 and received nothing saw 10.50 in cash. A "partial" record carried no amount at all.

**Task.** Make reported cash reflect money actually received, keep the existing records, and make an impossible settlement impossible rather than discouraged.

**Action.** I separated commitment from settlement. A transaction keeps `amountCents`; settlement becomes rows in a `payments` collection with a transaction reference, date, amount and notes, and cash derives from them through `paid(w, transactionId)` at `src/lib/ledger-schema.ts:247`. Migrated records with a known paid amount but no known date keep it in `openingPaidCents`, which forms are forbidden to set (`src/lib/ledger-domain.ts:103`). The cap lives in aggregate validation at `src/lib/ledger-schema.ts:300`, so lowering a transaction's amount below what is already paid is rejected too.

**Result.** `tests/domain.test.ts:144` proves an unpaid sale contributes 1050 to receivables and 0 to cash; `:150` proves 301 then 749 settles exactly 1050 across two payment rows. The reviewed migration fixture reconciles a 3.00 payment against a 10.00 commitment leaving 7.00 outstanding.

## Story 2: the save that had not saved

**Situation.** The original component cleared the edit form as soon as the write was issued, so users saw a clean form whether or not the browser had committed anything.

**Task.** Acknowledge a save only when the data is durable, and keep the user's typing when it is not.

**Action.** `LedgerRepository.write` issues the read, the domain call and the put inside one readwrite transaction opened with `{ durability: "strict" }` at `src/lib/ledger-storage.ts:134`, and resolves from `tx.oncomplete` at line 198 rather than from the put's success event. Failures route through `abort(error)` at line 141 so `tx.onabort` rejects with the real domain error instead of a generic storage message. `saveDraft` at `src/components/LocalOperationsApp.tsx:307` awaits that promise, so a rejection leaves the draft on screen.

**Result.** `tests/storage.test.ts:80`, "a transaction abort after put is not acknowledged as saved", and `:108`, "synchronous quota failure keeps old state available". A browser scenario shows a rejected overpayment with the typed amount still in the form.

## Story 3: a filter that stayed a filter

**Situation.** The People screen had literal text search and pagination but no role filter, and the obvious implementation, storing the filtered rows in state, would have created a second source of truth that could drift from the accepted records.

**Task.** Add a role filter that composes with search and paging, without persisting anything.

**Action.** I put the logic in a pure helper, `src/lib/contact-filter.ts`. `matchContacts` at line 12 lowercases the query with `toLocaleLowerCase("en-US")` and matches with `String.includes`, so a query containing `[` or `.*` is ordinary text. `clampPage` at line 22 folds an out-of-range page back into range. The component calls both at `src/components/LocalOperationsApp.tsx:514` and `:524` and keeps only the role and query in state.

**Result.** Two tests on top of the 52 already delivered, bringing `npm test` to 54 passing: `tests/domain.test.ts:596` for literal-query composition and `:609` for deleting the last row on the last page. Typecheck and ESLint both exit 0.

## Resume bullets

- Rebuilt a 3,398-line business-records React component into a 1,444-line UI over three typed boundaries (schema, domain commands, IndexedDB repository), retiring a pattern that cast stored JSON into types and substituted sample data for missing fields.
- Modelled settlement as append-only payment history and derived cash and receivables from it, removing a reporting defect that counted unpaid invoice totals as cash.
- Enforced the overpayment invariant inside the write transaction so a rejected payment adds neither a payment row nor an audit entry, proved by byte-equality snapshots rather than error-message assertions.
- Implemented optimistic concurrency by workspace revision, re-checked inside the IndexedDB transaction, retaining losing drafts instead of discarding user input on conflict.
- Delivered 67 distinct verified checks (39 domain, 13 storage, 15 real-browser) plus clean typecheck, lint and production build; added a pure contact-filter module taking the suite to 54 passing.

## Sixty-second spoken summary

"LocalOps is a local-first operations app for a small business: contacts, money, stock, assets, reminders and daily closings, all in the browser over IndexedDB. I took it from one 3,398-line component to a layered design: a schema layer that decides what data may exist, a domain layer that decides which transitions are legal, and a repository that owns the IndexedDB transaction. The interesting change was money. The app used to store a total and a status word and count those totals as cash. I split commitment from settlement: a payment is its own record with a date and an amount, cash is derived, and an overpayment is rejected by aggregate validation inside the same write transaction, so it leaves no trace. Saves resolve on transaction complete, not on request success, so the UI never claims a save the browser has not committed, and a rejected save keeps the draft. It is verified by 39 domain tests, 13 storage tests against a fake IndexedDB and 15 scenarios in a real Chromium profile. What it deliberately lacks is a server, auth and SQL; the step I have designed next is moving contacts behind an authenticated API with the same optimistic concurrency."

## What I would do next

From `astraupskill/05-PRACTICE.md`. Ticket 4 first: contacts on a server with a real ownership model, since the editable activity label is not identity, carrying the revision check into a `WHERE revision = ?` update. Then Ticket 3, payment reversals, which the limits section names as missing: reference one accepted payment, require a reason, cap at the unreversed amount, stay idempotent. Then Ticket 2, archiving contacts instead of deleting them, which needs a schema version bump because the object schemas are strict. Structurally, split `LocalOperationsApp.tsx`, still 1,467 lines, by entity table.
