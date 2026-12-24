# Releasing

These packages are published to npm: **@styled-cva/core**, **@styled-cva/react**, **@styled-cva/solid**, **@styled-cva/vue**, **@styled-cva/rescript**, **@styled-cva/eslint-plugin**, **@styled-cva/prettier-plugin**, and **@styled-cva/biome-plugin**. **@styled-cva/docs** is private. This repo uses [Changesets](https://github.com/changesets/changesets) for versioning and changelogs.

## One-time setup

1. **npm scope:** Create an organization `styled-cva` on [npmjs.com](https://www.npmjs.com) if needed.
2. **Log in:** `npm login` (or `bun login`).

## Workflow with Changesets

### 1. Add a changeset when you make a releasable change

```bash
bun run changeset
```

- Choose which package(s) to bump (any combination of publishable packages listed above).
- Choose bump type: patch / minor / major.
- Write a short summary (used in the CHANGELOG).
- Commit the new file under `.changeset/`.

### 2. Version and release

When you’re ready to release (e.g. after merging to `main`):

```bash
bun run version    # Consume changesets, bump package versions, update CHANGELOGs
bun install        # Update lockfile after version bumps
git add -A && git commit -m "chore(release): version packages"
bun run release    # Build and publish all versioned packages to npm
bunx changeset git-tag # Create per-package git tags (@scope/pkg@version) for what just shipped
git push && git push --tags
```

`bun run release` runs `bun run build` then `changeset publish`, which publishes only packages that had their version bumped.

Shortcut: `bun run release:all` runs all of the steps above. It runs `bun run release:preflight` first. The preflight stops the release when you are not on `main`, when the working tree has changes, or when `npm whoami` fails. Run `bun run release:preflight` alone to check before a release.

### 3. Tagging

The convention in this monorepo is **one git tag per published package per release**, formatted `@styled-cva/<pkg>@<version>` (e.g. `@styled-cva/core@0.7.0`). `bunx changeset git-tag` reads each `packages/*/package.json` after publish and creates exactly those tags — it is idempotent, so re-running on a release that's already tagged is a no-op.

Avoid single-version "release tags" (e.g. `v0.7.0`) — they lie about every package except one, and break the npm-version-to-git-SHA mapping for the others.

### 4. Agent skill

No step. The Claude Code plugin marketplace in `.claude-plugin/marketplace.json` serves the skill from `main`. Users get the new version with `/plugin marketplace update styled-cva`.

## Manual release (without changesets)

To bump and publish a single package without using changesets:

```bash
bun run bump:patch -- "@styled-cva/react"
bun run release:react
# or
bun run release:solid
# or
bun run release:vue
# or
bun run release:rescript
# or
bun run bump:patch -- "@styled-cva/eslint-plugin"
bun run release:eslint-plugin
# or
bun run release:prettier-plugin
# or
bun run release:biome-plugin
```

These commands do not publish `@styled-cva/core` and do not change the core range in the package's `dependencies`. If the package uses something that the published core does not have, use the changesets flow. It publishes core and raises the range. If you do not, users can get the new package with an old core, and the import fails.

Dry run: `bun publish --cwd packages/react --dry-run`

## From package directory

```bash
cd packages/react
bun run build
bun publish
# or
cd packages/eslint-plugin
bun run build
bun publish
```
