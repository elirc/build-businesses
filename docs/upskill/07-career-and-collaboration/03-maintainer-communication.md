> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Maintainer Communication

## Ask For Help Without Outsourcing Thinking

Good question shape:

```md
I am working on [ticket].
I read [anchors].
I expected [behavior].
I observed [behavior].
I tried [checks].
My current hypothesis is [hypothesis].
Could you confirm whether [specific decision] fits the project direction?
```

## Bug Report Template

```md
## Reproduction
1.
2.
3.

## Expected

## Actual

## Environment

## Anchors inspected

## Suspected area
```

## Feature Proposal Template

```md
## User problem
## Proposed behavior
## Why now
## Existing patterns to follow
## Risks
## Smallest useful version
```

## Responding To Requested Changes

Use:

> Thanks, that makes sense. I updated the validation path and added a note about the storage migration risk. I reran `npm run lint` and `npm run build`.

Avoid:

> Fixed.

