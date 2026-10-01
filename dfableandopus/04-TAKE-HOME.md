# Take-home: payment corrections

Time box: 3 to 4 hours. Work in this repository. Do not run installs beyond what is already present; `npm test` runs `tsx --test --test-concurrency=1 tests/*.test.ts`.

## The brief

LocalOps records settlement as append-only payment rows and derives cash from them. Today there is no way to undo a mistake: `astraupskill/VERIFICATION.md` lists payment reversal among the things the app does not have, and `src/lib/ledger-domain.ts:178` blocks deleting a transaction that has settlement history. A user who typed 301 instead of 31 currently has no correct move.

Add a **correction** command. A correction references one accepted payment, carries a reason, and reduces the effective settlement of that payment. Deleting the original payment row is not acceptable; the history must remain visible.

## Acceptance criteria

1. A new `corrections` collection exists on the workspace, with `id`, `paymentId`, `date`, `amountCents`, `reason`, and a schema version bump handled by `src/lib/ledger-migration.ts` so that a valid V3 export still loads.
2. `paid(w, transactionId)` at `src/lib/ledger-schema.ts:247` accounts for corrections, so cash and receivables move together. Given a 10.50 sale, a 3.01 payment and a 1.00 correction, outstanding is 8.49 and both the payment and the correction are visible in history.
3. The sum of corrections against one payment may never exceed that payment's `amountCents`. Enforce it in `validateWorkspace` alongside the existing overpayment cap at `src/lib/ledger-schema.ts:300`, not only in the command.
4. A correction's `date` may not precede its payment's `date`, matching the existing rule for payments at `src/lib/ledger-schema.ts:306`.
5. The command schema is `.strict()` and rejects a supplied `id`, following the protected-field loop at `src/lib/ledger-domain.ts:103`.
6. A rejected correction adds no correction row, no activity entry and no version bump. Prove it the way the existing suite does, by snapshotting the workspace with `JSON.stringify` before the attempt.
7. Submitting the same correction twice must not apply it twice. Choose and document a mechanism (a client-supplied idempotency key on the command, or a uniqueness rule such as one correction per payment). State the trade-off in your notes.
8. The UI exposes it: a correction form opened from a settled transaction, routed through `parseDraft` (`src/lib/ledger-fields.ts:207`) so the amount is parsed by `decimal` and never by `parseFloat`, submitted through `saveDraft` at `src/components/LocalOperationsApp.tsx:307`, with the draft retained on rejection.
9. `npm run typecheck` and `npm run lint` both exit 0.

## What to submit

- A branch or patch containing the change.
- New tests appended to `tests/domain.test.ts`, at minimum: exact arithmetic for the 10.50 / 3.01 / 1.00 case, over-correction rejected atomically, correction before the payment date rejected, repeated submission applied once, and a migration case proving an existing V3 export without `corrections` still loads. Add one case to `tests/storage.test.ts` proving a rejected correction leaves stored data and activity unchanged, following the shape of the test at `tests/storage.test.ts:67`.
- The output of `npm test`. The baseline is 54 passing.
- A `NOTES.md` of at most one page: your idempotency choice and why, what you did about `openingPaidCents` (migrated settlement has no payment row to reference), and one limitation you are leaving in.

## Grading rubric

| Criterion | Strong | Weak |
| --- | --- | --- |
| Invariant placement | Cap lives in `validateWorkspace` so it also catches a correction made valid-then-invalid by a later edit; command schema does the cheap input checks | Cap only inside the correction command, so editing the payment afterwards can leave an over-corrected state |
| Atomicity evidence | Byte-equality snapshot before and after the rejected attempt, in both the domain and storage suites | Only `assert.throws` on the message, which passes even if a row was appended before the throw |
| Migration safety | Version bump plus a migration path; old exports load; intentionally empty arrays stay empty, as `tests/domain.test.ts:480` requires | Adds a field to the strict schema and breaks every existing export |
| Opening settlement | Explicitly decides what a correction against `openingPaidCents` means, and either supports it with a stated representation or rejects it with a clear message | Silently allows a correction with a dangling `paymentId`, or invents a payment id for the migrated amount |
| Idempotency | One mechanism, applied at the command boundary, with the duplicate case tested | "The button is disabled while saving" |
| UI failure path | Rejection keeps the draft and surfaces the domain message, not a generic storage message | Clears the form on submit, or catches the error and logs it |
| Derivation | `paid` stays the single definition of settlement; nothing caches a balance | A new `paidCents` column on the transaction, updated by hand in two places |

## Reviewer's notes

The first thing the reviewer opens is the test diff, not the feature diff. A correction feature with three assertions on happy-path arithmetic and none on rejection reads as unfinished regardless of how good the implementation is.

The second thing is the migration. `validateWorkspace` uses strict object schemas, so adding a field is a breaking change to every stored workspace and every exported file; a submission that does not touch `src/lib/ledger-migration.ts` will fail to load real data on the first run. The reviewer will take a V3 export from before your change and load it.

Third, error paths. Look for whether the rejection message that reaches the user is the domain error. The repository routes failures through `abort(error)` at `src/lib/ledger-storage.ts:141` so that `tx.onabort` rejects with the stored cause rather than the generic fallback at line 194; a correction implemented outside that path will surface "Storage did not accept this change" for a business rule violation, which is a regression in user experience even when the data is right.

Fourth, the reviewer will try to break the invariant sideways: apply a full correction, then edit the transaction amount, then apply another. If the cap is only in the command, that sequence produces an over-corrected payment and the submission fails criterion 1.

Finally, the notes file. A candidate who writes "I allowed only one correction per payment because partial reversal needs a reversal-of-reversal policy I did not want to design in four hours" scores above a candidate who built partial reversals with an undefined duplicate policy.
