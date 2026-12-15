# Lint and format tooling

Three first-party plugins ship in the same monorepo. They are independent — install only what your toolchain uses.

| Package                       | Role                                                                       | Fixable?                                     |
| ----------------------------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| `@styled-cva/eslint-plugin`   | Suggest extracting JSX with many classes into a styled component           | Yes (ESLint auto-fix)                        |
| `@styled-cva/prettier-plugin` | Normalize whitespace + multiline long inline `tw\`…\``and`cva()` strings   | Yes (Prettier rewrite)                       |
| `@styled-cva/biome-plugin`    | Normalize, wrap and lint class strings during `biome lint` / `biome check` | Yes for 6 of 8 rules (`biome check --write`) |

## `@styled-cva/eslint-plugin`

ESLint 9 flat config:

```js
// eslint.config.js
import styledCvaPlugin from "@styled-cva/eslint-plugin";

export default [
  {
    plugins: { "@styled-cva": styledCvaPlugin },
    rules: {
      "@styled-cva/prefer-styled-cva": ["warn", { threshold: 5 }],
    },
  },
];
```

The `prefer-styled-cva` rule reports lowercase JSX elements whose `className` has more than `threshold` classes. The auto-fix adds the `tw` import if missing, creates a named styled component above the call site, and replaces the element. Only native HTML elements are considered — custom components are ignored.

## `@styled-cva/prettier-plugin`

```bash
bun add -D @styled-cva/prettier-plugin
```

```json
// .prettierrc
{
  "plugins": ["@styled-cva/prettier-plugin", "prettier-plugin-tailwindcss"]
}
```

**Order matters.** Load `@styled-cva/prettier-plugin` **before** `prettier-plugin-tailwindcss` so class sorting runs on the already-normalized output.

What it rewrites:

- `tw.tag\`…\``and`tw(Component)\`…\``tagged templates — whitespace normalized; multi-lined when the single-line form would overflow`printWidth`
- `tw.tag.cva({ base: "…", variants: { …: { …: "…" } } })` — `base` string and each variant option string whitespace-normalized (single-line strings stay strings)

Skipped:

- Templates containing `${…}` interpolations
- Renamed/aliased `tw` imports

## `@styled-cva/biome-plugin`

Requires `@biomejs/biome >= 2.0`.

```bash
bun add -D @styled-cva/biome-plugin @biomejs/biome
```

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/2.0.0/schema.json",
  "plugins": [
    "./node_modules/@styled-cva/biome-plugin/rules/normalize-tw-classes.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/multiline-long-tw.grit"
  ]
}
```

Biome plugins are referenced by relative path (no package-name shorthand in Biome 2.x).

Enable each rule you want by its path. All rules live in `rules/`:

| Rule                       | Checks                                            | Safe fix                                  |
| -------------------------- | ------------------------------------------------- | ----------------------------------------- |
| `normalize-tw-classes`     | Whitespace runs in a `tw\`…\`` template           | Yes                                       |
| `normalize-cva-classes`    | Whitespace in `cva(base, config)` class strings   | Yes                                       |
| `multiline-long-tw`        | A `tw\`…\`` line over 80 characters               | Yes, wraps the template                   |
| `multiline-long-variant`   | A `cva` base or variant string over 80 characters | Yes, wraps it into an array               |
| `prefer-size-class`        | Identical `w-n h-n`                               | Yes, `size-n`                             |
| `prefer-boolean-shorthand` | A variant with only a `true` arm                  | Yes, the shorthand value                  |
| `prefer-cva-variants`      | A JSX `className` that picks classes by state     | No, use a `$` variant                     |
| `no-class-interpolation`   | A class string built by `${…}` or `+`             | No, use a `tw` component or a class array |

Rules match only the file's styled-cva root: a default import from `@styled-cva/*`, or a bare `tw` when nothing else binds it. Biome re-applies safe fixes until no rule rewrites, so one `--write` converges. To run a rule on some files only, use the object form: `{ "path": "…/rule.grit", "includes": ["src/**/*.tsx"] }`.

## Recommended composition

If your project uses both Prettier and Biome:

- **Prettier** handles formatting (auto-fix on save)
- **Biome** handles linting (CI gate)
- `@styled-cva/prettier-plugin` rewrites, `@styled-cva/biome-plugin` flags any remaining drift

The pair gives you autofix in editors + a CI-safe gate that doesn't depend on a Prettier run having happened.

## VSCode Tailwind IntelliSense

See [vscode-tailwind-intellisense.md](./vscode-tailwind-intellisense.md) for the full `tailwindCSS.experimental.classRegex` block (tagged templates, `tw.tag(base, { variants })`, `cva()`, `cn()`). The container regex **must** use a capturing group such as `([^;]*)` around the full argument list — matching only `tw.span(` will not surface variant strings.
