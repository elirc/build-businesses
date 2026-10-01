> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Pattern Catalog

## Pattern: Thin Route Entry

**Problem it solves:** Keeps routing separate from product logic.
**General shape:** Route file imports and renders a feature component.
**Real example:** `src/app/page.tsx:1-5`
**Second example:** No second route found.
**Why this implementation works:** The page is easy to replace with auth/layout wrappers later.
**Failure modes:** Putting state and domain logic directly in route files.
**Use it when:** A route owns composition only.
**Avoid it when:** Route-level data fetching must live next to the route.
**Drill:** Explain what would break if all app code moved into `page.tsx`.

## Pattern: Domain Union Types

**Problem it solves:** Prevents casual invalid string values.
**General shape:** Define allowed values as string unions.
**Real example:** `src/lib/local-business.ts:1-13`
**Second example:** `src/components/LocalOperationsApp.tsx:54-61`
**Why this implementation works:** View keys and business modes become compile-time contracts.
**Failure modes:** Runtime casts can still accept invalid data.
**Use it when:** The set of values is known and small.
**Avoid it when:** Values come from user-generated data.
**Drill:** Add a planned `market_vendor` operation mentally and list required updates.

## Pattern: Template-Driven Product Variants

**Problem it solves:** Supports several operation types without separate apps.
**General shape:** Shared schema plus operation-specific seed data.
**Real example:** `src/lib/local-business.ts:94-108`
**Second example:** `src/lib/local-business.ts:118-471`
**Why this implementation works:** The same UI can render pig, mill, crop, stand, and custom templates.
**Failure modes:** Template switch resets existing data.
**Use it when:** Variants share behavior but differ in labels/defaults.
**Avoid it when:** Variants need fundamentally different workflows.
**Drill:** Identify which fields every template must include.

## Pattern: Factory For Initial State

**Problem it solves:** Centralizes seed data construction.
**General shape:** Function takes a variant and returns a complete object.
**Real example:** `src/lib/local-business.ts:480-533`
**Second example:** `src/components/LocalOperationsApp.tsx:261-263`
**Why this implementation works:** UI does not hand-build template records.
**Failure modes:** Factory changes can reset or reshape saved data unexpectedly.
**Use it when:** Initial state has several nested arrays.
**Avoid it when:** You need incremental migration of existing data.
**Drill:** Add a `version` field to the mental factory.

## Pattern: Local Draft State

**Problem it solves:** Keeps form input strings separate from domain values.
**General shape:** Draft object in component state, convert on save.
**Real example:** `src/components/LocalOperationsApp.tsx:851-860`
**Second example:** `src/components/LocalOperationsApp.tsx:1059-1066`
**Why this implementation works:** Inputs can remain strings until validation.
**Failure modes:** Weak conversion can accept weird values.
**Use it when:** Form fields differ from final model types.
**Avoid it when:** Form state is shared across many screens.
**Drill:** Find every `Draft*` type and name its domain counterpart.

## Pattern: Immutable Array Append

**Problem it solves:** Updates React state without mutating existing arrays.
**General shape:** `setState(current => ({ ...current, rows: [newRow, ...current.rows] }))`.
**Real example:** `src/components/LocalOperationsApp.tsx:869-885`
**Second example:** `src/components/LocalOperationsApp.tsx:1413-1426`
**Why this implementation works:** React sees a new object reference.
**Failure modes:** Large arrays can become expensive; no conflict control.
**Use it when:** Local state list writes are simple.
**Avoid it when:** Server concurrency or optimistic updates are involved.
**Drill:** Rewrite a fake mutating push into this shape.

## Pattern: Derived Totals

**Problem it solves:** Avoids storing redundant computed data.
**General shape:** Compute summaries from source records.
**Real example:** `src/components/LocalOperationsApp.tsx:227-252`
**Second example:** `src/components/LocalOperationsApp.tsx:1539-1552`
**Why this implementation works:** Totals stay consistent with transactions.
**Failure modes:** Recompute cost and untested business rules.
**Use it when:** Source data is small and derivation is deterministic.
**Avoid it when:** Aggregations are expensive or server-owned.
**Drill:** Add a "paid income only" total on paper.

## Pattern: Guarded Browser API Access

**Problem it solves:** Avoids server-render crashes.
**General shape:** Check `typeof window` before browser-only APIs.
**Real example:** `src/components/LocalOperationsApp.tsx:150-153`
**Second example:** localStorage write happens in effect at `src/components/LocalOperationsApp.tsx:219-223`
**Why this implementation works:** Effects run client-side.
**Failure modes:** Forgetting guards in server components.
**Use it when:** Reading browser APIs in shared code.
**Avoid it when:** Code should be server-only.
**Drill:** Explain why this matters in Next.js.

## Pattern: View Switch

**Problem it solves:** Simple navigation without a router.
**General shape:** State key selects a component.
**Real example:** `src/components/LocalOperationsApp.tsx:291-330`
**Second example:** nav items at `src/components/LocalOperationsApp.tsx:119-131`
**Why this implementation works:** The app has one route and several internal panels.
**Failure modes:** Browser back button and deep links do not reflect view.
**Use it when:** Prototype or dashboard tabs.
**Avoid it when:** Views need shareable URLs.
**Drill:** Decide when to move views to routes.

## Pattern: Shared UI Primitives

**Problem it solves:** Reduces repeated panel/card markup.
**General shape:** Small presentation components accept title/icon/children.
**Real example:** `src/components/LocalOperationsApp.tsx:1761-1841`
**Second example:** `src/components/LocalOperationsApp.tsx:1843-1961`
**Why this implementation works:** Forms and reports look consistent.
**Failure modes:** Too-generic components can hide semantics.
**Use it when:** Repetition is visual, not domain-specific.
**Avoid it when:** The abstraction obscures behavior.
**Drill:** Find one repeated class string that could become a primitive.

## Pattern: Status Tone Map

**Problem it solves:** Centralizes visual mapping for finite statuses.
**General shape:** `Record<Status, string>`.
**Real example:** `src/components/LocalOperationsApp.tsx:194-199`
**Second example:** operation icons at `src/components/LocalOperationsApp.tsx:133-139`
**Why this implementation works:** Adding a status forces a visual class.
**Failure modes:** Long Tailwind strings are not type-checked as valid CSS.
**Use it when:** Every enum value needs presentation.
**Avoid it when:** Mapping is dynamic user content.
**Drill:** Add a hypothetical `lost` asset status and identify compile updates.

## Pattern: Future Flow Shell

**Problem it solves:** Keeps roadmap visible without implementing full layers.
**General shape:** Clickable shell with explicit "later phase" messaging.
**Real example:** `src/components/LocalOperationsApp.tsx:1640-1759`
**Second example:** mode labels at `src/components/LocalOperationsApp.tsx:141-145`
**Why this implementation works:** Users can see growth paths while phase one stays focused.
**Failure modes:** Users may mistake shell for complete functionality.
**Use it when:** Roadmap preview matters.
**Avoid it when:** It blocks core workflow clarity.
**Drill:** Convert shell flows into typed config on paper.

