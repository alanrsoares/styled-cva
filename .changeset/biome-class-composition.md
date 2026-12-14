---
"@styled-cva/biome-plugin": minor
---

Add two report-only rules. `prefer-cva-variants` flags a JSX `className` that picks classes by state (a ternary, `&&`, `[…].join(" ")`, or a `${…}` with a condition, call or indexed lookup). `no-class-interpolation` flags a class string built by `${…}` or `+` from parts, in JSX, in a class-named `const`, or in a `cva()` `base` / `variants` slot.
