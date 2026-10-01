# Contracts, exact values and accepted changes

A TypeScript type disappears at runtime. JSON from a file, localStorage or IndexedDB can be malformed, outdated or edited outside the application. `workspaceSchema` uses strict Zod objects, bounded arrays and concrete field constraints. `validateWorkspace` then checks relationships that a single record cannot establish: contacts must exist, payments must point to transactions, stock movements must point to items, and recurring reminders must retain valid parent history.

Consider a transaction with a valid-looking `contactId` string that names no contact. Its shape is valid, but its business relationship is not. Rejecting that workspace is preferable to clearing the reference, because clearing it changes the meaning of historical records. The same rule blocks deleting equipment that a daily log references.

## Decimal strings are not binary money

The form receives strings such as `10.50`. `decimal(value, 2)` verifies the decimal grammar and constructs the integer 1050 from its digits. It does not rely on `parseFloat(value) * 100` followed by optimistic rounding. Inputs such as `1e2`, a blank, `NaN`, or a third fractional currency digit are rejected. Stock uses scale 3: `2.375 kg` becomes 2375 thousandths.

| Event                 | Commitment | Settlement | Cash impact |
| --------------------- | ---------: | ---------: | ----------: |
| Create a sale         | 1050 cents |          0 |           0 |
| Receive a payment     |  unchanged |  301 cents |        +301 |
| Receive the remainder |  unchanged |  749 cents |        +749 |

The outstanding amount is `amountCents - paid(workspace, transactionId)`. Payments cannot exceed the current total. An expense uses the same settlement model, but its accepted payments reduce cash and its outstanding amount contributes to payables. Combining both directions into one “owed” number would conceal useful information.

## The compare-and-set write, in code

`src/lib/ledger-storage.ts:126`. Read it top to bottom once: one transaction, a `get`, the revision comparison, the synchronous `change`, validation, the optional backup, the `put`, and the abort path that carries the reason out.

```typescript
  private write(
    reference: Expected | null,
    change: (current: Workspace | null) => Workspace,
    backup?: { raw?: string; reason: string },
  ): Promise<Workspace> {
    return new Promise((resolve, reject) => {
      let result: Workspace;
      let failure: unknown;
      const tx = this.db.transaction(
        backup ? ["workspace", "backups"] : ["workspace"],
        "readwrite",
        { durability: "strict" },
      );
      const store = tx.objectStore("workspace");
      const request = store.get("current");
      const abort = (error: unknown) => {
        failure = error;
        tx.abort();
      };
      request.onsuccess = () => {
        try {
          const current =
            request.result === undefined
              ? null
              : validateWorkspace(request.result);
          if (
            reference === null
              ? current !== null
              : !current ||
                current.workspaceId !== reference.workspaceId ||
                current.revision !== reference.revision
          )
            throw new LedgerError(
              "Another tab changed the workspace. Refresh and review your retained draft.",
              "conflict",
            );
          const candidate = change(current);
          // The callback must be synchronous; unrelated awaited work can deactivate IDB transactions.
          result = validateWorkspace(candidate);
          if (backup) {
            const backups = tx.objectStore("backups");
            const count = backups.count();
            count.onsuccess = () => {
              try {
                if (count.result >= 20)
                  throw new LedgerError(
                    "The 20 retained recovery snapshots are full. Export them and use a separate workspace before another replacement.",
                  );
                backups.add({
                  id: crypto.randomUUID(),
                  at: new Date().toISOString(),
                  reason: backup.reason,
                  raw: backup.raw ?? JSON.stringify(current),
                } satisfies Backup);
                store.put(result, "current");
              } catch (error) {
                abort(error);
              }
            };
          } else store.put(result, "current");
        } catch (error) {
          abort(error);
        }
      };
      tx.onabort = () =>
        reject(
          failure ??
            new LedgerError(
              "Storage did not accept this change. Your draft is retained; export a backup and check available browser storage.",
              "storage",
            ),
        );
```

## Exact decimals, in code

`src/lib/ledger-schema.ts:366`. The string is checked against a pattern first, then split into whole and fraction and turned into an integer count of the smallest unit. No `parseFloat`, no `toFixed`.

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

## Stock is a derivation, not a second editable total

An item has `openingMilli`. Every accepted adjustment contributes `deltaMilli`. Current stock is their sum. Starting at 2500 and removing 125 gives 2375; trying to remove 2501 from an unchanged 2500 must reject. Clamping the result to zero while recording a movement of -2501 would create contradictory history.

Opening quantity and units become fixed after movement history exists. A recount is another adjustment with a reason. This preserves a trace, although it is not a complete warehouse valuation or accounting system. Correction workflows, lot tracking or historical cost layers would require additional models and invariants.

## Revision conflicts are part of normal use

Two tabs can read revision 8. Tab A saves first and creates revision 9. Tab B must not silently replace it with its version of revision 8. The repository reads and checks the latest revision inside a read/write transaction, so the check and write cannot be separated by a competing transaction.

Workspace identity also matters. A reviewed restore can replace the entire dataset. An old draft must not be treated as belonging to the new dataset merely because a revision number happens to match. The repository compares both fields. Record versions help display accepted edits, while the whole-workspace revision makes conflict detection deliberately conservative: unrelated edits can conflict too.

## Migration is an information problem

The old partial-payment label did not contain the amount paid. No algorithm can recover that missing fact from the label. Migration requires explicit reconciliation from actual records, preserves the original raw text, and records prior paid amounts as opening settlements with unknown payment dates. Similarly, stock opening is reconstructed from current quantity minus preserved movements. Explain these assumptions in a review; do not present them as newly discovered historical facts.

## Glossary

*Aggregate invariant*: a rule that spans several records (payments never exceed their transaction) and is checked on the whole workspace before a write. *Command / reducer*: `applyCommand` takes the current workspace and a command and returns the next workspace; nothing else mutates state. *Expected revision*: the revision the tab last saw; the write refuses if storage has moved on. *Compare-and-set*: read, compare the expected revision, write in one transaction. *IndexedDB transaction lifetime*: a transaction auto-commits when no requests are pending, so an `await` on unrelated work deactivates it. *`durability: "strict"`*: ask the browser to flush to disk before reporting success. *BroadcastChannel*: how tabs tell each other the workspace changed. *Schema migration*: `ledger-migration.ts` upgrading an older stored shape before validation. *Recovery snapshot*: the backup row written before a reviewed replacement (20 retained).

