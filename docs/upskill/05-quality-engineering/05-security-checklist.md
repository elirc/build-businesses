> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Security Checklist

## Current Risk Map

| Risk | Current state | Anchor |
| --- | --- | --- |
| Authorization | Not implemented. | No auth files found. |
| IDOR | Not applicable yet; no server IDs exposed. | Future API risk. |
| Input validation | Minimal client validation. | `src/components/LocalOperationsApp.tsx:724-725`, `src/components/LocalOperationsApp.tsx:865-868` |
| XSS | React escapes text by default; no `dangerouslySetInnerHTML` found. | User text rendered at `src/components/LocalOperationsApp.tsx:1024-1026` |
| CSRF | Not applicable; no server mutations. | No API routes found. |
| SQL injection | Not applicable; no database. | No query layer found. |
| Command injection | Not applicable; no shell execution in app. | Source tree inspection. |
| Secrets | No env or secrets found. | No `.env.example` found. |
| Dependency risk | npm audit reported 2 moderate issues earlier. | `package-lock.json` exists. |
| File upload | Not implemented. | No upload code found. |
| Session/cookies | Not implemented. | No auth/session code found. |
| Rate limiting | Not applicable yet. | No server routes. |

## Pre-Merge Security Checklist

- Does this change introduce a server route?
- If yes, where is authentication checked?
- Is every resource scoped by workspace/user?
- Is request body parsed as unknown and validated?
- Are IDs unguessable enough, and still authorization-checked?
- Can user text become HTML?
- Does the change add secrets? Are they server-only?
- Does the change create a retryable side effect? Is it idempotent?

## Drill

Design a future `POST /api/transactions` endpoint. Write the validation and authorization checklist before writing code.

