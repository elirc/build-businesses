# Review guidance and solution reasoning

Use this chapter after attempting the [practice tickets](05-PRACTICE.md). A good solution is not merely a matching screenshot. It should make the state transition explicit, preserve unrelated data, handle a rejected write, and give a reviewer enough evidence to reproduce the important behavior.

## The reference helper for ticket 1

This is the whole of the pure helper described below, `src/lib/contact-filter.ts:12`. Nothing in it touches storage, which is the point: a filter is derived presentation, so there is no command and no revision bump.

```ts
export function matchContacts(contacts: readonly Contact[], role: ContactRole | "all", query: string): Contact[] {
  const needle = query.toLocaleLowerCase("en-US");
  return contacts.filter(
    (c) =>
      (role === "all" || c.role === role) &&
      Object.values(c).some((value) => String(value).toLocaleLowerCase("en-US").includes(needle)),
  );
}

/** Clamp a 1-based page into the range the current match count allows. */
export function clampPage(page: number, count: number, pageSize = 12): { pageCount: number; currentPage: number } {
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  return { pageCount, currentPage: Math.min(Math.max(1, page), pageCount) };
}
```

## Ticket 1, worked end to end

This is the one complete reference answer; tickets 2-5 stay yours.

**Pure helper** (`src/lib/contact-filter.ts`): `matchContacts(contacts, role, query)` derives the visible rows from the accepted collection, a role or `"all"`, and a *literal* query (`includes`, never `RegExp`). `clampPage(page, count)` turns any requested page into one that exists. Neither touches storage: filtering is presentation, so there is no command and no revision bump.

**Component change** (`src/components/LocalOperationsApp.tsx`): one new piece of state, `role`; the `matching` calculation uses `matchContacts` when the entity is `contacts` and the old generic filter otherwise; `pageCount`/`currentPage` come from `clampPage`; a `<select aria-label="Filter by role">` next to the search box resets the page on change, exactly as the search box does. No second filtered list is stored.

**Tests** (`tests/domain.test.ts`, two cases): the role filter composes with search and `.*` / `[` match themselves; deleting the last row of the last page moves to the new last page (25 rows on page 3, then 24).

**What to review in your own version:** did you reset the page in *both* handlers? Does export still say which set it exports (the matching set)? Did you add a `useMemo` you cannot justify with a measurement?

## Filtering is derived presentation

For a contact role filter, derive the matching rows from the accepted contact collection, selected role and literal query. Reset the page when a filter changes, and clamp the displayed page to the available range after data changes. Keep the full collection as the source of truth. A second persisted filtered list creates unnecessary synchronization problems.

Test with more than one page, then remove the final record from the last page. Also test a query such as `.*` against a contact literally named “Mira .\*”. The expected behavior is string matching, not a pattern engine. Export should clearly state whether it exports all records or matching records; the current entity CSV exports the matching set.

## Archiving is a policy, not just a checkbox

An archive field affects schema migration, selector behavior and command validation. A reasonable policy allows historical references to remain, prevents a new reference to an archived contact, and allows an existing unchanged reference during an unrelated edit. Compare the old and proposed contact identifiers to implement that last distinction. Validate against the current workspace inside the transaction, because another tab may archive the contact while an editor is open.

Do not use “the UI hid the option” as the security or integrity argument. A crafted command can bypass a selector. State which layer rejects it and show a test that calls the domain boundary directly.

## Corrections need identity and accounting rules

A payment reversal should be a new record, with a reference to the original payment and an amount that respects previous reversals. Its effect is derived with the original history; the original payment is not edited out of existence. Repeated submissions need a stable request identity and a bounded, documented replay policy. A disabled button alone does not make a request idempotent.

For the exercise values, `1050 - (301 - 100) = 849` cents outstanding. Cover the case where a later payment would become an overpayment after changing the transaction total. Decide how correction dates affect reports. Current LocalOps does not implement this reversal model, so do not describe your design note as finished behavior.

## A server introduces a trust boundary

Moving contacts to a server requires more than replacing IndexedDB calls with fetch. The server must authenticate the caller, determine their workspace from trusted session context, validate input, enforce ownership, and check the version in the same database transaction as the update. Avoid trusting a client-provided owner identifier by itself.

Describe the response to an expired session with an unsaved draft. The form should remain available for export, while a different signed-in identity should not automatically adopt it. For create requests, discuss the difference between a rejected request and a lost acknowledgement after a committed create. This is a useful mid-level interview discussion because it connects HTTP, persistence and user experience.

## Completion rubric

Before calling a ticket done, demonstrate one accepted path, one rejected business operation, one persistence failure or conflict where relevant, and a readable UI state afterward. Explain the schema/migration impact and show that references remain valid. Include exact reproduction commands and their outcomes. Finally name one limitation you deliberately retained. This makes the review concrete and prevents “production-ready” claims that the evidence does not support.
