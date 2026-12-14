---
"@styled-cva/core": minor
"@styled-cva/react": minor
"@styled-cva/solid": minor
"@styled-cva/vue": minor
"@styled-cva/biome-plugin": minor
---

A variant can be an array of class values as a boolean shorthand: `$stuck: ["sticky top-0", shared]` is `{ true: [...], false: "" }`, and the prop types as `boolean`. `prefer-boolean-shorthand` also rewrites a true-only array arm.
