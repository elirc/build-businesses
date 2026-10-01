> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Good First Tickets

Each ticket is scoped to be useful, low-risk, and aligned with current patterns.

## Ticket 1: Add Validation Message For Blank Money Description

**Difficulty:** Easy
**Estimated time:** 1-2 hours
**Skills practiced:** React state, validation UX.
**Story:** As a user, I want to know why a money record did not save so that I can fix it.
**Why this is a good contribution:** It improves an existing silent no-op at `src/components/LocalOperationsApp.tsx:865-868`.
**Acceptance criteria:**
- [ ] Blank description shows a visible message.
- [ ] Valid transaction still saves.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:851-896` - money draft and save.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx` - add local error state in `MoneyView`.
**Implementation plan:**
1. Add error state in `MoneyView`.
2. Set error before early return.
3. Clear error on successful save.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
if (!description) setError("Add a short description.");
```
**What could go wrong:** Error persists after success.
**Suggested checks:** `npm run lint`, `npm run build`.
**Review questions:** Is the message specific and visible near the form?

## Ticket 2: Add Validation Message For Invalid Amount

**Difficulty:** Easy
**Estimated time:** 1-2 hours
**Skills practiced:** Form validation, numeric parsing.
**Story:** As a user, I want invalid amounts explained so that I can correct the record.
**Why this is a good contribution:** `toNumber` maps invalid input to `0` at `src/components/LocalOperationsApp.tsx:167-170`, and `addTransaction` silently returns at `src/components/LocalOperationsApp.tsx:865-868`.
**Acceptance criteria:**
- [ ] Non-numeric amount shows a visible message.
- [ ] Zero amount behavior is explicit.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:167-170` - conversion.
- `src/components/LocalOperationsApp.tsx:865-868` - validation.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx` - money validation.
**Implementation plan:**
1. Replace truthy amount check with explicit parse result.
2. Add message for invalid amount.
3. Keep successful save behavior unchanged.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
const amount = parseAmount(draft.amount);
if (!amount.ok) setError("Enter a valid amount.");
```
**What could go wrong:** Accidentally rejecting valid decimals.
**Suggested checks:** `npm run lint`, `npm run build`.
**Review questions:** Are `0`, negative numbers, and decimals intentionally handled?

## Ticket 3: Add Confirmation Before Operation Switch

**Difficulty:** Easy
**Estimated time:** 2-3 hours
**Skills practiced:** Data-loss UX, event handling.
**Story:** As a user, I want a warning before switching operation templates so I do not lose records.
**Why this is a good contribution:** `changeOperation` creates a fresh ledger at `src/components/LocalOperationsApp.tsx:261-274`.
**Acceptance criteria:**
- [ ] Switching operation asks for confirmation when non-seed records exist.
- [ ] Cancel keeps current ledger.
- [ ] Confirm switches template.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:261-274` - reset behavior.
- `src/components/LocalOperationsApp.tsx:367-388` - operation buttons.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx` - confirmation guard.
**Implementation plan:**
1. Detect whether ledger differs from seed counts.
2. Prompt before calling `createInitialLedger`.
3. Keep sidebar behavior unchanged after confirmation.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
if (hasUserRecords && !confirm("Switch and reset sample data?")) return;
```
**What could go wrong:** Prompt appears for untouched seed data.
**Suggested checks:** Manual switch with and without added record, lint/build.
**Review questions:** Is the data-loss language clear?

## Ticket 4: Show Inventory Movement History

**Difficulty:** Easy
**Estimated time:** 2-4 hours
**Skills practiced:** Rendering derived records.
**Story:** As a user, I want to see recent stock changes so I can audit inventory.
**Why this is a good contribution:** Movements are recorded at `src/components/LocalOperationsApp.tsx:1099-1109` but not surfaced.
**Acceptance criteria:**
- [ ] Inventory view shows recent movements.
- [ ] Movement reason, date, item, and change are visible.
- [ ] Empty state appears when no movements exist.
**Read these anchors first:**
- `src/lib/local-business.ts:46-53` - movement type.
- `src/components/LocalOperationsApp.tsx:1088-1111` - movement write.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx` - inventory panel.
**Implementation plan:**
1. Add movement list below stock cards.
2. Join movement `itemId` to inventory item name.
3. Show fallback for missing item.
**Illustrative fake-code shape:**
```tsx
// Illustrative fake code: adapt to the repo.
movements.map((movement) => <MovementRow key={movement.id} />)
```
**What could go wrong:** Dangling `itemId` crashes rendering.
**Suggested checks:** Add/use stock and confirm movement appears.
**Review questions:** Is movement history sorted predictably?

## Ticket 5: Add "Use 5" And "Add 5" Stock Buttons

**Difficulty:** Easy
**Estimated time:** 1-2 hours
**Skills practiced:** Reusing handlers, state updates.
**Story:** As a user with bulk stock changes, I want quick +/-5 controls.
**Why this is a good contribution:** It extends existing stock buttons at `src/components/LocalOperationsApp.tsx:1193-1210`.
**Acceptance criteria:**
- [ ] Buttons update quantity by five.
- [ ] Movements record `5` or `-5`.
- [ ] Quantity never falls below zero.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:1088-1111` - stock adjustment.
- `src/components/LocalOperationsApp.tsx:1193-1210` - buttons.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx` - inventory card buttons.
**Implementation plan:**
1. Add two buttons calling `adjustStock(item, -5)` and `adjustStock(item, 5)`.
2. Keep layout stable.
3. Confirm movement changes.
**Illustrative fake-code shape:**
```tsx
// Illustrative fake code: adapt to the repo.
<button onClick={() => adjustStock(item, 5)}>Add 5</button>
```
**What could go wrong:** Too many buttons crowd mobile layout.
**Suggested checks:** Mobile width visual check, lint/build.
**Review questions:** Is there a better compact control?

## Ticket 6: Add Template Completeness Check Script

**Difficulty:** Medium
**Estimated time:** 3-5 hours
**Skills practiced:** Static checks, domain invariants.
**Story:** As a maintainer, I want templates validated so new operation types are complete.
**Why this is a good contribution:** Templates must satisfy `OperationTemplate` at `src/lib/local-business.ts:94-108`, but semantic completeness is not tested.
**Acceptance criteria:**
- [ ] Script checks each template has categories, inventory, assets, reminders.
- [ ] Failing script exits nonzero.
- [ ] Command is documented.
**Read these anchors first:**
- `src/lib/local-business.ts:94-108` - template contract.
- `src/lib/local-business.ts:118-471` - templates.
**Files likely touched:**
- New script file.
- `package.json` - script addition.
- Docs command cheatsheet.
**Implementation plan:**
1. Add a Node/TypeScript script.
2. Import templates.
3. Validate required arrays.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
for (const template of operationTemplates) assert(template.inventory.length > 0);
```
**What could go wrong:** Script cannot import TS without runner setup.
**Suggested checks:** Run new script, lint/build.
**Review questions:** Is the added tooling worth its dependency cost?

## Ticket 7: Add A Market Vendor Template

**Difficulty:** Medium
**Estimated time:** 2-4 hours
**Skills practiced:** Type-driven feature addition.
**Story:** As a user running a small market stall, I want a starter template that fits my operation.
**Why this is a good contribution:** It follows the template-driven variant pattern.
**Acceptance criteria:**
- [ ] New operation type compiles.
- [ ] Template includes stock, assets, reminders, categories.
- [ ] Sidebar icon and short label work.
**Read these anchors first:**
- `src/lib/local-business.ts:3-8` - operation union.
- `src/lib/local-business.ts:118-471` - examples.
- `src/components/LocalOperationsApp.tsx:133-139` - icon map.
**Files likely touched:**
- `src/lib/local-business.ts`
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Add `market_vendor` to union.
2. Add template.
3. Add icon mapping.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
id: "market_vendor",
label: "Market Vendor",
```
**What could go wrong:** Missing icon map breaks `Record<OperationType, ...>`.
**Suggested checks:** Lint/build, click template.
**Review questions:** Are defaults realistic and non-generic?

## Ticket 8: Add Completed Date To Reminders

**Difficulty:** Medium
**Estimated time:** 3-5 hours
**Skills practiced:** Schema evolution, UI state.
**Story:** As a user, I want to know when a reminder was completed.
**Why this is a good contribution:** Reminder toggle at `src/components/LocalOperationsApp.tsx:1430-1437` currently stores only status.
**Acceptance criteria:**
- [ ] Reminder type has optional completed date.
- [ ] Toggling done records date.
- [ ] UI displays completed date.
**Read these anchors first:**
- `src/lib/local-business.ts:75-82` - reminder type.
- `src/components/LocalOperationsApp.tsx:1430-1437` - toggle.
**Files likely touched:**
- `src/lib/local-business.ts`
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Add optional field.
2. Update toggle behavior.
3. Render date for done reminders.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
completedAt: status === "done" ? todayIso() : ""
```
**What could go wrong:** Old localStorage records lack field; keep optional.
**Suggested checks:** Toggle reminders, reload page.
**Review questions:** Should reopening clear `completedAt`?

## Ticket 9: Add Asset Delete With Safe Log Policy

**Difficulty:** Medium
**Estimated time:** 4-6 hours
**Skills practiced:** Referential integrity, UX confirmation.
**Story:** As a user, I want to remove assets without breaking old daily logs.
**Why this is a good contribution:** Logs can link to assets through `linkedAssetId` at `src/lib/local-business.ts:71`.
**Acceptance criteria:**
- [ ] Delete policy is documented in PR.
- [ ] Existing logs remain readable.
- [ ] User confirms before delete.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:813-815` - asset lookup.
- `src/components/LocalOperationsApp.tsx:1219-1395` - assets view.
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Choose detach or soft-delete.
2. Add confirmation.
3. Update logs if detaching.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
logs: current.logs.map((log) => log.linkedAssetId === id ? { ...log, linkedAssetId: "" } : log)
```
**What could go wrong:** Dangling IDs hide historical context.
**Suggested checks:** Create linked log, delete asset, read log.
**Review questions:** Is soft-delete better for audit history?

## Ticket 10: Extract `formatMoney` To Utility

**Difficulty:** Easy
**Estimated time:** 1-2 hours
**Skills practiced:** Behavior-preserving refactor.
**Story:** As a maintainer, I want money formatting isolated for future tests.
**Why this is a good contribution:** `formatMoney` is used across views and lives in the large component at `src/components/LocalOperationsApp.tsx:172-181`.
**Acceptance criteria:**
- [ ] Helper moved with no behavior change.
- [ ] Imports updated.
- [ ] Build passes.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:172-181`
**Files likely touched:**
- New utility file.
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Create utility module.
2. Export helper.
3. Import in component.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
export const formatMoney = (value: number, currency: string) => ...
```
**What could go wrong:** Refactor accidentally changes formatting.
**Suggested checks:** Lint/build, compare dashboard visually.
**Review questions:** Is this extraction worth it without tests?

## Ticket 11: Extract `isDueSoon` To Utility

**Difficulty:** Easy
**Estimated time:** 1-2 hours
**Skills practiced:** Date helper extraction.
**Story:** As a maintainer, I want due-date logic testable.
**Why this is a good contribution:** `isDueSoon` is pure-ish but tied to current date at `src/components/LocalOperationsApp.tsx:184-189`.
**Acceptance criteria:**
- [ ] Helper moved.
- [ ] Call sites updated.
- [ ] Future test seam documented.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:184-189`
**Files likely touched:**
- New utility file.
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Move helper.
2. Consider accepting `today` parameter in future.
3. Preserve behavior now.
**Illustrative fake-code shape:**
```ts
// Illustrative fake code: adapt to the repo.
isDueSoon(date, todayIso())
```
**What could go wrong:** Time-zone behavior changes.
**Suggested checks:** Lint/build.
**Review questions:** Should date math be tested before changing signature?

## Ticket 12: Improve README For Actual App

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Documentation, command accuracy.
**Story:** As a new contributor, I want the README to describe LocalOps Ledger.
**Why this is a good contribution:** README is still default Next.js text at `README.md:1-36`.
**Acceptance criteria:**
- [ ] README names LocalOps Ledger.
- [ ] Includes commands from `package.json:5-10`.
- [ ] Mentions localStorage persistence.
**Read these anchors first:**
- `README.md:1-36`
- `package.json:5-10`
**Files likely touched:**
- `README.md`
**Implementation plan:**
1. Replace starter copy.
2. Add concise project overview.
3. Add known limitations.
**Illustrative fake-code shape:**
```md
<!-- Illustrative fake markdown: adapt to the repo. -->
## LocalOps Ledger
```
**What could go wrong:** Overpromising features not implemented.
**Suggested checks:** Read links, run commands.
**Review questions:** Does it distinguish current and future features?

## Ticket 13: Add Empty States For Each View

**Difficulty:** Medium
**Estimated time:** 3-5 hours
**Skills practiced:** UI states, conditional rendering.
**Story:** As a user, I want clear empty states when I remove sample data.
**Why this is a good contribution:** `EmptyLine` exists at `src/components/LocalOperationsApp.tsx:1952-1958`.
**Acceptance criteria:**
- [ ] Money, logs, inventory, assets, reminders, reports have empty states.
- [ ] Empty states do not describe features in a marketing style.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:1952-1958`
- Feature views at `src/components/LocalOperationsApp.tsx:707-1638`
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Find list renders.
2. Add conditional empty states.
3. Keep layout stable.
**Illustrative fake-code shape:**
```tsx
// Illustrative fake code: adapt to the repo.
{rows.length === 0 ? <EmptyLine text="No records yet." /> : rows.map(...)}
```
**What could go wrong:** Empty state appears alongside rows.
**Suggested checks:** Clear arrays in devtools and inspect.
**Review questions:** Are messages useful and short?

## Ticket 14: Add Currency Help Text

**Difficulty:** Easy
**Estimated time:** 1 hour
**Skills practiced:** Small UX improvement.
**Story:** As a user, I want to know what currency format to enter.
**Why this is a good contribution:** Currency is uppercased and capped at 3 chars at `src/components/LocalOperationsApp.tsx:563-569`.
**Acceptance criteria:**
- [ ] Field explains 3-letter currency codes.
- [ ] Invalid code fallback remains safe.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:559-570`
- `src/components/LocalOperationsApp.tsx:172-181`
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Add short helper text.
2. Avoid layout shift.
3. Verify fallback still works.
**Illustrative fake-code shape:**
```tsx
// Illustrative fake code: adapt to the repo.
<p className="text-xs">Use codes like USD, KES, PHP.</p>
```
**What could go wrong:** Help text crowds the profile panel.
**Suggested checks:** Desktop and mobile visual check.
**Review questions:** Is the text globally understandable?

## Ticket 15: Make Future Mode Switch Visible On Mobile

**Difficulty:** Medium
**Estimated time:** 2-4 hours
**Skills practiced:** Responsive UI.
**Story:** As a mobile user, I want to access growing and enterprise shells.
**Why this is a good contribution:** `ModeSwitch` is hidden until `md` at `src/components/LocalOperationsApp.tsx:445`.
**Acceptance criteria:**
- [ ] Mobile users can enter future mode shells.
- [ ] Header remains uncluttered.
- [ ] Desktop behavior remains unchanged.
**Read these anchors first:**
- `src/components/LocalOperationsApp.tsx:431-465`
- `src/components/LocalOperationsApp.tsx:1640-1759`
**Files likely touched:**
- `src/components/LocalOperationsApp.tsx`
**Implementation plan:**
1. Add compact mobile mode control.
2. Reuse `changeMode`.
3. Test small viewport.
**Illustrative fake-code shape:**
```tsx
// Illustrative fake code: adapt to the repo.
<select value={activeMode} onChange={...}>...</select>
```
**What could go wrong:** Header text overlaps on narrow screens.
**Suggested checks:** Mobile width manual check, lint/build.
**Review questions:** Is a select, menu, or segmented control best here?

