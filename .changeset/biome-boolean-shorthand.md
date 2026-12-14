---
"@styled-cva/biome-plugin": minor
---

Add `prefer-boolean-shorthand`: a safe fix that rewrites a `cva()` variant with only a string `true` arm (`$x: { true: "ring-2" }`) to the shorthand `$x: "ring-2"`.
