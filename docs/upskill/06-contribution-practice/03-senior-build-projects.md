> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Senior Build Projects

## Project 1: Durable Persistence Layer

**Problem statement:** Browser localStorage at `src/components/LocalOperationsApp.tsx:219-223` is not enough for multi-device or multi-user use.
**Product value:** Users keep business records safely across devices.
**Design checklist:** data schema, auth, workspace isolation, offline policy, import from localStorage, conflict handling.
**Architecture decisions:** choose Supabase/REST/server actions; define repository interface before wiring UI.
**Likely files/modules:** new API/data modules, parser around `LedgerData`, updated persistence adapter.
**Migration plan:** export local data, import to server, keep local backup key.
**Test plan:** contract tests, migration tests, cross-user rejection tests.
**Security plan:** server-side auth and workspace scoping on every read/write.
**Performance plan:** pagination for transactions/logs; indexed workspace/date queries.
**Rollout/rollback plan:** feature flag, beta cohort, local fallback on failure.
**Open questions:** offline-first or online-first? Supabase or custom API?
**Stretch goals:** sync status and conflict resolution UI.

## Project 2: Runtime Schema And Migration System

**Problem statement:** `JSON.parse(saved) as LedgerData` at `src/components/LocalOperationsApp.tsx:161` trusts unknown data.
**Product value:** Users do not lose records when schema evolves.
**Design checklist:** version field, parser, migration functions, recovery UI.
**Architecture decisions:** hand-rolled parser vs Zod/Valibot.
**Likely files/modules:** `src/lib/local-business.ts`, new storage/parser module, tests.
**Migration plan:** support current unversioned data as v1.
**Test plan:** invalid JSON, missing fields, old versions, extra fields.
**Security plan:** treat imported JSON as untrusted.
**Performance plan:** parse once on load; avoid repeated deep validation during render.
**Rollout/rollback plan:** keep old key until migration succeeds.
**Open questions:** how much invalid data should be recoverable?
**Stretch goals:** import/export with validation report.

## Project 3: Modular Feature Architecture

**Problem statement:** `src/components/LocalOperationsApp.tsx:201-1961` combines app shell, all views, helpers, and UI primitives.
**Product value:** Smaller PRs and safer phase-two growth.
**Design checklist:** module boundaries, props, shared utilities, no behavior change.
**Architecture decisions:** `features/money`, `features/inventory`, `components/ui`, `lib/ledger`.
**Likely files/modules:** move views one at a time from `LocalOperationsApp`.
**Migration plan:** behavior-preserving PR sequence.
**Test plan:** lint/build after each move; add component tests when tooling exists.
**Security plan:** no new security surface.
**Performance plan:** consider lazy-loaded views after split.
**Rollout/rollback plan:** small PRs are easy to revert.
**Open questions:** when is routing needed instead of internal view state?
**Stretch goals:** URL-backed tabs.

## Project 4: Phase-Two Growing Business Layer

**Problem statement:** Future mode shells at `src/components/LocalOperationsApp.tsx:1640-1759` are clickable but not real workflows.
**Product value:** Growing local operations can track customers, suppliers, jobs, and helpers.
**Design checklist:** new entities, relation to ledger, permissions, migration from simple mode.
**Architecture decisions:** keep ledger core shared; add phase-two modules.
**Likely files/modules:** domain types, new views, future mode router, storage migration.
**Migration plan:** add optional arrays to versioned ledger.
**Test plan:** entity creation, cross-links, reports, migration.
**Security plan:** prepare for owner/helper permission split.
**Performance plan:** avoid nested unbounded lists.
**Rollout/rollback plan:** feature flag growing mode.
**Open questions:** should customers/suppliers exist in simple mode?
**Stretch goals:** customer credit/debt tracking.

## Project 5: Testing And CI Foundation

**Problem statement:** No tests or CI are present; `package.json:5-10` only has dev/build/start/lint.
**Product value:** Maintainers can accept changes with confidence.
**Design checklist:** test runner, first coverage targets, GitHub Actions, contributor docs.
**Architecture decisions:** Vitest/RTL versus heavier E2E first.
**Likely files/modules:** `package.json`, test config, `.github/workflows`, first tests.
**Migration plan:** add minimal tests first; avoid coverage theater.
**Test plan:** factory, template completeness, totals helper, due reminders, UI smoke tests.
**Security plan:** CI should not expose secrets.
**Performance plan:** keep CI under a few minutes.
**Rollout/rollback plan:** non-blocking CI first, then required once stable.
**Open questions:** which tests are worth maintaining before backend exists?
**Stretch goals:** Playwright smoke test for core flows.

