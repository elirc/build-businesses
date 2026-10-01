# LocalOps Ledger

A local operating-records app built with Next.js, React and TypeScript. Track people, money, stock, assets, daily logs, reminders and budgets. This learning edition adds strict validation, transactional IndexedDB storage, guarded CRUD, actual payments, stock history and reviewed migration.

## Start locally

Use Node 22.16 or later in the Node 22 release line, and npm. From this folder:

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:5183. Choose an empty workspace or review a fictional practice template. No account, secret, hosted database or external business service is required. Browser data belongs to this exact origin and profile: localhost and 127.0.0.1 are different origins. Keep the same address when returning to your records.

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm start
```

The production build uses local system fonts and webpack. Stop the development server before starting production on the same port. Dependencies are pinned and the lockfile is included.

## Learn from the implementation

Start with [the current nine-chapter course](astraupskill/README.md). It includes worked changes, exact money and quantity examples, migration exercises, transaction failure tests, and review rubrics. The [verification record](astraupskill/VERIFICATION.md) distinguishes tested behavior from practical limits.

The earlier [documentation curriculum](docs/upskill/README.md) is preserved as historical material. Its old line numbers, localStorage flows and statements about missing tests describe the original implementation. The [original UI source snapshot](docs/original/LocalOperationsApp.tsx.txt) supports before/after code review.

## Data and recovery

Export a workspace backup regularly. Browser storage can be cleared or evicted; this app does not synchronize devices. IndexedDB writes acknowledge success only after transaction completion. A stale tab must refresh and explicitly review its draft before saving again.

Supported schema 2 imports are reviewed before migration. Earlier localStorage text remains untouched. Partial-payment labels require actual paid amounts because the old app never stored them. Unsupported, corrupt or inconsistent data is rejected without resetting it. Download the original text for review.

Workspace replacement retains the prior workspace in a recovery store, up to 20 snapshots. Export those snapshots from Backups. Their raw fields contain individual workspace JSON; extract one into a separate JSON file and review it through import. Draft exports are for manual review and are not workspace backups.

The app supports USD, PHP, EUR and GBP with two decimal currency precision, and stock quantities with three decimal places. It is a single-browser learning application, with no authentication, shared server, bank integration, statutory accounting, tax calculation or public deployment certification.
