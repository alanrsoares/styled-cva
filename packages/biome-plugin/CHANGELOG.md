# @styled-cva/biome-plugin

## 0.6.1

### Patch Changes

- e0d9304: Fix lint time that grew quadratically with file size (#35). The styled-cva root check ran a full-file scan for every candidate call or tag. It now reads the import name from the file text, scans only top-level imports, and skips calls with no class string argument.

## 0.6.0

### Minor Changes

- 90b7f73: Add two report-only rules. `prefer-cva-variants` flags a JSX `className` that picks classes by state (a ternary, `&&`, `[…].join(" ")`, or a `${…}` with a condition, call or indexed lookup). `no-class-interpolation` flags a class string built by `${…}` or `+` from parts, in JSX, in a class-named `const`, or in a `cva()` `base` / `variants` slot.

### Patch Changes

- fc8b35b: Match only calls and tagged templates whose root is the styled-cva binding. Before, any `obj.method(a, b)` or `String.raw` tag matched, and the safe fixes rewrote ordinary strings: `s.replace(" ", "T")` became `s.replace("", "T")`.

  The binding now also resolves a single-quoted adapter import and a default import combined with named imports, and a `tw` from a named or namespace import of another library no longer counts as styled-cva. The cva rules also visit a call that omits the optional config, `tw.div("flex   gap-2")`.

## 0.5.0

### Minor Changes

- 17139f8: A variant can be an array of class values as a boolean shorthand: `$stuck: ["sticky top-0", shared]` is `{ true: [...], false: "" }`, and the prop types as `boolean`. `prefer-boolean-shorthand` also rewrites a true-only array arm.
- 8bd3936: Add `prefer-boolean-shorthand`: a safe fix that rewrites a `cva()` variant with only a string `true` arm (`$x: { true: "ring-2" }`) to the shorthand `$x: "ring-2"`.

## 0.4.0

### Minor Changes

- 37f2416: `normalize-cva-classes` now matches every `cva(base, config)` call shape — `tw.tag(base, config)`, `tw(Component, base, config)`, `tw.tag.cva(…)` and `tw(Component).cva(…)` — and normalizes the positional `base`. It used to look for a `base` key that the config does not have. New rule `multiline-long-variant` wraps a long `base` or `variants.*.*` class string into an array, one chunk per line.

## 0.3.0

### Minor Changes

- 24fd27d: Autofix coverage for every rule, plus `cva()` class strings and aliased imports.

  - `multiline-long-tw` now registers a **safe fix** that wraps a long class list across lines, packed greedily to 74 characters. It was diagnostic-only before.
  - New rule **`normalize-cva-classes`** normalizes `base`, every `variants.*.*` option and `compoundVariants[].class` / `[].className` in a `tw.tag.cva({ … })` config. Object keys and `defaultVariants` values are left alone.
  - `prefer-size-class` now also collapses `w-`/`h-` pairs inside multi-line templates, which the previous single-line-anchored implementation skipped. Its 16 enumerated position arms collapse to 2 with no behaviour change.
  - `normalize-tw-classes` replaces a nine-stage hand-unrolled split/join with three arms plus recursion.
  - All rules now **resolve the local styled-cva binding** instead of hard-coding `tw`: an aliased default import from any `@styled-cva/*` adapter is followed, a bare `tw` is still assumed when there is no such import, and a `tw` imported from another library is no longer flagged.

  Rules are written as one small rewrite plus recursion, relying on Biome re-applying safe plugin fixes until no rule rewrites — a single `biome check --write` reaches the fixpoint.

## 0.2.0

### Minor Changes

- 3883a69: Add safe auto-fix rewrites for `@styled-cva/biome-plugin` via Biome GritQL (`biome lint --write` / `biome check --write`):
  - `normalize-tw-classes`: collapses runs of spaces/tabs and trims irregular whitespace
  - `prefer-size-class`: converts identical width and height classes (e.g. `w-4 h-4`, `md:w-8 md:h-8`) into shorthand `size-n` (`size-4`, `md:size-8`)
