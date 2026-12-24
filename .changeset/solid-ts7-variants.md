---
"@styled-cva/solid": patch
---

Fix the variant types of a wrapped component on TypeScript 7. For `tw(Card, base, { variants })`, `VariantOf` and `VariantsOf` gave `never`, and so did the props of a component that wraps the result again.
