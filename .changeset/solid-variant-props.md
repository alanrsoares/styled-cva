---
"@styled-cva/solid": minor
---

Check the props of a component with variants. Its props were `any`, so TypeScript accepted each value and each prop.

**Code with a mistake in these props stops compiling.** The JavaScript does not change. These now give an error:

- a wrong variant value: `<Button $variant="nope" />`
- a prop that the element or the wrapped component does not have, or that has the wrong type
- a missing prop that the wrapped component or the `$as` component requires

`ComponentProps<typeof Button>` now gives the props, not `any`. Refs and event handlers have the types of the element, also with `$as`: the parameter of an inline handler was an implicit `any`. The type check of these components is also faster.

`TailwindComponent<any, any>` does not accept a component with variants that has required props. Use `AnyTailwindComponent` as the type of any styled component.
