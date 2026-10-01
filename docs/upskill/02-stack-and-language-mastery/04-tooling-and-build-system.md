> **Historical curriculum:** This file describes the earlier LocalOps implementation. Its source anchors and unimplemented-feature statements are preserved for comparison. Use the [current learning course](../../../astraupskill/README.md) for storage, CRUD workflows, tests and setup.

# Tooling And Build System

## npm Scripts

Defined in `package.json:5-10`:

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`

## TypeScript Compiler Settings

Important settings:

- `strict: true` at `tsconfig.json:7`.
- `noEmit: true` at `tsconfig.json:8`.
- `moduleResolution: "bundler"` at `tsconfig.json:11`.
- `jsx: "react-jsx"` at `tsconfig.json:14`.
- alias `@/*` at `tsconfig.json:21-23`.

Mental model: Next.js owns bundling and output. TypeScript supplies type checks and editor intelligence.

## ESLint

The lint config uses:

- Next core web vitals at `eslint.config.mjs:2` and `eslint.config.mjs:6`.
- Next TypeScript rules at `eslint.config.mjs:3` and `eslint.config.mjs:7`.
- Ignores `.next`, `out`, `build`, and `next-env.d.ts` at `eslint.config.mjs:9-15`.

## Tailwind/PostCSS

Tailwind v4 is imported in CSS at `src/app/globals.css:1` and wired through PostCSS at `postcss.config.mjs:1-7`.

## Drills

1. Run `npm run lint` after intentionally adding an unused import.
2. Run `npm run build` after breaking a TypeScript type.
3. Explain why `npm run build` catches more than CSS issues.

## Verification Notes

- Inspected `package.json`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`.
- No formatter script or test script exists yet.

