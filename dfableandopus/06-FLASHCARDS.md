# Flashcards

| Prompt | Answer |
| --- | --- |
| Name of the IndexedDB database | `localops-ledger-v3`, `src/lib/ledger-storage.ts:7` |
| The two object stores | `workspace` (key `current`) and `backups` (keyPath `id`), created at `src/lib/ledger-storage.ts:27`-`28` |
| Which event resolves a save | `tx.oncomplete`, `src/lib/ledger-storage.ts:198`, never the put's success |
| Which event rejects a save, and with what | `tx.onabort` at `src/lib/ledger-storage.ts:190`, rejecting with the stored `failure` set by `abort(error)` at line 141 |
| Durability option used on the write transaction | `{ durability: "strict" }`, `src/lib/ledger-storage.ts:137` |
| Formula for settlement | `paid = openingPaidCents + sum(payments for that transaction)`, `src/lib/ledger-schema.ts:247` |
| Formula for stock | `quantity = openingMilli + sum(movement deltas)`, `src/lib/ledger-schema.ts:252` |
| The overpayment error message | "Payments cannot exceed a transaction amount.", `src/lib/ledger-schema.ts:301` |
| Where the overpayment cap lives | Inside `validateWorkspace`, not inside the payment command |
| Payment-date rule | A payment may not precede its transaction's date, `src/lib/ledger-schema.ts:306` |
| Seven editable entity names | contacts, transactions, inventory, assets, logs, reminders, budgets, `src/lib/ledger-domain.ts:42` |
| Two append-only history collections | `payments` and `movements` |
| Protected fields a form may not send | id, version, openingPaidCents, parentId, anchorDay, repeatStep, status, `src/lib/ledger-domain.ts:103` |
| The one exception to the protected `status` field | Assets, `src/lib/ledger-domain.ts:113`, because asset status is a business attribute not a workflow |
| Concurrency mechanism | Optimistic, by `revision`; checked at `src/lib/ledger-domain.ts:90` and again inside the transaction at `src/lib/ledger-storage.ts:151` |
| Why identity is compared as well as revision | `replace` and `initialize` mint a new `workspaceId`, so a matching revision alone is not a matching workspace |
| Conflict message shown to the user | "Another tab changed the workspace. Refresh and review your retained draft." |
| What happens to the draft on a rejected save | It stays on screen; the component clears it only after the promise resolves |
| Function that turns form strings into integers | `parseDraft`, `src/lib/ledger-fields.ts:207` |
| Scale used for money and for quantity | 2 (cents) and 3 (milli-units), `src/lib/ledger-fields.ts:215`-`217` |
| Which field kind is allowed to be negative | `deltaMilli`, the stock movement, passed `signed = true` |
| How `decimal` computes 10.5 at scale 2 | `10 * 100 + Number("50") = 1050`; no float multiplication, `src/lib/ledger-schema.ts:377` |
| Upper bound inside `decimal` | Must be a safe integer and at most 1,000,000,000, `src/lib/ledger-schema.ts:378` |
| Why `stockValue` uses BigInt | Exact multiply of milli-units by cents beyond safe-integer range, with `+500` half-up rounding, `src/lib/ledger-schema.ts:257` |
| Total stock value cap | 1,000,000,000,000 cents, `src/lib/ledger-schema.ts:322` |
| Serialized workspace size limit | 8 MiB, checked with `TextEncoder` at `src/lib/ledger-schema.ts:268` |
| Records per ordinary collection, activity entries, checklist labels | 2,000, 10,000, 30 |
| Recovery snapshot capacity and what happens at the limit | 20; the replacement is refused, `src/lib/ledger-storage.ts:170` |
| Why deleting a referenced contact fails | `requireRef` in `validateWorkspace` throws after the splice, `src/lib/ledger-schema.ts:299`; the delete command does not check itself |
| Rule about a paid transaction's counterparty | Direction, contact and party are fixed once settlement exists, `src/lib/ledger-domain.ts:133` |
| Rule about deleting a settled transaction | Refused: "A record with settlement history cannot be deleted.", `src/lib/ledger-domain.ts:180` |
| January 31 monthly reminder next occurrence | February 28 (clamped), returning to 31 in March because `anchorDay` is stored separately, `src/lib/ledger-domain.ts:65`-`71` |
| Day spacing for "Twice weekly" | 3 then 4, alternating via `repeatStep`, `src/lib/ledger-domain.ts:76` |
| Why reminder dates are parsed at `T12:00:00Z` | Midday keeps a date-only value from crossing a day boundary when reformatted, `src/lib/ledger-domain.ts:64` |
| Completing an already-done reminder | Returns the workspace unchanged, no successor, no activity, `src/lib/ledger-domain.ts:248` |
| CSV injection defence | `csvCell` prefixes a value starting with `=`, `+`, `@` or `-` (after whitespace) with an apostrophe, `src/lib/ledger-schema.ts:385` |
| Contact filter semantics | Literal substring, lowercased with `toLocaleLowerCase("en-US")`, no pattern engine, `src/lib/contact-filter.ts:13` |
| Page size on the People table | 12, default parameter of `clampPage`, `src/lib/contact-filter.ts:22` |
| Test command and current count | `npm test` runs `tsx --test --test-concurrency=1 tests/*.test.ts`; 54 passing |
| Verified totals claimed by the project | 67 distinct checks: 39 domain, 13 storage, 15 real-browser, plus typecheck, lint and build |
| The BroadcastChannel bug found in verification | A second channel object for sending delivered to the listening object in the same tab, producing a false "changed elsewhere" advisory; one channel is now kept for the component lifetime |
| Four things this project deliberately lacks | Server, SQL, authentication, cross-device sync |
