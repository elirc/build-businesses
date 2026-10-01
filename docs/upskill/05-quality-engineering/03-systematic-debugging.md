> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Systematic Debugging

Method:

1. Reproduce.
2. Narrow layer.
3. Form one hypothesis.
4. Test cheaply.
5. Fix root cause.
6. Add or propose regression coverage.

## Scenario: Saved Data Disappears After Operation Switch

**Reproduction:** Enter a transaction, switch from Pigs to Mill.
**First question:** Is this persistence failure or intentional reset?
**Narrowing path:**
1. Check `changeOperation` at `src/components/LocalOperationsApp.tsx:261-274`.
2. Notice it calls `createInitialLedger`.
3. Check localStorage write at `src/components/LocalOperationsApp.tsx:219-223`.
**Likely root causes:** Intentional reset behavior without confirmation.
**Regression test to add:** Operation switch requires confirmation or preserves compatible records.
**Senior lesson:** Data-loss UX is a product contract.

## Scenario: Money Record Does Not Save

**Reproduction:** Enter no description or nonnumeric amount.
**First question:** Is it UI submit or validation?
**Narrowing path:** Inspect `src/components/LocalOperationsApp.tsx:865-868`.
**Useful probes:** Add temporary console log around parsed amount.
**Likely root causes:** `toNumber` returned `0`, or description trimmed empty.
**Regression test to add:** Validation messages for invalid amount/description.

## Scenario: Low Stock Alert Seems Wrong

**Reproduction:** Add stock item with reorder level higher than quantity.
**First question:** Is quantity stored correctly or alert calculation wrong?
**Narrowing path:**
1. Check parse at `src/components/LocalOperationsApp.tsx:1068-1086`.
2. Check low-stock filter at `src/components/LocalOperationsApp.tsx:237-239`.
**Likely root causes:** String-to-number conversion or unrealistic threshold.

## Scenario: Reminder Does Not Repeat

**Reproduction:** Mark a daily reminder done.
**First question:** Is repeat implemented or just displayed?
**Narrowing path:** Check `setStatus` at `src/components/LocalOperationsApp.tsx:1430-1437`.
**Likely root causes:** Repeat is only a label.
**Senior lesson:** Naming a field `repeat` creates user expectations.

## Scenario: App Opens With Defaults Instead Of Saved Data

**Reproduction:** Reload after editing, see brief default data or permanent default.
**First question:** Is hydration delayed or storage parse failing?
**Narrowing path:**
1. Check default state at `src/components/LocalOperationsApp.tsx:201-206`.
2. Check hydration at `src/components/LocalOperationsApp.tsx:208-217`.
3. Inspect localStorage key from `src/components/LocalOperationsApp.tsx:117`.
**Likely root causes:** Bad stored JSON, storage cleared, or browser privacy mode.

