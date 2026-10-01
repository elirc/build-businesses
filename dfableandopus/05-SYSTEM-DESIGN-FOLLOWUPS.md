# Now scale it

Each answer starts from what LocalOps does today, cites it, and names the cost of the change.

## Today's shape

```
  Browser tab A                         Browser tab B
  +-----------------------------+       +---------------------------+
  | LocalOperationsApp.tsx      |       | LocalOperationsApp.tsx    |
  |  draft state, role filter   |       |  draft state              |
  |  saveDraft (:307)           |       |                           |
  +--------------+--------------+       +-------------+-------------+
                 | Command                            |
                 v                                    v
        +--------------------+   BroadcastChannel  +-----------+
        | LedgerRepository   |<------------------->| (advisory |
        |  write() :126      |  "localops-changes" |  only)    |
        |  read in tx :140   |                     +-----------+
        |  applyCommand      |
        |  validateWorkspace |
        |  put :180/:185     |
        |  resolve oncomplete:198
        +---------+----------+
                  |
          +-------v--------------------------+
          | IndexedDB "localops-ledger-v3"   |
          |  store "workspace" key "current" |  <- ONE row holds everything
          |  store "backups"  (max 20)       |
          +----------------------------------+
```

The whole workspace is a single value under one key. That is the fact every question below pushes on.

## 1. Two people, not two tabs. How do you make this multi-user?

Today concurrency is handled by a revision compare inside the write transaction (`src/lib/ledger-storage.ts:151`) and cross-tab awareness is an advisory `BroadcastChannel` message, not a lock. Moving to a server keeps the mechanism and changes the medium: `UPDATE workspaces SET doc = ?, revision = revision + 1 WHERE id = ? AND revision = ?`, with zero affected rows meaning conflict. The trade-off is that a whole-document row becomes a hot row; two people editing unrelated entities now block each other, which they do not today because they have separate databases. That is the price of the aggregate, and it is the reason the next question exists.

## 2. When do you split the aggregate into tables?

The aggregate is load-bearing right now: `validateWorkspace` (`src/lib/ledger-schema.ts:266`) can check that a transaction's contact exists, that no payment exceeds its transaction and that total stock value stays under the cap, all in one pass, because it holds the whole graph. Split it into `contacts`, `transactions`, `payments` and the rest, and those checks become foreign keys plus a constraint or trigger per invariant, and the overpayment cap in particular becomes either a serializable transaction that sums payments before inserting, or a materialized `paid_cents` column with a check constraint. I would split at the point where the 2,000-row-per-collection and 8 MiB ceilings start rejecting real users' work, not before, because until then the single-pass invariant is free correctness.

## 3. Multi-tenancy.

There is no tenant today. `workspaceId` is minted by `crypto.randomUUID()` at `src/lib/ledger-storage.ts:103` and it identifies a data set, not an owner; `astraupskill/VERIFICATION.md` says the activity actor is an editable local label. The server model I would build is one `workspaces` row with an `owner_id`, a `workspace_members` join table for roles, and every query scoped by membership, enforced in Postgres with row-level security rather than only in application code, so a missed `WHERE` clause cannot leak. The trade-off is that RLS makes ad-hoc reporting queries awkward and adds a policy to review on every schema change; the alternative, a single scoping helper every repository must call, is faster to write and one forgotten call away from a breach.

## 4. Pagination at a million rows.

Today the People list filters the entire in-memory array with `matchContacts` (`src/lib/contact-filter.ts:12`) and slices twelve rows with `clampPage` (`:22`). That is O(n) per keystroke and it is fine at 2,000 rows. At a million it fails twice: the data no longer fits in memory, and offset paging degrades because the database must walk the skipped rows. Keyset pagination is the answer: order by `(name, id)`, pass the last seen tuple as the cursor, and query `WHERE (name, id) > (?, ?) LIMIT 12`. The cost is real: `clampPage` and the "page 7 of 43" affordance go away, because you cannot know the page count without a count query, and jumping to an arbitrary page stops being cheap. Search moves to a trigram or full-text index, and the literal-substring semantics that `matchContacts` guarantees become a property of the index, which is worth restating in the acceptance tests.

## 5. Background jobs.

Nothing runs in the background today. Recurrence is computed on demand by `nextOccurrence` (`src/lib/ledger-domain.ts:60`) and the successor reminder is created inside the same command that completes the current one, which is why completing twice creates no duplicate (`tests/domain.test.ts:377`). On a server the temptation is a nightly cron that materializes upcoming occurrences. I would resist it as long as possible, because the on-demand version has no partial-failure mode. When it becomes necessary, for example to send reminder emails, the job must be an outbox read rather than a second writer: the command that completes a reminder writes both the state change and an outbox row in one transaction, and a worker drains the outbox at least once with an idempotency key on the send. The trade-off is at-least-once delivery, meaning duplicate emails under retry, versus the at-most-once behavior of sending inline, which loses notifications when the process dies.

## 6. Authentication, and what it costs the offline story.

There is none, and the app works with no network at all. Adding auth breaks that unless the session is designed for it: a token cached with an expiry, writes queued while offline, and a reconciliation step on reconnect. The revision check already gives you the reconciliation primitive, because a queued write carries the revision it was composed against and the server can reject it exactly as `src/lib/ledger-domain.ts:90` does now. What it does not give you is a merge, and I would not build one; the honest behavior is the current one, keeping the losing draft on screen and making the user decide, which `astraupskill/03-WORKED-CHANGE.md` argues for on the grounds that a blind retry of a stale payment is unsafe.

## 7. Observability.

Today the only trace is the in-app `activity` array, appended inside the same command as the state change, capped at 10,000 entries. It is a user-facing audit log, not telemetry: it has no latency, no error rate and no way to reach an operator. On a server I would keep the audit table exactly as it is, in the write transaction, because that is what makes it trustworthy, and add a separate telemetry path: a span per command with the command type and outcome as attributes, a counter for rejections by error class, and a log line for every aborted transaction. The distinction matters in an interview: an audit log that samples or drops under load is worthless, and a telemetry pipeline that is transactional will eventually take the database down with it.

## 8. What actually breaks first if you lift this to Next.js server actions unchanged?

`LedgerRepository` opens `indexedDB` (`src/lib/ledger-storage.ts:19`), which does not exist on the server, so the repository is the whole port. The schema and domain layers move untouched, and that is the design paying off: `ledger-domain.ts` imports nothing but Zod and the schema, and `applyCommand` is a pure function from `(workspace, expectedRevision, command)` to a new workspace. I would define the repository as an interface with `read`, `command`, `initialize` and `replace`, keep the IndexedDB implementation for an offline mode, add a Postgres one, and run the same domain suite against both. The part that does not move is the size ceiling: 8 MiB read, validated and written per command is acceptable in a browser and unacceptable as a server's per-request cost, so the split in question 2 becomes mandatory at the same moment the server arrives.
