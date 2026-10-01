> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Validation, Auth, And Permissions

## Validation Today

| Input | Validation | Anchor | What is missing |
| --- | --- | --- | --- |
| Stored JSON | JSON parse fallback only. | `src/components/LocalOperationsApp.tsx:160-164` | Runtime schema validation. |
| Transaction | Amount truthy and description nonblank. | `src/components/LocalOperationsApp.tsx:865-868` | Negative/decimal/currency rules, error messages. |
| Inventory item | Name nonblank. | `src/components/LocalOperationsApp.tsx:1068-1069` | Quantity and reorder level constraints. |
| Asset | Name nonblank. | `src/components/LocalOperationsApp.tsx:1236-1237` | Value/quantity/status validation beyond select. |
| Reminder | Title nonblank. | `src/components/LocalOperationsApp.tsx:1411-1412` | Due-date validity and recurrence policy. |
| Daily log | Title or notes required. | `src/components/LocalOperationsApp.tsx:724-725` | Date and asset-link validation. |

## Auth And Authorization Today

No authentication or authorization layer exists. There are no user sessions, tokens, cookies, server actions, API routes, or permission checks in the current source tree.

## What A Junior Might Miss

- TypeScript unions do not protect data loaded from localStorage.
- Client-only validation is not enough when a server/database is added.
- Future modes are product modes, not permission roles.

## What A Senior Checks

- Can one user access another user's ledger? Today there are no users, so this is not applicable yet.
- When auth is added, every database read must scope by workspace/user.
- UI hiding is not authorization.
- IDs in URLs or requests must be checked for ownership to avoid IDOR.

## Future Permission Model Drill

Design roles for `owner`, `manager`, and `viewer`. For each of these operations, say who can do it and where the check should live:

- Add transaction.
- Delete transaction.
- Change operation template.
- Export ledger.
- Invite helper.

Strong answer: includes server-side authorization and tests for cross-workspace rejection.

