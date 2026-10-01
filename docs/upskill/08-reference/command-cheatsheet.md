> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Command Cheatsheet

| Command | Status | Purpose | Evidence |
| --- | --- | --- | --- |
| `npm install` | Verified earlier | Install dependencies. | `package-lock.json` present. |
| `npm run dev` | Verified earlier | Start dev server. | `package.json:6` |
| `npm run build` | Verified earlier | Production build/type check. | `package.json:7` |
| `npm run start` | Inferred | Serve production build. | `package.json:8` |
| `npm run lint` | Verified earlier | ESLint checks. | `package.json:9` |
| `npm test` | Not available | No test script yet. | `package.json:5-10` |
| Database migrations | Not available | No database tooling found. | File inventory. |
| Docker | Not available | No Dockerfile found. | File inventory. |
| Codegen | Not available | No codegen config found. | File inventory. |
| Formatting | Not available | No format script found. | `package.json:5-10` |

