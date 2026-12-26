# Releasing

CI does the releases, with [Changesets](https://github.com/changesets/changesets) and npm trusted publishing. No npm token exists.

These packages go to npm: `@styled-cva/core`, `react`, `solid`, `vue`, `rescript`, `eslint-plugin`, `prettier-plugin` and `biome-plugin`. The docs and the examples are private.

## Release a change

1. In your pull request, run `bun run changeset`. Select the packages and the bump type, and write a summary for the CHANGELOG. Commit the new file in `.changeset/`.
2. Merge the pull request. `release.yml` opens or updates the pull request "chore(release): version packages".
3. GitHub can hold CI on that pull request. Approve the run, then merge it when you want to release.
4. `release.yml` publishes every version that is not on npm, dependencies first. Then it makes one tag for each package (`@styled-cva/core@0.10.0`) and one GitHub release for each tag.

Do not make tags such as `v0.7.0`: the packages have different versions.

If npm refuses a package, the release skips only the packages that need it, publishes and tags the rest, and fails. The end of the log lists what npm refused and what the release skipped. Correct the cause, and start the Release workflow by hand. It skips what is on npm.

The agent skill needs no release. `.claude-plugin/marketplace.json` serves it from `main`, and users get it with `/plugin marketplace update styled-cva`.

## One-time setup

Do this for each package, with npm 11.15 or later. Without it, npm refuses the package, and the packages that need it do not go out.

```bash
npm trust github @styled-cva/core --file release.yml --repo alanrsoares/styled-cva --allow-publish
```

A new trusted publisher expires if it does not publish in two days, so do this just before the first release.

In the GitHub settings, under Actions, turn on "Allow GitHub Actions to create and approve pull requests".

## Release from your computer

Use this for the first version of a new package, because npm has no trusted publisher for a package that does not exist. Use it also when CI cannot publish. Such a release has no provenance.

```bash
npm login
bun run release --dry-run  # packs and checks, publishes nothing
bun run release            # needs a clean main, the same as origin/main
```
