> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Domain Glossary

| Term | Meaning | Code anchors | Confusions to avoid |
| --- | --- | --- | --- |
| Business mode | Product complexity level: simple local, growing local, or small enterprise. | `src/lib/local-business.ts:1`, `src/components/LocalOperationsApp.tsx:141-145` | Mode is not auth role or plan billing. |
| Operation type | Template category such as pig raising or rice mill. | `src/lib/local-business.ts:3-8`, `src/lib/local-business.ts:118-471` | Operation changes currently reset most ledger data. |
| Ledger | Whole client-side data object for one local operation. | `src/lib/local-business.ts:84-92`, `src/lib/local-business.ts:480-533` | There is no database ledger table yet. |
| Transaction | Money record: income or expense. | `src/lib/local-business.ts:24-34`, `src/components/LocalOperationsApp.tsx:842-1050` | Payment status is not currently enforced by accounting rules. |
| Inventory item | Stock tracked by quantity and reorder level. | `src/lib/local-business.ts:36-44`, `src/components/LocalOperationsApp.tsx:1052-1217` | Inventory movement exists but has no UI history yet. |
| Inventory movement | Append-only-ish record of stock add/use events. | `src/lib/local-business.ts:46-53`, `src/components/LocalOperationsApp.tsx:1099-1109` | Not shown in reports yet. |
| Asset | Animal batch, machine, tool, field, or equipment. | `src/lib/local-business.ts:55-64`, `src/components/LocalOperationsApp.tsx:1219-1395` | Asset is broader than fixed accounting asset. |
| Daily log | Narrative/activity record for work done. | `src/lib/local-business.ts:66-73`, `src/components/LocalOperationsApp.tsx:707-840` | It can link to an asset, but linking is optional. |
| Reminder | Open/done task with due date and repeat label. | `src/lib/local-business.ts:75-82`, `src/components/LocalOperationsApp.tsx:1397-1529` | Repeat is descriptive text only; no scheduler exists. |
| Template | Starter categories, stock, assets, and reminders. | `src/lib/local-business.ts:94-108`, `src/lib/local-business.ts:118-471` | Template is seed data, not persistent user preference by itself. |

## Drill

Pick one noun and answer:

1. Which type defines it?
2. Which UI view creates or updates it?
3. Where is it included in `LedgerData`?
4. What validation exists?
5. What validation is missing?

Strong answer example: "Transaction is defined at `src/lib/local-business.ts:24-34`, created in `MoneyView` at `src/components/LocalOperationsApp.tsx:865-896`, stored in `LedgerData.transactions` at `src/lib/local-business.ts:86`, minimally validated by amount/description at `src/components/LocalOperationsApp.tsx:865-868`, and lacks currency amount precision validation."

