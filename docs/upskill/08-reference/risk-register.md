> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Risk Register

| Risk | Evidence | File anchors | Impact | Likelihood | Suggested test | Suggested fix | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Saved data has no runtime validation | JSON cast after parse. | `src/components/LocalOperationsApp.tsx:160-164` | Broken UI/data loss. | Medium | Corrupted localStorage test. | Schema parser/versioning. | High |
| Operation switch discards records | Fresh ledger created. | `src/components/LocalOperationsApp.tsx:261-274` | User data loss. | Medium | Switch after adding record. | Confirmation/migration. | High |
| Money validation is silent | Early return. | `src/components/LocalOperationsApp.tsx:865-868` | User confusion. | High | Invalid amount UI test. | Visible errors. | High |
| Money precision undefined | Uses `Number`. | `src/components/LocalOperationsApp.tsx:167-170` | Accounting errors later. | Medium | Decimal/negative tests. | Minor units/decimal policy. | Medium |
| localStorage write can fail | No try/catch. | `src/components/LocalOperationsApp.tsx:219-223` | Lost persistence. | Low/Medium | Mock quota error. | Error state/recovery. | Medium |
| Large component slows review | One large file. | `src/components/LocalOperationsApp.tsx:201-1961` | Maintainability. | High as app grows | Refactor smoke checks. | Module split. | High |
| No tests | No script/files. | `package.json:5-10` | Regressions. | High | Add first tests. | Vitest/RTL. | High |
| No auth before future modes | No auth files. | File inventory. | Security risk if backend added casually. | Medium | Cross-workspace tests once added. | Server auth model. | High |

