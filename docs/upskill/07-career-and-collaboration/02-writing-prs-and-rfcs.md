> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Writing PRs And RFCs

## PR Template

```md
## What changed

## Why

## How tested
- [ ] npm run lint
- [ ] npm run build

## Risk

## Screenshots or notes

## Follow-ups
```

## Commit Messages

Use concise imperative messages:

- `Add validation message for money amount`
- `Extract ledger storage helpers`
- `Document localStorage migration risks`

## When To Write An RFC

Write an RFC when changing:

- `LedgerData` at `src/lib/local-business.ts:84-92`.
- Persistence behavior at `src/components/LocalOperationsApp.tsx:150-165` or `src/components/LocalOperationsApp.tsx:219-223`.
- Future mode architecture at `src/components/LocalOperationsApp.tsx:1640-1759`.
- Auth/database/server contracts once they exist.

## Repo-Tailored RFC Template

```md
# RFC: [Title]

## Problem
## Goals
## Non-goals
## Current behavior with anchors
## Proposed design
## Data contract changes
## Migration plan
## Test plan
## Security and privacy
## Performance
## Rollout and rollback
## Open questions
```

