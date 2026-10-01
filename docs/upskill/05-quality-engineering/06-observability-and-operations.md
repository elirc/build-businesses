> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Observability And Operations

## Current State

There is no logging, metrics, tracing, health check, error boundary, deployment config, or alerting in the app source. Local developer feedback is mostly:

- Browser UI.
- Browser console.
- Next dev server.
- `npm run lint`.
- `npm run build`.

## How Would I Know This Broke?

| Flow | Current signal | Better future signal |
| --- | --- | --- |
| App boot | UI fails or console error. | Error boundary and telemetry. |
| LocalStorage parse | Silent fallback to defaults. | User-facing recovery message and logged parse error. |
| Money save | No row appears. | Form validation errors and tests. |
| Inventory adjust | Quantity wrong in UI. | Movement audit log and invariant tests. |
| Future server sync | Not implemented. | Request logs, sync status, retry dashboard. |

## Deployment Notes

The default Next.js deployment docs remain in `README.md:32-36`. No project-specific deployment config exists.

## Drill

Design an error boundary for corrupted stored ledger data. What should the user see? What should be logged? What recovery action is safe?

