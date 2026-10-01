> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Code Review Mindset

Review layers:

1. Does it work?
2. Is it correct?
3. Will it stay correct?
4. Does it fit the codebase?
5. Is it kind to future maintainers?

## Repo-Specific Checklist

- Does the change preserve `LedgerData` shape at `src/lib/local-business.ts:84-92`?
- Does it validate user input before writing state?
- Does it avoid data loss around operation switch at `src/components/LocalOperationsApp.tsx:261-274`?
- Does it keep route files thin like `src/app/page.tsx:1-5`?
- Does it add tests or explain why tests are not yet possible?
- Does it avoid expanding `LocalOperationsApp.tsx` unnecessarily?

## Good Review Comments

> This looks useful. Before merging, can we add a visible validation message? The current early return at `src/components/LocalOperationsApp.tsx:865-868` would otherwise remain hard to debug for users.

> I think this should be two PRs: one behavior-preserving extraction from `LocalOperationsApp`, then the feature change. That reduces review risk.

