# AGENTS.md

Operating rules for human and AI contributors. Repo-local: they override external skill defaults.

## What this repo is

Typed, styled-components-like libraries for Tailwind CSS, built on class-variance-authority, and the lint and format plugins that go with them. For users: [`README.md`](./README.md). For releases: [`RELEASING.md`](./RELEASING.md).

| Path                                      | What it holds                                                               |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| `packages/core`                           | `cva`, `cn` and the scope of a component with parts. No UI dependency       |
| `packages/{react,solid,vue}`              | The framework adapters                                                      |
| `packages/rescript`                       | ReScript v12 bindings for the React adapter                                 |
| `packages/{eslint,prettier,biome}-plugin` | The plugins. The Biome one ships `.grit` files and has no build             |
| `examples/{react,solid,vue}`              | Private. Each one builds against the packages as a consumer does            |
| `docs`                                    | Private. Fumadocs site, with an MCP server at `/api/mcp`. Vercel deploys it |

- The three adapters have almost the same types (`types.ts` and `styled-cva.{ts,tsx}`). When you change one, change the others: a difference in this layer is a bug.
- `prettier-plugin` and `biome-plugin` share class-string logic through `@styled-cva/core/formatting`. Put new shared helpers there. `eslint-plugin` is older and keeps its own `countClasses` and `normalizeClasses`.
- The Claude Code skill in `.claude/skills/styled-cva/` goes to users straight from `main`, through `.claude-plugin/marketplace.json`. Keep it in sync when the public API changes.

## Toolchain

- **Bun** only, at the version in `packageManager`. No npm, yarn or pnpm. The one exception is `npm publish`, in `scripts/publish.ts`.
- **Biome** for lint and format: `biome.base.json` is the shared base, `biome.json` holds the overrides of this repo.
- **TypeScript** strict, from `tsconfig.base.json`. Name each flag that a package turns off, and why. No package turns one off.
- **TypeScript 6 and 7** both read the source. `bun check` (TypeScript 7.1) does the typecheck, and tsup emits the declarations with TypeScript 6. Stay on 6 until tsup can emit with 7.
- **ESLint** lints two places. `packages/solid` uses `eslint-plugin-solid`: its `solid/reactivity` rule finds a prop read outside a tracked scope, and Biome has no such rule. `examples/react` uses our plugin as a consumer does.
- **Lefthook** installs the hooks on `bun install`: `pre-commit` formats and lints staged files, `commit-msg` removes AI co-author trailers and runs commitlint, `pre-push` runs `bun run check`.

## Commands

- `bun run check`: the only gate. CI and the pre-push hook run it. It covers build, lint, typecheck, tests and packaging.
- `bun run lint:fix`, `bun run typecheck`, `bun run test`, `bun run build`: one part at a time.
- `bun run check:packaging`: needs a build. It packs each package as a release does, installs it with only what it declares, then loads every entry point in Node.
- `bun run docs`: the docs site, in dev mode.
- `bun run build:examples`, `bun run check:eslint`, `bun run docs:build`: the other parts of the gate. The docs build also typechecks the code samples on the home page.
- One test file: `bun test src/x.spec.ts` or, in an adapter, `bunx vitest --run src/x.spec.tsx`, from the package directory.
- At the repo root, `bun check` runs the `check` script. For the type checker, use `bun check --no-script -p packages/solid`.

## Quality bar

- No `any` outside specs. No non-null assertion.
- No `@ts-expect-error` and no `as unknown as` without a comment that names the reason.
- Never skip a hook, and never weaken a test, a lint rule or a check to get green.
- No new runtime dependency without discussion.

- The adapters and `core/src/{cva,scope}` may use `any`, and the three `types.ts` files may use `{}`. The overrides are in `biome.json`.
- A change to the types must not change the emitted declarations by accident: compare `dist/*.d.ts` before and after.

## Commits

Conventional Commits, and the scope is required: a folder name in `packages/`, or `repo`, `deps`, `ci`, `docs`, `release`. Imperative subject, 50 characters or less. No AI attribution, no emoji.

## Tests

- `bun:test`: core, the plugins and `scripts/`. Vitest with happy-dom: the adapters. ReScript runs its own spec on `bun:test`.
- Tests are next to the code, as `*.spec.{ts,tsx}`. A package that uses `bun:test` needs `"types": ["bun"]` in its tsconfig. The jest-dom matchers come from `vitest.setup`.
- Type tests use `expectType<TypeEqual<…>>(true)` from `ts-expect`. `bun run typecheck` checks them: each adapter has `tsconfig.json` (with specs) and `tsconfig.build.json` (without them, so the source cannot use test types).
- When you fix an inference bug, test the exact path that broke. `Parameters<typeof X>[0]` is the JSX call site, and `ComponentProps<typeof X>` goes through a different overload.

## PRs

- A change to a published package needs a changeset: `bun run changeset`. If it needs no release, run `bunx changeset --empty`.
- CI must be green before a merge. Its check is "Typecheck, lint, test". GitHub does not enforce it here: `main` has no branch protection.
- Do not commit a change to `docs/next-env.d.ts`: Next.js writes it, and `dev` and `build` write different paths.

## Releases

- When a changeset that names a package reaches `main`, `release.yml` opens or updates the pull request "chore(release): version packages". An empty changeset waits for the next one. GitHub can hold CI on that pull request: approve the run by hand.
- When it merges, `release.yml` publishes every version that is not on npm, with OIDC and provenance, then makes the tags and the GitHub releases. It uses no npm token.
- If npm refuses a package, the release skips only the packages that need it, publishes and tags the rest, and fails. Correct the cause, then start the Release workflow by hand: it skips what is on npm.
- Publish the first version of a new package from a clean `main` with `bun run release`. Then add its trusted publisher on npmjs.com (workflow `release.yml`).

## Type-system landmines

These are the non-obvious things that have broken before — read before
editing `types.ts` or `styled-cva.{ts,tsx}`.

### Don't replace `{}` with `Record<string, never>` or `Record<string, unknown>`

`Record<string, *>` introduces an index signature. Inside
`TailwindPropHelper<P, O>`'s `Pick<M, keyof M>` flatten, `keyof` then
widens to `string | number` and the `Pick` collapses to the index
signature only — silently dropping every literal-union variant prop
(`$variant: "primary" | "secondary"` → `string`) at JSX call sites.

`biome.json` turns `noBannedTypes` off for the three `types.ts` files. If
you must replace `{}` elsewhere, use `object` (no index signature). Do
**not** "fix" with `Record<…>`. The regression test is
`should preserve $variant union at the JSX call site` in
`packages/solid/src/lib/styled-cva/styled-cva.spec.tsx`.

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

### Known type bugs

Two specs name a bug in the published types with `@ts-expect-error`. When you
fix the type, TypeScript reports the comment as unused: remove it then.

- Solid: the props of a CVA component (`ComponentProps<typeof X>`) are `any`, so
  a wrong variant value gives no error.
- Vue: `.withProps()` of `tw(C)(base, config)` and `tw(C).cva(base, config)` accepts the variants and `data-*`,
  but rejects the props of `C`. `tw(C, base, config)` does not have the bug.

## GritQL rules in `biome-plugin`

GritQL rules in `biome-plugin` rely on two non-obvious Biome behaviours.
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

## When you're unsure

- Mirror an existing pattern from another package — they're aligned by
  design.
- Add the regression test before changing the type. If you can't write
  a test that fails before your change and passes after, you're not
  fixing the right thing.
- For type-perf work, capture
  `tsc --noEmit --extendedDiagnostics | grep -E 'Instantiations|Check time'`
  before and after.
