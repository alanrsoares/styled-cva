---
"@styled-cva/react": patch
---

Fix type regressions from 0.9.0 in `tw(Component, base, config)` and `tw.tag(base, config)` (#33).

- A union of CVA components (`const B = cond ? tw(A, base) : tw(C, base)`) is callable again. It takes the props of both members, not `children: never`. A CVA component now has one generic call signature in place of overloads, so TS can combine the members of a union.
- A wrapped component that takes a function `className` (Base UI: `(state) => string | undefined`) keeps that type. The styled component also supports it at runtime: it passes a function on, and that function adds the styled classes for each state. Before, the function was dropped.
- `style` is checked as strictly as on a plain element. 0.8.0 accepted a CSS custom property such as `{ "--rail-width": x }` only because a fallback signature typed every prop as `any`. That fallback is gone on purpose. Cast the object to `CSSProperties`, or augment `CSSProperties` in your app.
