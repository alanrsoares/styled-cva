<p align="center">
  <img src="docs/public/styled-cva.svg" alt="styled-cva logo" width="128" height="128" />
</p>

<h1 align="center">styled-cva</h1>

<p align="center">
  <strong>A typesafe, <a href="https://github.com/joe-bell/cva">class-variance-authority-based</a>, styled-components-like library for authoring React components with Tailwind CSS.</strong>
</p>

<p align="center">
  <a href="https://biomejs.dev"><img alt="Checked with Biome" src="https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome" /></a>
  <a href="https://github.com/alanrsoares/styled-cva"><img alt="License" src="https://img.shields.io/github/license/alanrsoares/styled-cva" /></a>
  <a href="https://www.npmjs.com/package/@styled-cva/react"><img alt="Types" src="https://img.shields.io/npm/types/@styled-cva/react" /></a>
  <a href="https://www.npmjs.com/package/@styled-cva/react" rel="nofollow"><img src="https://img.shields.io/npm/v/@styled-cva/react.svg?sanitize=true"></a>
</p>

<p align="center">
  <img src="docs/public/illustrations/variant-flow.svg" alt="A tangled className string flows through tw.button and fans out into primary, secondary and ghost variants" width="720" />
</p>

> ⚠️ styled-cva 0.5.x only supports React ≥19.x. If you're on React 18, use the latest 0.3.x ⚠️

## Installation

npm

```bash
npm i --save @styled-cva/react
```

pnpm

```bash
pnpm add @styled-cva/react
```

bun

```bash
bun add @styled-cva/react
```

## Usage

### Quick example

```tsx
import tw from "@styled-cva/react";

const Button = tw.button`bg-blue-500 text-white font-bold py-2 px-4 rounded`;
<Button>Click me</Button>;
```

[Full documentation →](https://github.com/alanrsoares/styled-cva/tree/main/docs)

### Preact

`@styled-cva/react` runs on [Preact](https://preactjs.com/) via the standard `preact/compat` bundler alias — no styled-cva code changes required. See [Getting Started → Preact](docs/content/docs/getting-started.mdx#preact) for Vite, Webpack, and Next.js snippets.

### Agent skill (Claude Code)

A consumer-facing skill ships with the repo at [.claude/skills/styled-cva/](.claude/skills/styled-cva/). It loads automatically when you work inside this repo. The repo is also a Claude Code plugin marketplace, so you can install the skill in any project:

```text
/plugin marketplace add alanrsoares/styled-cva
/plugin install styled-cva@styled-cva
```

The skill updates when you run `/plugin marketplace update styled-cva`.

## Monorepo

<p align="center">
  <img src="docs/public/illustrations/tooling-flow.svg" alt="A file with ragged class strings passes through prettier and biome check and comes out tidy" width="720" />
</p>

| Package                                              | Description                                                                                              |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [packages/core](packages/core)                       | **@styled-cva/core** – shared `cva`, `cn`, helpers (published)                                           |
| [packages/react](packages/react)                     | **@styled-cva/react** – React adapter (published)                                                        |
| [packages/solid](packages/solid)                     | **@styled-cva/solid** – Solid adapter (published)                                                        |
| [packages/vue](packages/vue)                         | **@styled-cva/vue** – Vue adapter (published)                                                            |
| [packages/rescript](packages/rescript)               | **@styled-cva/rescript** – ReScript bindings for the React adapter (published)                           |
| [packages/eslint-plugin](packages/eslint-plugin)     | **@styled-cva/eslint-plugin** – ESLint rule to extract classes to styled components (published)          |
| [packages/prettier-plugin](packages/prettier-plugin) | **@styled-cva/prettier-plugin** – Prettier plugin to normalize and multi-line `tw` templates (published) |
| [packages/biome-plugin](packages/biome-plugin)       | **@styled-cva/biome-plugin** – Biome GritQL diagnostics for `tw` templates (published)                   |
| [docs](docs)                                         | **@styled-cva/docs** – documentation site (private)                                                      |

## Development

**Requirements:** [Bun](https://bun.sh), at the version in `packageManager` in the root `package.json`.

```bash
bun install
bun run check
bun run docs
```

## Scripts

| Script              | Description                                                                     |
| ------------------- | ------------------------------------------------------------------------------- |
| `bun run check`     | The gate that CI runs: build, lint, typecheck, tests, examples, docs, packaging |
| `bun run build`     | Build all packages                                                              |
| `bun run lint`      | Lint and check the format with Biome                                            |
| `bun run lint:fix`  | Fix what Biome can fix                                                          |
| `bun run typecheck` | Check the types of the packages, their specs and the docs site                  |
| `bun run test`      | Run all tests                                                                   |
| `bun run docs`      | Start the docs site (Next.js)                                                   |
| `bun run clean`     | Remove the build output of all packages                                         |
| `bun run changeset` | Describe a change for the next release                                          |

Versioning uses [Changesets](https://github.com/changesets/changesets). See [RELEASING.md](RELEASING.md) for the full workflow.

## License

[The Unlicense](https://unlicense.org/) — public domain. See the [`LICENSE`](LICENSE) file at the repository root.
