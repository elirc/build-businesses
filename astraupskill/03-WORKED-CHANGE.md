# Worked change: recording an actual payment

The original money form stored a total and a status such as paid, owed or partial. Reports treated transaction totals as cash, even when no payment had happened. A partial label did not say whether 1.00 or 99.00 had been paid. This worked example shows how a user-facing correction travels through representation, business rules, persistence and presentation.

## Define the behavior first

A user records a sale of 10.50. It initially contributes 10.50 to income commitments and receivables, and zero to recorded cash. They receive 3.01 and add a payment dated on or after the sale date. Cash becomes 3.01 and receivables become 7.49. A later attempt to record 7.50 must fail because it would overpay by one cent. The failed operation must add neither a payment entry nor an activity entry.

That final sentence is the atomicity requirement. A test that only checks for an error message would miss a payment that was accidentally appended before the error. The implementation returns a validated clone and only persists the complete accepted result.

## Represent facts separately

The current transaction has `amountCents`, `openingPaidCents` and descriptive fields. New records start with zero opening settlement. The opening field exists for reviewed migration, where the old paid amount is known but its actual historical payment date is not. New settlement uses a separate payment record with a transaction reference, date, amount and notes.

This example uses the actual domain command shape:

```typescript
const command = {
  type: "payment" as const,
  transactionId: workspace.transactions[0].id,
  date: "2026-09-09",
  amountCents: 301,
  notes: "Cash counted at closing",
};
const saved = applyCommand(workspace, workspace.revision, command);
```

Use the date appropriate to the transaction in your exercise. An imported future-dated transaction cannot receive a payment before its own date. This is an implemented policy, not a general claim about every accounting system.

## Follow the checks

The command schema accepts a positive integer amount within the supported limit. The referenced transaction must exist. The result then passes `validateWorkspace`, which verifies payment references, dates and the total settlement cap. The activity event and transaction version increment are part of the same resulting workspace.

The UI converts the entered decimal through `parseDraft`; it does not accept a floating amount directly into the payment history. It sends the draft's expected workspace reference to `LedgerRepository.command`. Another tab's accepted payment changes the revision. A stale payment form therefore rejects before it can compete with the new outstanding balance.

## The overpayment invariant, in code

`src/lib/ledger-schema.ts:298`. This runs inside `validateWorkspace`, which runs inside the write transaction, so a payment that would exceed its transaction never reaches storage:

```typescript
  for (const t of w.transactions) {
    requireRef(w.contacts, t.contactId, "Transaction contact");
    if (paid(w, t.id) > t.amountCents)
      throw new LedgerError("Payments cannot exceed a transaction amount.");
  }
```

## Teach the failure path

Open two tabs, refresh both, and open a payment form for the same sale. Save 3.01 in the first tab. In the second, attempt another payment without refreshing. The stale form should remain visible. Refresh the records, compare the displayed settlement with your intended payment, and explicitly use the reviewed revision before saving. This is a user decision; blindly retrying a stale payment is unsafe.

Read the tests named “partial then final payments update exact outstanding and cash,” “overpayments and zero payments reject atomically,” and “expense settlements reduce cash and keep payables separate” in [domain.test.ts](../tests/domain.test.ts). Then read the transaction-abort test in [storage.test.ts](../tests/storage.test.ts). Together they establish both business arithmetic and accepted-write behavior.

For your own extension, design a payment reversal. Do not delete a settled payment and pretend it never existed. Define the correction reference, reason, amount limits, resulting cash effect and duplicate-reversal policy before implementing a form.
