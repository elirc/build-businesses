# Find the boundary before changing the behavior

Start at [the page](../src/app/page.tsx). It renders [LocalOperationsApp](../src/components/LocalOperationsApp.tsx), a client component. Next serves the page and assets, while business records stay in the browser. There is no business API route or shared database hidden elsewhere. Current local labels are not user identities, and changing a label does not provide authorization.

## Read these files in order

| File                                                               | Responsibility                                             | Question to answer                   |
| ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------ |
| [ledger-schema.ts](../src/lib/ledger-schema.ts)                    | Exact V3 shapes, limits, references and derived quantities | What can enter the workspace?        |
| [ledger-domain.ts](../src/lib/ledger-domain.ts)                    | Commands and business invariants                           | What transitions are allowed?        |
| [ledger-storage.ts](../src/lib/ledger-storage.ts)                  | IndexedDB transactions and recovery                        | When is a change accepted?           |
| [ledger-migration.ts](../src/lib/ledger-migration.ts)              | Reviewed V2 conversion and initialization                  | What can be preserved or inferred?   |
| [ledger-fields.ts](../src/lib/ledger-fields.ts)                    | Form definitions and decimal conversion                    | How do strings become domain values? |
| [LocalOperationsApp.tsx](../src/components/LocalOperationsApp.tsx) | Navigation, drafts, review and feedback                    | What does the user see on failure?   |

The [template catalog](../src/lib/local-business.ts) preserves five operation types and their examples. `createWorkspace` decides whether to include fictional records. The catalog does not write browser storage. `ledger-migration` converts its old representation into the validated current one. Keeping initialization separate from loading prevents a missing array from becoming a request to create sample data.

## Trace a contact edit

A row opens a draft containing the contact identifier, editable strings and an expected workspace identity/revision. `Controls` renders explicit labels; `parseDraft` translates numeric strings where needed. `saveDraft` constructs a `save` command and calls `repository.command`. The repository opens a read/write transaction and reads the latest persisted workspace inside it. It compares identity and revision before calling `applyCommand`.

The domain layer validates and clones the input, checks the command, increments the record version, appends activity, and validates the resulting workspace. The repository puts the result, but it does not resolve at the request's success event. Resolution happens in `tx.oncomplete`. Only then does React show the accepted state and clear the draft. If validation or storage fails, the promise rejects and the draft remains.

## Read versus write responsibilities

A list can filter already accepted records without changing them. Exporting a workspace creates a downloaded file and does not add activity or change the revision. `paid` and `quantity` derive values from history. In contrast, payment acceptance, stock adjustments, checklist changes and reminder completion are commands. They belong inside the same transaction as their associated state and activity changes.

The persistence implementation follows the lifecycle described by [MDN's IndexedDB transaction reference](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction). Requests are issued while the transaction is active; the domain callback is synchronous. Do not introduce an unrelated network await between the read and put.

## A useful exercise

Search for every call to `setWorkspace`, then classify it as a validated read or a completed write. Next search for `store.put` and explain what has already been checked at that point. Finally find a UI action that exports data and confirm it does not increment the workspace revision. These searches help expose accidental side effects more effectively than reading the component from top to bottom.
