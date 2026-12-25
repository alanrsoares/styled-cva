# AGENTS.md

Guide for AI coding agents working in this repo. Human-facing docs are in
[`README.md`](./README.md) and [`RELEASING.md`](./RELEASING.md); read those
too if you need user-context.

## Layout

Bun workspace. Each package is independently published except where noted.

| Path                         | Package                       | Notes                                                                                                                           |
| ---------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`              | `@styled-cva/core`            | Shared `cva`, `cn`, helpers; no UI deps. Subpath `@styled-cva/core/formatting` exports pure class-string utilities for tooling. |
| `packages/react`             | `@styled-cva/react`           | Primary published package                                                                                                       |
| `packages/solid`             | `@styled-cva/solid`           | Solid port                                                                                                                      |
| `packages/vue`               | `@styled-cva/vue`             | Vue port                                                                                                                        |
| `packages/rescript`          | `@styled-cva/rescript`        | ReScript v12 bindings                                                                                                           |
| `packages/eslint-plugin`     | `@styled-cva/eslint-plugin`   | Rule that extracts classes to `tw…`                                                                                             |
| `packages/prettier-plugin`   | `@styled-cva/prettier-plugin` | Prettier preprocess that normalizes / multilines `tw\`…\``and`cva()` strings                                                    |
| `packages/biome-plugin`      | `@styled-cva/biome-plugin`    | Biome GritQL plugin for `tw\`…\``and`cva()`class strings; four safe auto-fixes (normalize, wrap,`size-n`)                       |
| `examples/{react,solid,vue}` | `@styled-cva/examples-*`      | Private; consumer smoke tests                                                                                                   |
| `docs`                       | `@styled-cva/docs`            | Private; Nextra site                                                                                                            |

The three framework packages share a near-identical type architecture
(`types.ts` + `styled-cva.{ts,tsx}`). When you change one, mirror to the
others — discrepancies in this layer are bugs.

The tooling packages (`prettier-plugin`, `biome-plugin`) share class-string
formatting logic via `@styled-cva/core/formatting`. When extending that
logic, put pure helpers in core and re-export from the consumers; do not
duplicate. `eslint-plugin` predates this hoist and still keeps its own
`countClasses` / `normalizeClasses` helpers — fine, but new shared logic
goes in `core/formatting`.

A Claude Code skill lives at `.claude/skills/styled-cva/` — committed and
versioned with the library. It loads automatically when working in this
repo. `.claude-plugin/marketplace.json` publishes it as the `styled-cva`
plugin straight from `main`, so there is no build or release step. Keep SKILL.md in sync when consumer-facing API changes — that
includes the intrinsic CVA shorthand surface, plugin recipes, and Preact
compat instructions.

## Commands

From repo root:

| Command          | What it does                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `bun install`    | Install workspace deps                                                                                                          |
| `bun run build`  | Build all publishable packages + docs                                                                                           |
| `bun run test`   | All packages' test suites (vitest for framework adapters, `bun:test` for core / eslint-plugin / prettier-plugin / biome-plugin) |
| `bun run lint`   | All packages' eslint                                                                                                            |
| `bun run format` | Prettier across the repo                                                                                                        |

Per-package (run from the package directory):

| Command           | What it does                                                 |
| ----------------- | ------------------------------------------------------------ |
| `bun run compile` | Typecheck only — uses `tsconfig.build.json` (excludes specs) |
| `bun run test`    | Vitest                                                       |
| `bun run lint`    | ESLint                                                       |
| `bun run bundle`  | tsup → `dist/`                                               |
| `bun run build`   | `compile && bundle`                                          |

`compile` is the fast path used by CI/build; it skips specs. Vitest does
not typecheck. In `react`, `test` runs `typecheck` (`tsconfig.json`, with
specs) first, so type tests fail CI. `solid` and `vue` specs are
typechecked only in the IDE.

## Type-system landmines

These are the non-obvious things that have broken before — read before
editing `types.ts` or `styled-cva.{ts,tsx}`.

### Don't replace `{}` with `Record<string, never>` or `Record<string, unknown>`

`Record<string, *>` introduces an index signature. Inside
`TailwindPropHelper<P, O>`'s `Pick<M, keyof M>` flatten, `keyof` then
widens to `string | number` and the `Pick` collapses to the index
signature only — silently dropping every literal-union variant prop
(`$variant: "primary" | "secondary"` → `string`) at JSX call sites.

If a lint rule complains about empty `{}`, use `object` (no index
signature, satisfies `no-empty-object-type`). Do **not** "fix" with
`Record<…>`. Locked in by the regression test in
`packages/solid/src/lib/styled-cva/styled-cva.spec.tsx` —
`should preserve $variant union at the JSX call site`.

### Variance markers go on interfaces, not the `TailwindComponent` alias

`TailwindComponent<P, O>` is `IsTwElement & TailwindComponentBase<P,O> & WithStyle<P,O>`.
TS rejects `in out` markers on type aliases whose body is an
intersection. Put the markers on `TailwindComponentBase`, `WithStyle`,
and `TemplateFunction` (interfaces) — they're where the variance worker
actually probes. Without markers, the worker returns `"unreliable"` and
TS falls back to slow structural relations.

### `root` lives in one CVA signature, not in an overload

`StyledConfig` in `packages/core/src/scope/types.ts` has the types of `root` for
all adapters. An extra overload for it makes the errors of each config worse.
Import it from `@styled-cva/core/scope`, never from the main entry: the adapters
re-export the main entry, so its exports are public. In React, read
`React.createContext` from the namespace. React's server build does not have it,
and server components import the main entry.

### Transient prop convention

Variant prop names by convention start with `$` (e.g. `$variant`,
`$size`, `$tone`). Runtime: `omitTransientProps` strips them before
forwarding to the DOM. Types: `ExtractTransientProps<P>` (in the React
package) maps over `keyof P` and keeps only `${string}`-prefixed keys —
use this whenever you need "the variant slice" of a CVA component's
props (don't hardcode `$variant`).

### `Pick<M, keyof M>` is not redundant

`TailwindPropHelper`'s body looks like an identity but it's load-bearing
for `$as` overload resolution and for flattening hover display. Keep it.
If you need to optimize, cache `M = MergeProps<O, P>` in a default type
parameter so `keyof` and `Pick` share one instantiation — don't remove
the wrapper.

## Conventions

- **Commits**: Conventional Commits with optional scope. Common scopes:
  `(react)`, `(solid)`, `(vue)`, `(core)`, `(eslint-plugin)`,
  `(prettier-plugin)`, `(biome-plugin)`, `(types)`,
  `(docs)`. Use `feat`, `fix`, `perf`, `refactor`, `chore`, `docs`,
  `test`. One commit ≈ one logical change; per-package fixes get their
  own commit.
- **Tests** live next to the code as `*.spec.{ts,tsx}` — never in a
  separate `__tests__` directory.
- **Type tests** use `ts-expect`'s `expectType<TypeEqual<…>>(true)`
  pattern. When fixing an inference bug, add a test that exercises the
  _exact_ path that broke (e.g. `Parameters<typeof X>[0]` for the JSX
  call-site path, distinct from `ComponentProps<typeof X>` which routes
  through a different overload).
- **Don't commit** `docs/next-env.d.ts` — autogenerated by Next.js,
  flips between paths depending on `next dev`/`build`.
- **Lint configs**: every package uses an ESLint 10 flat config. The
  framework adapters (`react`, `solid`, `vue`) use `eslint.config.mjs`
  (they are CommonJS packages); the tooling packages (`eslint-plugin`,
  `prettier-plugin`) use `eslint.config.js`. `biome-plugin` ships no
  source-language code. Mirror the closest neighbor when adding a new
  package.

## Tooling

- TypeScript: `^6.0.3`, project tsconfigs extend `tsconfig.base.json`
  which uses `@tsconfig/strictest`. Hold at 6 until `typescript-eslint`
  supports TS 7; the tsconfigs already use TS 7-safe options
  (`moduleResolution: "Bundler"`, explicit `types`).
- `compile` and `typecheck` run `bun check` (Bun 1.5+), which checks as
  TypeScript 7.1. tsup builds the declarations with TypeScript 6, so the
  source must be valid in both. At the repo root, `bun check` runs the
  `check` script; use `bun check --no-script` there.
- TS 6+ no longer auto-loads `@types/*`: a package that uses `bun:test`
  needs `"types": ["bun"]` in its tsconfig.
- Vitest with `happy-dom` (react), `@solidjs/testing-library` (solid),
  Vue Test Utils (vue); jest-dom matchers come from
  `import "@testing-library/jest-dom/vitest"` in each `vitest.setup`.
  `bun:test` for `core`, `eslint-plugin`, `prettier-plugin`,
  `biome-plugin`.
- `eslint-plugin-react` 7.x predates ESLint 10, so the react config wraps
  it in `fixupConfigRules` from `@eslint/compat`.
- tsup for bundling (framework adapters + prettier-plugin; `biome-plugin`
  ships `.grit` source directly with no build).
- GritQL rules in `biome-plugin` rely on two non-obvious Biome behaviours.
  **Safe plugin fixes are re-applied until no rule rewrites**, so each rule
  is written as one small rewrite plus recursion — do not hand-unroll a
  loop into repeated arms, it converges anyway. And **`<: r"…"` is a full
  match, not a search**, so seeing past a newline needs explicit
  `[\s\S]*` bookends; `(?m)` is not honoured. Both are load-bearing and
  covered by `src/rules.spec.ts`. Three more traps: **`bubble($x)` does
  not carry `$x`'s binding**, so it is a fresh variable inside (check the
  styled-cva root at the match site with `within JsModule()`, as
  `styled_cva_root` does); **a named pattern as the rule root matches
  nothing**, so root on a node type and test the named pattern
  in its `where`; and **`or` does not backtrack** into a later arm when
  a following `where` fails, so put arm-specific checks inside the arm.
  Two more: **a helper that runs per candidate must not walk the whole
  file** (`within JsModule() … contains …` made every rule quadratic, #35;
  use a regex over the file text or scan `JsModule(items = …)`), and
  **`register_diagnostic` is not rolled back** when a later condition fails,
  so put all pure filters before any rewrite or diagnostic.
- Bun is the package manager (`packageManager` field). Don't switch to
  npm/pnpm/yarn.

## Releases

Changesets-driven. See [`RELEASING.md`](./RELEASING.md). One-liner:

```bash
bun run changeset      # add a changeset
bun run release:all    # or, step by step:
bun run version        # consume changesets, bump versions, write CHANGELOGs
git add -A && git commit -m "chore(release): version packages"
bun run release        # build + publish to npm
bunx changeset git-tag # create per-package @scope/pkg@version git tags
git push && git push --tags
```

`release:react`, `release:solid`, `release:vue`, `release:rescript`, `release:eslint-plugin`,
`release:prettier-plugin`, `release:biome-plugin`
are also available for single-package publishes (manual flow).

## When you're unsure

- Mirror an existing pattern from another package — they're aligned by
  design.
- Add the regression test before changing the type. If you can't write
  a test that fails before your change and passes after, you're not
  fixing the right thing.
- For type-perf work, capture
  `tsc --noEmit --extendedDiagnostics | grep -E 'Instantiations|Check time'`
  before and after.
