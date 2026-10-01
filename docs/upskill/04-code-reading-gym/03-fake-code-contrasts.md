> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Fake Code Contrasts

## Contrast 1: Coupling UI Shape To Domain Shape

```ts
// Illustrative fake code: not from this repo.
const [transaction, setTransaction] = useState<Transaction>({
  amount: "", // wrong: domain amount is a number
});
```

Better:

```ts
// Illustrative fake code: not from this repo.
const [draft, setDraft] = useState<DraftTransaction>({ amount: "" });
const amount = parseAmount(draft.amount);
```

Repo pattern: draft types at `src/components/LocalOperationsApp.tsx:63-106`.

## Contrast 2: Trusting Parsed JSON

```ts
// Illustrative fake code: not from this repo.
return JSON.parse(saved) as LedgerData;
```

This resembles the current risk at `src/components/LocalOperationsApp.tsx:161`. Better future shape:

```ts
// Illustrative fake code: not from this repo.
const parsed: unknown = JSON.parse(saved);
return parseLedgerData(parsed);
```

## Contrast 3: Missing Permission Filter

```ts
// Illustrative fake code: not from this repo.
const ledger = await db.ledger.findUnique({ where: { id } });
```

Better:

```ts
// Illustrative fake code: not from this repo.
const ledger = await db.ledger.findFirst({ where: { id, workspaceId: session.workspaceId } });
```

Repo tie-in: no server permissions exist yet; see `src/components/LocalOperationsApp.tsx:219-223` for local-only persistence.

## Contrast 4: N+1 Asset Lookup

```ts
// Illustrative fake code: not from this repo.
logs.map(async (log) => ({ ...log, asset: await getAsset(log.linkedAssetId) }));
```

Better:

```ts
// Illustrative fake code: not from this repo.
const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
```

Repo tie-in: current in-memory lookup is at `src/components/LocalOperationsApp.tsx:813-815`. Fine locally, but server versions should batch.

## Contrast 5: Stale State

```ts
// Illustrative fake code: not from this repo.
setLedger({ ...ledger, transactions: [newTxn, ...ledger.transactions] });
```

Better:

```ts
// Illustrative fake code: not from this repo.
setLedger((current) => ({ ...current, transactions: [newTxn, ...current.transactions] }));
```

Repo pattern: `src/components/LocalOperationsApp.tsx:869-885`.

## Contrast 6: Swallowing Errors

```ts
// Illustrative fake code: not from this repo.
try { save(); } catch {}
```

Better:

```ts
// Illustrative fake code: not from this repo.
try { save(); } catch (error) { setSaveError(toUserMessage(error)); }
```

Repo risk: localStorage write at `src/components/LocalOperationsApp.tsx:219-223` has no error handling yet.

## Contrast 7: Public Contract Change

```ts
// Illustrative fake code: not from this repo.
type Transaction = { amountText: string };
```

Better: migrate carefully from `amount: number`, defined at `src/lib/local-business.ts:30`.

## Contrast 8: Side Effect In Render

```ts
// Illustrative fake code: not from this repo.
localStorage.setItem(key, JSON.stringify(ledger));
return <main />;
```

Better: use an effect, as the repo does at `src/components/LocalOperationsApp.tsx:219-223`.

