# Screen-share drills

Six drills. Read each excerpt cold, say your answer out loud, then open the `<details>`.

## Drill 1: explain this function

`src/lib/ledger-schema.ts:366`:

```typescript
export function decimal(value: string, scale: 2 | 3, signed = false): number {
  const pattern = new RegExp(
    `^${signed ? "-?" : ""}\\d+(?:\\.\\d{1,${scale}})?$`,
  );
  if (!pattern.test(value.trim()))
    throw new LedgerError(
      `Enter a ${signed ? "signed" : "non-negative"} number with at most ${scale} decimal places.`,
    );
  const clean = value.trim(),
    negative = clean.startsWith("-");
  const [whole, fraction = ""] = clean.replace("-", "").split(".");
  const n = Number(whole) * 10 ** scale + Number(fraction.padEnd(scale, "0"));
  if (!Number.isSafeInteger(n) || n > 1_000_000_000)
    throw new LedgerError("Number exceeds the supported limit.");
  return negative ? -n : n;
}
```

<details><summary>What a strong answer says</summary>

It converts a user-typed decimal string into a scaled integer without ever creating a float. The regex is built from `scale`, so money (`scale` 2) becomes cents and quantity (`scale` 3) becomes milli-units; `signed` is only true for stock movement deltas, which may be negative. It rejects rather than rounds: no exponent form, no blank, no third decimal on money. The arithmetic pads the fraction to full width and adds, so `"10.5"` at scale 2 is `10 * 100 + 50 = 1050`, never `10.5 * 100`. The safe-integer plus one-billion ceiling stops absurd input before it reaches the schema. Weak answers call it "a parseFloat helper"; it exists precisely so that `parseFloat` never runs. `tests/domain.test.ts:99` is the test.
</details>

## Drill 2: explain this function

`src/lib/ledger-domain.ts:60`:

```typescript
export function nextOccurrence(
  r: Workspace["reminders"][number],
): string | null {
  if (r.repeat === "None") return null;
  const d = new Date(`${r.dueDate}T12:00:00Z`);
  if (r.repeat === "Monthly") {
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(r.anchorDay, last));
  } else {
    const days = {
      Daily: 1,
      "Every 2 days": 2,
      "Twice weekly": r.repeatStep === 0 ? 3 : 4,
      Weekly: 7,
    }[r.repeat];
    d.setUTCDate(d.getUTCDate() + days);
  }
  return day.parse(d.toISOString().slice(0, 10));
}
```

<details><summary>What a strong answer says</summary>

Three details carry the whole function. First, `T12:00:00Z` is midday, which keeps a date-only value from sliding across a day boundary under any timezone offset when it is formatted back with `slice(0, 10)`. Second, the monthly branch sets the day to 1 *before* adding a month, because adding a month to January 31 would otherwise overflow into March; it then clamps to `anchorDay` or the month's last day, so a January 31 reminder becomes February 28 and returns to 31 in March, since `anchorDay` is stored separately and never overwritten by the clamp. Third, "Twice weekly" alternates 3 and 4 days using `repeatStep`, giving a stable weekly rhythm rather than drift. `tests/domain.test.ts:366` and `:392` pin the first and third. Returning `null` for `None` is how the caller knows not to create a successor.
</details>

## Drill 3: spot the bug

This copy has been changed from the real file. Find the change and say what it breaks.

```typescript
export const paid = (w: Workspace, transactionId: string) =>
  w.payments
    .filter((p) => p.transactionId === transactionId)
    .reduce((sum, p) => sum + p.amountCents, 0);

export const quantity = (w: Workspace, itemId: string) =>
  (w.inventory.find((i) => i.id === itemId)?.openingMilli ?? 0) +
  w.movements
    .filter((m) => m.itemId === itemId)
    .reduce((sum, m) => sum + m.deltaMilli, 0);
```

<details><summary>Answer</summary>

`paid` has lost its opening term. The real code at `src/lib/ledger-schema.ts:247` begins with `(w.transactions.find((t) => t.id === transactionId)?.openingPaidCents ?? 0) +`, exactly mirroring the `openingMilli` term that `quantity` still has below it.

The consequences are worse than a wrong number on screen. Migrated records carry their historical settlement in `openingPaidCents` because the old data has no payment dates; drop the term and every migrated transaction looks fully outstanding. Cash falls by the migrated amount. And because `validateWorkspace` uses `paid` for the cap at `src/lib/ledger-schema.ts:300`, a transaction migrated with 10.00 already paid would now accept another 10.00 payment: the invariant silently widens instead of failing loudly. The migration test at `tests/domain.test.ts:489`, "migration never invents missing partial settlement amounts", and the browser fixture that leaves 7.00 outstanding against a 10.00 commitment are what catch it.
</details>

## Drill 4: spot the bug

Another mutated excerpt, from the repository write path.

```typescript
      request.onsuccess = () => {
        try {
          const current =
            request.result === undefined
              ? null
              : validateWorkspace(request.result);
          if (
            reference === null
              ? current !== null
              : !current || current.revision !== reference.revision
          )
            throw new LedgerError(
              "Another tab changed the workspace. Refresh and review your retained draft.",
              "conflict",
            );
          const candidate = change(current);
          result = validateWorkspace(candidate);
          store.put(result, "current");
        } catch (error) {
          abort(error);
        }
      };
```

<details><summary>Answer</summary>

The `current.workspaceId !== reference.workspaceId` clause has been removed; the real check is at `src/lib/ledger-storage.ts:151`-`157` and compares identity *and* revision.

Revision alone is not an identity. `replace` at line 113 and `initialize` at line 96 both mint a fresh `workspaceId` with `crypto.randomUUID()` and `replace` sets the revision to `current.revision + 1`. So after a reviewed replacement, a stale tab holding a draft against the *old* workspace can hold a revision number that happens to match the new one, and the mutated version would let its write land on a different workspace entirely, mixing records from two data sets. `tests/storage.test.ts:171` is named for this: "old identity cannot overwrite a replacement even if a revision is forged equal".
</details>

## Drill 5: predict the result

Given a workspace with one income transaction of `amountCents: 1050`, `openingPaidCents: 0`, dated `2026-09-09`, and no payments yet, state what each call returns or throws.

1. `applyCommand(w, w.revision, { type: "payment", transactionId: t.id, date: "2026-09-09", amountCents: 301, notes: "" })`
2. then, on the *returned* workspace, the same command with `amountCents: 750`
3. then, on the original `w` object, the same command with `amountCents: 301`
4. `applyCommand(w, w.revision, { type: "payment", transactionId: t.id, date: "2026-09-08", amountCents: 100, notes: "" })`
5. `applyCommand(w, w.revision, { type: "payment", transactionId: t.id, date: "2026-09-09", amountCents: 0, notes: "" })`

<details><summary>Answers</summary>

1. Succeeds. A new workspace with one payment row, `t.version` incremented at `src/lib/ledger-domain.ts:213`, revision incremented and an activity entry appended. `paid` is 301, receivables 749.
2. Throws `LedgerError("Payments cannot exceed a transaction amount.")` from `src/lib/ledger-schema.ts:301`, because 301 + 750 = 1051 against 1050. Nothing is added: the caller still holds the value returned by step 1, unmodified.
3. Throws a conflict error from `src/lib/ledger-domain.ts:90`, "Another tab changed this workspace", because `w.revision` no longer equals the revision that step 1 produced. The original object was never mutated, which is why the comparison is meaningful.
4. Throws "Payment date precedes its transaction." from `src/lib/ledger-schema.ts:307`. The payment command itself accepts the date; aggregate validation rejects it.
5. Throws a Zod error, not a `LedgerError`. `amountCents` is `cents.refine((n) => n > 0)` at `src/lib/ledger-domain.ts:204`, so zero fails at the command schema before any business rule runs. `tests/domain.test.ts:158` asserts the throw for 0 without matching a message, precisely because the class differs.
</details>

## Drill 6: review this diff

A teammate proposes this change to make big workspaces feel faster. Find the defects.

```diff
--- a/src/lib/ledger-storage.ts
+++ b/src/lib/ledger-storage.ts
@@
-  command(reference: Expected, command: Command): Promise<Workspace> {
-    return this.write(reference, (current) => {
-      if (!current) throw new LedgerError("Workspace is missing.");
-      return applyCommand(current, reference.revision, command);
-    });
+  async command(reference: Expected, command: Command): Promise<Workspace> {
+    const current = await this.read();
+    if (!current) throw new LedgerError("Workspace is missing.");
+    const next = applyCommand(current, reference.revision, command);
+    return this.write(reference, () => next);
   }
@@
-          const candidate = change(current);
-          result = validateWorkspace(candidate);
+          const candidate = change(current);
+          result = candidate;
           if (backup) {
```

<details><summary>Three defects</summary>

**1. The read is no longer inside the write transaction.** The real design reads `store.get("current")` inside the same readwrite transaction at `src/lib/ledger-storage.ts:140` and compares against that value. Here `read()` opens its own readonly transaction, so another connection can commit between the read and the write. The revision check at line 151 still runs against the fresh in-transaction value, so this does not corrupt data, but the expensive `applyCommand` work is now done against a snapshot that may already be dead, and the conflict surfaces later and less clearly.

**2. `await` between the transaction's opening and its put.** `write` opens the transaction and issues `store.get`; the `change` callback must be synchronous, which is why the comment at line 163 says so. The new `command` does its awaiting before calling `write`, so this particular arrangement survives, but it establishes the pattern that the next person will copy inside the callback, where it deactivates the transaction and throws `TransactionInactiveError`. Ask for the comment to be strengthened into a rule, or for `read()` not to be reachable from this path at all.

**3. Dropping the second `validateWorkspace`.** The diff trusts `change` to return a valid workspace. That removes the guarantee for the `replace` and `initialize` callers too, since `write` is shared: `replace` at line 113 builds a new object by spreading a validated candidate over a fresh `workspaceId` and `revision`, and the re-validation is what proves the spread result is still consistent. Delete it and the only remaining check is Zod inside `applyCommand`'s own input validation, which ran on the *previous* state.

A fourth thing worth saying out loud: the diff claims a performance win with no measurement, and the documented ceiling is 2,000 rows per collection with an 8 MiB workspace. Ask for a number before trading a correctness property.
</details>
