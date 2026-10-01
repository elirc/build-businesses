# Practice tickets toward mid-level ownership

These are extension exercises. They are not claims that the features are already implemented. Use an isolated practice workspace and export a backup before changing data. For every ticket, write the acceptance cases, identify the affected boundary, implement the smallest coherent change, and explain a remaining limitation in your review notes.

## Ticket 1: contact search that explains its result

Add a role filter to People while preserving literal text search and pagination. A user filtering suppliers and searching “Mira” should see only matching suppliers. Changing either filter should reset to the first page. Deleting the last row on the last page should show a valid page rather than an empty page beyond the result range.

Begin in the component's matching-record calculation. Avoid storing a second copy of the filtered list in state. Write a small pure filter helper only if it meaningfully separates behavior. Verify a query containing `[` or `.*` remains literal text, not a regular expression. Explain why the filter does not need a persistence command.

## Ticket 2: archive a contact without erasing references

Introduce an active/archived state for contacts. Existing records should retain their contact references. New transactions should be prevented from selecting archived contacts, and the command boundary must enforce the same rule even if the selector is bypassed. Editing an existing transaction with the same archived contact may be allowed; decide and document that policy.

This requires a new schema version and migration because current strict objects reject unknown fields. Specify the default for old contacts and preserve intentionally empty arrays. Test archive, unarchive, referenced history, new-transaction rejection, and a stale-tab conflict. Do not delete the contact and rewrite all references to an empty string.

## Ticket 3: payment correction with a visible history

Design a reversal that references one accepted payment, requires a reason and cannot exceed the unreversed amount. Decide whether partial reversals are supported. A repeated submission of the same correction request should not apply it twice. Update cash, outstanding amounts and history together.

Work through 10.50 owed, 3.01 paid, 1.00 reversed. The resulting outstanding should be 8.49, with the original payment and correction both visible. Explain how imported opening settlements differ from payments with known dates. Do not silently invent a payment identifier for an opening amount.

## Ticket 4: move one CRUD slice to a server

Choose contacts first. Design a small authenticated API, server-side validation, a normalized SQL table, and optimistic concurrency. Add a per-user or per-workspace ownership model rather than treating the editable activity name as authentication. The browser must handle loading, failed requests, expired sessions and version conflicts without discarding drafts.

Define how local records are exported and reviewed for import to the server. Keep identifiers stable or provide an explicit mapping for foreign keys. Do not auto-upload every local record on first login. Your review should include an unauthorized-access test and a two-request concurrency test, plus a concrete migration rollback plan.

## Ticket 5: recovery snapshots with deliberate lifecycle management

The current store retains up to 20 recovery snapshots and refuses another replacement at capacity. Add a screen that lists snapshot dates and reasons, supports downloading each one, and permits explicit deletion after confirmation. Deleting a snapshot must not delete the active workspace. Restoring one must still preview, validate, check the current revision and retain the replaced workspace atomically.

Test a full recovery store, a cancelled deletion, deletion of a missing snapshot, stale restore, invalid raw text and a write abort. Explain the difference between a snapshot inside the same browser database and an independent backup file. Finish by using the [review guidance](06-SOLUTIONS-AND-REVIEW.md) to assess your work.
