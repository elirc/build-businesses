# Trace lab: what happens before “Saved” appears?

Use the current source, a disposable workspace and two browser tabs. This lab develops the habit of following an operation across boundaries rather than assuming that a clicked button means data was accepted. Keep a small trace table with the time, draft revision, stored revision, command, result and visible form state.

## Trace one accepted edit

```mermaid
sequenceDiagram
    participant Form
    participant Repository
    participant IndexedDB
    participant Domain
    Form->>Repository: command(expected identity and revision, draft)
    Repository->>IndexedDB: begin read/write transaction and read current
    IndexedDB-->>Repository: latest stored workspace
    Repository->>Domain: check revision and apply synchronous command
    Domain-->>Repository: validated next workspace
    Repository->>IndexedDB: put next workspace
    IndexedDB-->>Repository: transaction complete
    Repository-->>Form: accepted workspace
    Note over Form: show saved values and clear draft
```

Create a contact, open its editor and change the phone number. Before saving, the accepted contact collection still contains the earlier number. The edited string belongs to the draft. On submit, the UI constructs a command with the draft's expected workspace reference. The repository starts a read/write transaction and requests the current workspace.

In the request callback, the current identity and revision are compared with the expected values. The synchronous domain function produces a new validated workspace with an incremented contact version, workspace revision and activity entry. The put request is issued inside the active transaction. The promise resolves on transaction completion, after which React displays the accepted result and closes the draft.

Write down which values exist in each location: the form strings, the in-memory accepted workspace, the repository callback's current snapshot and the persisted workspace. They are related but not interchangeable. Updating the form does not mutate the stored record.

## Trace a conflict

| Step              | Tab A           | Tab B                                       | Stored revision |
| ----------------- | --------------- | ------------------------------------------- | --------------: |
| Both refresh      | Reads 4         | Reads 4                                     |               4 |
| Both open editors | Draft expects 4 | Draft expects 4                             |               4 |
| A saves           | Accepted        | Draft unchanged                             |               5 |
| B saves           | Unchanged       | Rejected; draft retained                    |               5 |
| B refreshes       | Unchanged       | Sees current records; draft still expects 4 |               5 |

The notification sent between tabs is a convenience, not the concurrency guarantee. A tab can miss a message. The transaction still checks persisted state when a command arrives. Explain why removing BroadcastChannel would reduce convenience but should not permit lost updates.

The “Use reviewed revision” control requires an explicit review. It keeps the draft's values while updating its expected reference. That can intentionally reapply an older value, so the user must compare it with the current record. If the whole workspace was replaced, the old draft cannot be rebased into the new identity; export it for manual review and start a new form.

## Trace a failed write

Read the storage test that aborts a transaction after a put request. Predict whether a handler attached only to the request's success event could show a false success. The repository's `oncomplete` and `onabort` paths provide the acceptance boundary. The failure path preserves the earlier workspace and rejects the promise; the UI keeps its draft.

For reference, [MDN describes the transaction complete event](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event) as the successful transaction completion signal. This does not turn browser storage into an independent backup or prove survival of hardware failure. Explain that distinction in your trace notes.

## Trace reviewed migration

Select a copy of a schema 2 export containing one partial transaction. No workspace write should occur when the file is selected. Reconciliation produces a candidate for preview. Acceptance then checks current storage and writes the candidate with any required recovery snapshot in one transaction. The original localStorage key is never removed or rewritten. Finish by explaining which historical facts were preserved and which were explicitly unknown.
