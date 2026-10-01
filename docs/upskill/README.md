> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# LocalOps Ledger Upskill Curriculum

This curriculum turns this repository into a training lab for a junior engineer moving toward mid-level and senior judgment. It teaches the current codebase as it exists today: a compact Next.js client app for tracking daily operations, money, inventory, assets, reminders, and reports for small real-world businesses.

The repo is a single-app TypeScript/React/Next.js project, not a monorepo. The UI entry point is `src/app/page.tsx:1-5`, which renders the client component in `src/components/LocalOperationsApp.tsx:201-428`. The domain model and starter data live in `src/lib/local-business.ts:1-533`. Persistence is browser `localStorage`, read at `src/components/LocalOperationsApp.tsx:150-165` and written at `src/components/LocalOperationsApp.tsx:219-223`. There is no server API, database, auth, CI workflow, or test suite yet; those absence points are documented as extension and risk areas rather than treated as implemented features.

## Who This Is For

- Brand-new juniors who can read basic JavaScript and want a guided path through a real app.
- Juniors with React/TypeScript familiarity who need practice making safe changes.
- Mid-level engineers learning to own cross-layer changes and write better tests.
- Senior engineers doing architecture review, migration planning, or mentorship.

## How To Use This

If you are onboarding a junior engineer, start with [junior-onboarding-guide.md](junior-onboarding-guide.md). It is the shortest practical path through the repo before the deeper curriculum.

### One Weekend

1. Read [00-fast-track.md](00-fast-track.md).
2. Trace two flows in [01-codebase-cartography/05-key-flows.md](01-codebase-cartography/05-key-flows.md).
3. Complete three drills from [04-code-reading-gym/01-annotation-drills.md](04-code-reading-gym/01-annotation-drills.md).
4. Attempt one ticket from [06-contribution-practice/01-good-first-tickets.md](06-contribution-practice/01-good-first-tickets.md).

### Two Weeks

Read the cartography and stack modules, then complete one debugging scenario, one review kata, and one small ticket. Use [08-reference/learning-rubrics.md](08-reference/learning-rubrics.md) to self-grade before asking for review.

### Eight Weeks

Move through the folders in order. Each week, pick one flow, one pattern card, one quality topic, and one contribution exercise. By week eight, propose a mid-level feature ticket with a short design note.

### Ongoing Contribution Practice

Keep [08-reference/command-cheatsheet.md](08-reference/command-cheatsheet.md), [08-reference/risk-register.md](08-reference/risk-register.md), and [07-career-and-collaboration/02-writing-prs-and-rfcs.md](07-career-and-collaboration/02-writing-prs-and-rfcs.md) open while working. Treat every change as a small design exercise: identify the boundary, invariant, test strategy, and rollback path.

## Major Learning Tracks

- Codebase cartography: file map, runtime boundaries, domain glossary, and key flows.
- Stack mastery: TypeScript, React client state, Next.js App Router, Tailwind, and build tooling.
- Architecture: data model, boundaries, validation, side effects, risks, and migration paths.
- Quality engineering: testing strategy, debugging, performance, security, and operations.
- Contribution practice: first tickets, mid-level tickets, senior build projects, review katas.
- Career and interviews: code review, PR writing, maintainer communication, JavaScript/Python interview prep from this repo.

## Recommended Paths

| Learner | Path |
| --- | --- |
| Brand-new junior | Start with `00-fast-track`, then `01-codebase-cartography`, then annotation drills. |
| Junior with stack familiarity | Start with key flows, pattern catalog, good-first tickets, and writing tests. |
| Mid-level new to this repo | Read system map, architecture critique, debugging, risk register, and mid-level tickets. |
| Senior architecture reviewer | Read architecture critique, risk register, senior projects, and RFC guide first. |

## Conventions

- File anchors use `path:line-line` because this docs tree has several nesting depths.
- Fake code is always labeled with `// Illustrative fake code: not from this repo.`
- Drills are meant to be done with the editor open. Do not just read the answer.
- Self-grading uses observable behaviors: can you trace data, name invariants, and explain risk?
- Verification notes list commands run, files inspected, and uncertainty.

## Senior Mindset

A junior asks, "How do I make it work?" A mid-level engineer asks, "Is this the right pattern for this codebase?" A senior asks, "What does this commit us to, who pays the cost, and how do we reduce risk?" Use this repo to practice moving from local correctness to ownership of contracts, migration paths, blast radius, and maintainability.
