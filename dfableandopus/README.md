# Interview preparation from LocalOps

LocalOps is the small-business operations app in this repository: a Next.js 16 page that renders one client component, `src/components/LocalOperationsApp.tsx`, over a validated workspace aggregate stored in IndexedDB (`src/lib/ledger-storage.ts`). The `astraupskill/` folder teaches you how it works. This folder turns the same code into hiring material: the questions a panel will ask, the stories you will tell, the drills a screen-share round uses, a take-home shaped like a real one, and the scaling follow-ups.

## The pitch

"I rebuilt a 3,398-line business-records component into a 1,444-line UI over three typed boundaries: a Zod schema that decides what may enter the workspace (`src/lib/ledger-schema.ts`), a command layer that decides which transitions are legal (`src/lib/ledger-domain.ts`), and a repository that only resolves a save on `tx.oncomplete` (`src/lib/ledger-storage.ts:198`). The behavioral fix that matters is money: a transaction total is a commitment, cash is derived from recorded payments, and an overpayment is rejected inside the same write transaction so it never lands (`src/lib/ledger-schema.ts:300`). 67 distinct checks passed, including 15 real-browser scenarios."

## Target stacks

The code is TypeScript, React 19, Next.js 16 and Zod 3.25. Every question here is asked in that stack. Because there is no server, no SQL and no auth in this project (the course says so plainly in `astraupskill/README.md`), the design chapter maps each browser-side decision to its server equivalent: optimistic concurrency by revision becomes a `WHERE revision = ?` update, the IndexedDB transaction becomes a database transaction, and the activity array becomes an append-only audit table. That mapping is the honest way to talk about this project in a CRUD web-app interview, and interviewers reward candidates who name the gap rather than hide it.

## A two-week run

- Days 1-3: read `01-INTERVIEW-QUESTIONS.md` with the source open; answer out loud, then check the cited lines.
- Days 4-5: rehearse `02-STORIES-AND-RESUME.md` until the 60-second summary needs no notes.
- Days 6-8: do `03-CODE-READING-DRILL.md` cold, timed, without scrolling to the answers.
- Days 9-11: complete `04-TAKE-HOME.md` and grade yourself against its rubric.
- Days 12-13: work `05-SYSTEM-DESIGN-FOLLOWUPS.md` on a whiteboard.
- Daily throughout: `06-FLASHCARDS.md`.

Numbers quoted in these files come from `astraupskill/VERIFICATION.md` and the fix report; the two Ticket 1 tests were added on top of 52 delivered tests for 54 passing under `npm test`.
