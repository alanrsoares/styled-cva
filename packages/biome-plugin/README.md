# @styled-cva/biome-plugin

Biome GritQL plugin for [@styled-cva/react](https://www.npmjs.com/package/@styled-cva/react) (and the solid / vue / svelte adapters). Provides **safe auto-fixes** and **lint diagnostics** for the class strings in styled-cva tagged templates and `cva()` configs.

Part of the [styled-cva](https://github.com/alanrsoares/styled-cva) monorepo.

## Rules

| Rule                       | What it does                                                                                      | Fix  |
| -------------------------- | ------------------------------------------------------------------------------------------------- | ---- |
| `normalize-tw-classes`     | Collapses whitespace runs and trims a single-line `tw` template's class string                    | safe |
| `normalize-cva-classes`    | Same normalization for `base`, `variants.*.*` and `compoundVariants[].class` in a `cva()` call    | safe |
| `multiline-long-tw`        | Wraps a class string with a line over 80 characters across lines                                  | safe |
| `multiline-long-variant`   | Wraps a long `base` or `variants.*.*` string in a `cva()` call into an array, one chunk per line  | safe |
| `prefer-size-class`        | Rewrites identical width/height (`w-4 h-4`, `md:w-8 md:h-8`) to `size-n`                          | safe |
| `prefer-boolean-shorthand` | Rewrites a `cva()` variant with only a `true` arm (`$x: { true: "…" }`) to `$x: "…"`              | safe |
| `prefer-cva-variants`      | Flags a JSX `className` that picks classes by state (ternary, `&&`, `.join(" ")`, `${…}` lookup)  | none |
| `no-class-interpolation`   | Flags a class string built by `${…}` or `+` from parts, in JSX, a class `const` or a `cva()` slot | none |

The first six register a **safe** fix, so `biome check --write` / `biome lint --write` applies them. The last two report only: the fix is a variant or a component, and its name and boundary are the author's choice.

### Fixes converge, they do not just fire once

Every rule is written as **one small rewrite plus recursion**: `normalize-tw-classes` collapses one whitespace run, `prefer-size-class` collapses one `w-`/`h-` pair, `multiline-long-tw` splits one line. Biome re-applies safe plugin fixes until no rule rewrites, so a single `--write` reaches the fixpoint:

```ts
// before
const A = tw.div`w-4 h-4 gap-2 w-8 h-8`;
// after one `biome lint --write` — both pairs, not just the first
const A = tw.div`size-4 gap-2 size-8`;
```

### `multiline-long-tw`

```ts
// before
const Header = tw.div`-mx-4 flex flex-col gap-4 border-b border-border/90 px-4 pt-3 pb-7 sm:-mx-6 sm:flex-row sm:items-end sm:justify-between sm:px-6`;

// after
const Header = tw.div`
  -mx-4 flex flex-col gap-4 border-b border-border/90 px-4 pt-3 pb-7
  sm:-mx-6 sm:flex-row sm:items-end sm:justify-between sm:px-6
`;
```

Lines are packed greedily to 74 characters, which leaves the 2-space indent inside an 80-column budget. GritQL has no arithmetic, but a greedy bounded repetition followed by a required space makes the same decision a width-aware wrapper does.

**The budget and the indent are fixed.** GritQL cannot read plugin options, and the matched node carries no column information, so a deeply nested declaration is wrapped to the same 2-space indent as a top-level one. Reach for [`@styled-cva/prettier-plugin`](../prettier-plugin) when the indent has to follow the source column — it calls the real width-aware formatter in [`@styled-cva/core/formatting`](../core).

### `cva()` call forms

`normalize-cva-classes` and `multiline-long-variant` visit all four shapes that forward `(base, config)` to `cva`, with or without the optional `config`: `tw.tag(base, config)`, `tw(Component, base, config)`, and the deprecated `tw.tag.cva(base, config)` / `tw(Component).cva(base, config)`. `base` is the first positional argument — the config object has no `base` key.

### `multiline-long-variant`

```ts
// before
const Rail = tw(Sidebar, "group absolute inset-y-0", {
  variants: {
    $expanded: {
      true: "w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4 [&_[data-slot=sidebar-group-label]]:delay-300 [&_[data-sidebar=menu-button]>span:last-child]:animate-in",
    },
  },
});

// after
      true: [
        "w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4",
        "[&_[data-slot=sidebar-group-label]]:delay-300",
        "[&_[data-sidebar=menu-button]>span:last-child]:animate-in",
      ],
```

`ClassValue` accepts an array of strings, so types and runtime output do not change, and each chunk stays a separate class group in a diff. A string over 68 characters is split at its last space inside that budget; a long element of an array you wrote yourself is split the same way. A string with no space to split at is left alone, and so is a string nested in an element expression such as `active && "…"`. Both quote styles are matched and the source quote is kept. The indent is fixed (8 spaces for a variant option, 2 for `base`) — run the Biome formatter afterwards, or use the Prettier plugin, when it has to follow the source.

### `prefer-cva-variants`

```tsx
// flagged
<header className={`flex gap-3 ${stuck ? "sticky top-0" : ""}`} />
<div className={["flex", open ? "border-b" : "px-4"].join(" ")} />
<p className={quiet ? "sr-only" : undefined} />
<p className={`px-2 ${toneOf(selected)} ${SIZE[depth]}`} />

// prefer
const Header = tw.header("flex gap-3", { variants: { $stuck: "sticky top-0" } });
<Header $stuck={stuck} />
```

A `${…}` with a condition, a call or an indexed lookup counts as a pick by state. `cn(…)` / `clsx(…)` calls, a ternary between two variables and a static `styles["root"]` are left alone.

### `no-class-interpolation`

```tsx
// flagged
<TableHead className={`${MENU_COLUMN} text-end`} />
<div className={`flex gap-2 ${className}`} />
const STUCK_HEADER = `sticky z-10 bg-card ${belowCompactBar}`;
const rowCls = "px-3 py-2 " + tone;
tw.div("flex", { variants: { $stuck: `sticky ${belowCompactBar}` } });

// prefer
tw.div("flex", { variants: { $stuck: ["sticky z-10", belowCompactBar] } });
```

Tailwind's scanner sees only the literal parts, so a class that exists only in a variable is not generated. No normalization rule sees the string, and a hand-appended `${className}` loses a conflicting base class that a `tw` component would merge. A `const` is flagged only when its name marks it as classes (`SCREAMING_CASE`, or a name with `class` / `cls`) and its literal parts are class-like, with at least one Tailwind utility. Suppress a site that a third-party API forces:

```tsx
// biome-ignore lint/plugin/no-class-interpolation: Chart takes one string
<Chart className={`h-64 ${theme}`} />;
```

### Binding resolution

The rules resolve the local styled-cva binding rather than hard-coding `tw`:

- an aliased default import from any `@styled-cva/*` adapter is followed — `import sc from "@styled-cva/solid"` makes `sc.div\`…\`` match;
- otherwise a bare `tw` is assumed, so files that re-export `tw` from a local module still lint;
- unless the file imports `tw` from somewhere else, in which case that library's `tw\`…\`` templates are left alone.

The check runs at each call and tag, on its root identifier. `s.replace(" ", "T")`, ``String.raw`…` `` and `foo.bar(str, { … })` never match, with or without a styled-cva import. A bare `tw` is not followed when the file imports styled-cva under another name.

## Installation

```bash
bun add -D @styled-cva/biome-plugin @biomejs/biome
```

**Peer dependency:** `@biomejs/biome` `>= 2.0`.

## Configuration

In `biome.json` reference the `.grit` files directly by path:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.0.0/schema.json",
  "plugins": [
    "./node_modules/@styled-cva/biome-plugin/rules/normalize-tw-classes.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/normalize-cva-classes.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/multiline-long-tw.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/multiline-long-variant.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/prefer-size-class.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/prefer-boolean-shorthand.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/prefer-cva-variants.grit",
    "./node_modules/@styled-cva/biome-plugin/rules/no-class-interpolation.grit"
  ]
}
```

Biome plugins are referenced by relative path; there is no package-name shorthand in Biome 2.x.

Note that `plugins` inside an `overrides` entry is **additive** — an override's plugins run in addition to the ones declared at the top level and by earlier overrides, so these can be scoped to the app that uses styled-cva without losing the rest.

## Relationship to the Prettier plugin

`@styled-cva/prettier-plugin` runs the real formatter from `@styled-cva/core/formatting`: it knows the print width, the tab width and the source column, and it reflows on save. This plugin re-derives a narrower version of the same behavior in GritQL because Biome plugins cannot call JavaScript.

Use both if you format with Prettier and lint with Biome. If Biome is your only tool, this plugin covers normalization, wrapping and `size-n` on its own.

## Caveats

- **80/74 is not configurable.** GritQL has no plugin options; fork the `.grit` file to change the budget.
- **Only static, single-chunk templates are visited.** A template with an interpolation (`tw.div\`flex ${x}\``) is skipped — its chunks are not the whole class list, so normalizing them in isolation is not sound.
- **`compoundVariants` matching is by property name** (`class` / `className`), not by position in the array.
- **Escapes are not decoded.** A literal `\t` in source is two characters to the regex, not a tab; only real horizontal whitespace is normalized.

## Tests

Fixtures live under `fixtures/{valid,invalid}/`; the package's own `biome.json` enables every rule and scopes linting to that directory. `src/rules.spec.ts` shells out to `biome lint --reporter=json` for diagnostics and to `biome lint --write` on throwaway fixtures for fixpoint output.

```bash
bun test
```
