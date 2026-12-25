---
"@styled-cva/core": minor
"@styled-cva/react": minor
"@styled-cva/solid": minor
"@styled-cva/vue": minor
---

Add the `root` option: set a variant once on a root element, and style several elements with it.

```tsx
const Panel = tw.section("flex flex-col", {
  root: true,
  variants: { $centered: "items-center" },
});

const PanelHeading = tw.div("flex flex-col gap-2", {
  root: Panel,
  variants: { $centered: "text-center" },
});

<Panel $centered>
  <PanelHeading>…</PanelHeading>
</Panel>;
```

In React, `root` uses context, so files that use it need `"use client"` in a framework with server components.

`cva` now also applies `compoundVariants` when the config has no `variants`.
