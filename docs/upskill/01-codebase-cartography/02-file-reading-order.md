> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# File Reading Order

## Junior Path

| Order | File | Why it matters | Look for | Do not get distracted by |
| --- | --- | --- | --- | --- |
| 1 | `package.json:5-25` | Scripts and stack. | `dev`, `build`, `lint`, dependencies. | Lockfile details. |
| 2 | `src/app/page.tsx:1-5` | App entry. | One component render. | Next.js internals. |
| 3 | `src/app/layout.tsx:15-33` | Root metadata/shell. | Title, description, body. | Font optimization details. |
| 4 | `src/lib/local-business.ts:1-108` | Domain vocabulary. | Unions, records, `LedgerData`. | Template contents. |
| 5 | `src/lib/local-business.ts:118-199` | Pig template. | Categories, inventory, assets. | Whether sample numbers are realistic. |
| 6 | `src/lib/local-business.ts:480-533` | Initial state factory. | How a ledger is assembled. | Generated IDs later in UI. |
| 7 | `src/components/LocalOperationsApp.tsx:201-330` | Main state and view selection. | `useState`, `useEffect`, `useMemo`. | JSX below it. |
| 8 | `src/components/LocalOperationsApp.tsx:467-705` | Dashboard. | Metrics and profile editing. | Tailwind class strings. |
| 9 | `src/components/LocalOperationsApp.tsx:842-1050` | Money flow. | Draft state, validation, append. | Every form field detail. |
| 10 | `src/components/LocalOperationsApp.tsx:1052-1217` | Inventory flow. | Stock adjustment and movement record. | Styling. |

## Mid-Level Path

Add these after the junior path:

- `src/components/LocalOperationsApp.tsx:150-165` - localStorage read and fallback.
- `src/components/LocalOperationsApp.tsx:219-252` - persistence and derived totals.
- `src/components/LocalOperationsApp.tsx:261-289` - operation/mode reset behavior.
- `src/components/LocalOperationsApp.tsx:707-840` - daily log write path.
- `src/components/LocalOperationsApp.tsx:1219-1395` - asset status changes.
- `src/components/LocalOperationsApp.tsx:1397-1529` - reminders and completion.
- `src/components/LocalOperationsApp.tsx:1531-1638` - report aggregation.

## Senior Path

Read for boundaries and risk:

- `src/lib/local-business.ts:1-108` - types as implicit schema.
- `src/components/LocalOperationsApp.tsx:117-165` - persistence key and unvalidated JSON cast.
- `src/components/LocalOperationsApp.tsx:147-148` - random ID helper.
- `src/components/LocalOperationsApp.tsx:261-274` - data loss risk when switching operation templates.
- `src/components/LocalOperationsApp.tsx:1088-1111` - inventory update and movement append are local-only and not transactional.
- `src/components/LocalOperationsApp.tsx:1640-1759` - future feature shell and extension seams.
- `tsconfig.json:2-33` - strict TypeScript and alias settings.
- `eslint.config.mjs:5-16` - Next.js lint guardrails.

## Pause And Predict

Before opening a file, write down:

- What data does this file own?
- What data does it import?
- What side effects can it trigger?
- What invariant would break if a junior changed it casually?

Self-grade:

- Basic: can name the file purpose.
- Solid: can name inputs, outputs, and side effects.
- Strong: can identify invariants, risk, and tests that should exist.

