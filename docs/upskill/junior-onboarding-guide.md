> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Junior SWE Onboarding Guide

This guide gets a junior engineer productive in this codebase without asking them to absorb the full upskill curriculum on day one. It is written for someone who knows basic JavaScript/React and is learning how to work safely in a real codebase.

## What This Project Is

LocalOps Ledger is a Next.js/React/TypeScript app for very small real-world businesses: pig raising, rice milling, crop farming, food stands, and custom local operations. The app tracks daily notes, money records, inventory, assets, reminders, and reports. The current implementation is browser-only: records live in React state and are persisted to `localStorage`. There is no backend, database, auth, CI workflow, or test suite yet.

Start with these anchors:

- `src/app/page.tsx:1-5` - route entry that renders the app.
- `src/app/layout.tsx:15-33` - page metadata and root layout.
- `src/lib/local-business.ts:1-108` - domain types.
- `src/lib/local-business.ts:480-533` - initial ledger creation.
- `src/components/LocalOperationsApp.tsx:201-330` - main app state and view routing.
- `src/components/LocalOperationsApp.tsx:707-1759` - feature views.

## Day 0: Run The App

From the repo root:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

Before making changes, confirm the existing checks:

```bash
npm run lint
npm run build
```

Scripts are defined in `package.json:5-10`.

## The Mental Model

Think of the app as four layers:

| Layer | What it owns | Where to look |
| --- | --- | --- |
| Next route/layout | App shell, metadata, route entry. | `src/app/page.tsx:1-5`, `src/app/layout.tsx:15-33` |
| Domain model | Types, operation templates, seed ledger. | `src/lib/local-business.ts:1-533` |
| App state | Current ledger, selected view, selected mode, persistence. | `src/components/LocalOperationsApp.tsx:201-330` |
| Feature views | Forms and UI for daily log, money, inventory, assets, reminders, reports. | `src/components/LocalOperationsApp.tsx:707-1759` |

The most important idea: `LedgerData` is the source-of-truth object. It is defined at `src/lib/local-business.ts:84-92` and stored in browser `localStorage` through `src/components/LocalOperationsApp.tsx:219-223`.

## Core Vocabulary

| Term | Meaning | Anchor |
| --- | --- | --- |
| `BusinessMode` | Simple local, growing local, or small enterprise mode. | `src/lib/local-business.ts:1` |
| `OperationType` | Pig raising, rice mill, crop farming, food stand, or custom. | `src/lib/local-business.ts:3-8` |
| `LedgerData` | Full persisted app data object. | `src/lib/local-business.ts:84-92` |
| `Transaction` | Money in/out record. | `src/lib/local-business.ts:24-34` |
| `InventoryItem` | Stock item with quantity and low-stock threshold. | `src/lib/local-business.ts:36-44` |
| `Asset` | Animal batch, machine, tool, field, stand, or equipment. | `src/lib/local-business.ts:55-64` |
| `DailyLog` | Daily activity/note record. | `src/lib/local-business.ts:66-73` |
| `Reminder` | Open/done reminder. | `src/lib/local-business.ts:75-82` |
| `OperationTemplate` | Starter categories, inventory, assets, and reminders. | `src/lib/local-business.ts:94-108` |

## First Reading Path

Read these in order:

1. `package.json:5-25`
   - Look for scripts and dependencies.
   - Do not worry about `package-lock.json` yet.

2. `src/app/page.tsx:1-5`
   - Notice that the route is intentionally tiny.

3. `src/lib/local-business.ts:1-108`
   - Learn the data shapes before reading UI.

4. `src/lib/local-business.ts:480-533`
   - See how the default sample ledger is created.

5. `src/components/LocalOperationsApp.tsx:201-223`
   - Understand state initialization and localStorage persistence.

6. `src/components/LocalOperationsApp.tsx:227-252`
   - Understand derived totals.

7. `src/components/LocalOperationsApp.tsx:291-330`
   - Understand view selection.

8. `src/components/LocalOperationsApp.tsx:842-896`
   - Trace a money record from draft form to ledger state.

9. `src/components/LocalOperationsApp.tsx:1052-1111`
   - Trace inventory creation and stock adjustment.

10. `src/components/LocalOperationsApp.tsx:1640-1759`
    - Understand that larger business modes are future shells, not complete features.

## First Feature Trace: Add A Money Record

Open these files:

- `src/lib/local-business.ts:24-34`
- `src/components/LocalOperationsApp.tsx:851-896`
- `src/components/LocalOperationsApp.tsx:227-252`
- `src/components/LocalOperationsApp.tsx:1531-1604`

Trace:

| Step | Code | What happens |
| --- | --- | --- |
| Draft starts | `src/components/LocalOperationsApp.tsx:851-860` | Form data is stored as strings. |
| User submits | `src/components/LocalOperationsApp.tsx:865-868` | Amount and description are minimally validated. |
| Ledger updates | `src/components/LocalOperationsApp.tsx:869-885` | New transaction is prepended. |
| Form resets | `src/components/LocalOperationsApp.tsx:886-895` | Draft clears for another entry. |
| Dashboard updates | `src/components/LocalOperationsApp.tsx:227-252` | Totals are recalculated from transactions. |
| Reports update | `src/components/LocalOperationsApp.tsx:1539-1548` | Category totals are recalculated. |

Pause and predict:

- What happens if the amount is `"abc"`?
- What happens if the description is blank?
- Where would you add a user-visible validation message?

## First Feature Trace: Adjust Inventory

Open these files:

- `src/lib/local-business.ts:36-53`
- `src/components/LocalOperationsApp.tsx:1059-1111`
- `src/components/LocalOperationsApp.tsx:237-239`
- `src/components/LocalOperationsApp.tsx:1166-1215`

Trace:

| Step | Code | What happens |
| --- | --- | --- |
| Draft starts | `src/components/LocalOperationsApp.tsx:1059-1066` | Form data is held as strings. |
| Add item | `src/components/LocalOperationsApp.tsx:1068-1086` | New inventory item is prepended. |
| Use/add stock | `src/components/LocalOperationsApp.tsx:1088-1111` | Quantity changes and a movement record is appended. |
| Low stock | `src/components/LocalOperationsApp.tsx:237-239` | Items at or below reorder level are flagged. |

Important noticing: movement records are stored, but the UI does not show a movement history yet. That is documented as a small contribution opportunity in `docs/upskill/06-contribution-practice/01-good-first-tickets.md`.

## How To Make A Safe Change

Before editing:

1. Identify the owner file.
2. Identify the data shape.
3. Find the existing pattern.
4. Make the smallest useful change.
5. Run `npm run lint` and `npm run build`.

Good first changes:

- Add a realistic transaction category to a template in `src/lib/local-business.ts:126-129` or `src/lib/local-business.ts:207-210`.
- Add user-visible validation feedback near `src/components/LocalOperationsApp.tsx:865-868`.
- Add a short README update based on real scripts in `package.json:5-10`.
- Surface recent inventory movements written at `src/components/LocalOperationsApp.tsx:1099-1109`.

Avoid as first changes:

- Adding a backend.
- Replacing the state model.
- Splitting the whole component file.
- Building phase-two features before stabilizing phase one.
- Changing `LedgerData` without thinking about old localStorage records.

## Common Pitfalls

### Pitfall 1: Trusting TypeScript Too Much

TypeScript checks source code, not old browser data. `JSON.parse(saved) as LedgerData` at `src/components/LocalOperationsApp.tsx:161` is a cast, not validation.

### Pitfall 2: Forgetting Form Values Are Strings

Draft form fields use strings. Numeric fields are converted with `toNumber` at `src/components/LocalOperationsApp.tsx:167-170`.

### Pitfall 3: Changing Templates And Thinking Existing Data Migrates

Templates seed new ledgers through `createInitialLedger` at `src/lib/local-business.ts:480-533`. Changing a template does not automatically migrate saved localStorage data.

### Pitfall 4: Treating Future Modes As Finished Features

Future modes route through `FutureMode` at `src/components/LocalOperationsApp.tsx:1640-1759`, but those screens are shells. They are not real customer/supplier/team workflows yet.

### Pitfall 5: Refactoring Too Early

`LocalOperationsApp.tsx` is large, but a broad split can create churn. Prefer small behavior-preserving moves when a real change needs them.

## First Week Plan

### Day 1: Orientation

- Run the app.
- Read the first 10 files listed above.
- Trace money and inventory flows.
- Write down three things that are implemented and three things that are not implemented.

### Day 2: Domain Model

- Study `src/lib/local-business.ts:1-108`.
- Pick one type and find every view that uses it.
- Explain how `OperationTemplate` creates starter data.

### Day 3: React State

- Study `src/components/LocalOperationsApp.tsx:201-330`.
- Explain why totals are derived, not stored.
- Explain how localStorage persistence works.

### Day 4: One Small Fix

- Pick a low-risk issue, such as a validation message or README update.
- Make the smallest change.
- Run checks.

### Day 5: Review And Teach Back

Prepare a short walkthrough:

- What is `LedgerData`?
- How does a money record get saved?
- What are the biggest current risks?
- What would you test first?

## First PR Checklist

Before opening a PR:

- [ ] I can explain why the change is useful.
- [ ] I touched the smallest reasonable set of files.
- [ ] I followed an existing pattern.
- [ ] I did not change `LedgerData` casually.
- [ ] I ran `npm run lint`.
- [ ] I ran `npm run build`.
- [ ] My PR description includes what changed, why, how tested, and risks.

Use the PR guide in `docs/upskill/07-career-and-collaboration/02-writing-prs-and-rfcs.md`.

## When You Get Stuck

Ask for help with this shape:

```md
I am working on [task].
I read [file anchors].
I expected [behavior].
I observed [behavior].
I tried [checks].
My current hypothesis is [hypothesis].
Can you help me decide [specific question]?
```

This shows that you are not outsourcing thinking; you are asking for a targeted review of your reasoning.

## Deeper Follow-Up Reading

- `docs/upskill/00-fast-track.md` - fast weekend path.
- `docs/upskill/01-codebase-cartography/05-key-flows.md` - detailed flow traces.
- `docs/upskill/03-architecture-and-patterns/06-architecture-critique.md` - architecture risks and growth path.
- `docs/upskill/08-reference/overengineering-audit.md` - what to simplify or avoid overbuilding.
- `docs/upskill/06-contribution-practice/01-good-first-tickets.md` - first contribution ideas.

## Onboarding Completion Criteria

A junior engineer is "up to speed" when they can:

- Run and build the app locally.
- Explain the app in five sentences.
- Trace money and inventory flows from form to persisted ledger.
- Make one safe, small change using existing patterns.
- Name at least three current limitations: no tests, no backend persistence, no auth.
- Explain one risk of changing `LedgerData`.
- Write a clear PR description with checks and risks.

