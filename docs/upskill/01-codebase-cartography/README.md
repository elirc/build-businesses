> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Codebase Cartography

This module teaches you how to orient yourself in this repository before changing code. A good engineer first asks: what kind of project is this, where are the boundaries, which files define contracts, and what is missing?

Read in this order:

1. [01-system-map.md](01-system-map.md)
2. [02-file-reading-order.md](02-file-reading-order.md)
3. [03-domain-glossary.md](03-domain-glossary.md)
4. [04-runtime-and-tooling-map.md](04-runtime-and-tooling-map.md)
5. [05-key-flows.md](05-key-flows.md)

The most important code anchors are `src/lib/local-business.ts:1-108` for domain contracts and `src/components/LocalOperationsApp.tsx:201-330` for runtime state and routing.

