# @styled-cva/react

## 0.11.0

### Minor Changes

- b701cdc: Add `@styled-cva/react/native`: `tw.View`, `tw.Text`, `tw.Pressable` and the other components of React Native, with the same variants as on the web. Uniwind turns the classes into styles.

### Patch Changes

- 0a15a51: Hand on a `style` that is a function (Base UI) or an array. Before, a styled component dropped the function and broke the array.

## 0.10.2

### Patch Changes

- 75dfa62: `tw(Component)(base, config)` and `tw(Component).cva(base, config)` accept each prop when the props of `Component` have an index signature, for example `Record<string, any>`. The JSX call and `.withProps()` rejected these props. `tw(Component, base, config)` did not have this problem.

## 0.10.1

### Patch Changes

- defb7df: Declare `react` as a peer dependency, `>=19.0.0`. The package imports it, but the manifest did not say so: a project without React got an error at the first import, and a project with React 18 got no warning.
- Updated dependencies [a4c48a4]
  - @styled-cva/core@0.10.1

## 0.10.0

### Minor Changes

- 5a57f35: Add the `root` option: set a variant once on a root element, and style several elements with it.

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

### Patch Changes

- b963486: Make rendering faster. `cva` prepares compound variants once and reads only the props that the config names. A React component with variants renders its element directly, with one component less in the tree. Vue components compute their attributes in the render function instead of in one computed per value.
- 7b8511b: Accept the variants of the wrapped component in `.withProps()`. For `tw(Button, base, config)`, `.withProps({ $size: "sm" })` gave a type error when `$size` is a variant of `Button`.
- a77a1ff: On TypeScript 7, report a wrong value in the config of `tw(Component, base, config)` at that value. The error was on `Component`, as "not assignable to `keyof IntrinsicElements`".
- Updated dependencies [b963486]
- Updated dependencies [5a57f35]
  - @styled-cva/core@0.10.0

## 0.9.1

### Patch Changes

- 4afdfb9: Fix type regressions from 0.9.0 in `tw(Component, base, config)` and `tw.tag(base, config)` (#33).

  - A union of CVA components (`const B = cond ? tw(A, base) : tw(C, base)`) is callable again. It takes the props of both members, not `children: never`. A CVA component now has one generic call signature in place of overloads, so TS can combine the members of a union.
  - A wrapped component that takes a function `className` (Base UI: `(state) => string | undefined`) keeps that type. The styled component also supports it at runtime: it passes a function on, and that function adds the styled classes for each state. Before, the function was dropped.
  - `style` is checked as strictly as on a plain element. 0.8.0 accepted a CSS custom property such as `{ "--rail-width": x }` only because a fallback signature typed every prop as `any`. That fallback is gone on purpose. Cast the object to `CSSProperties`, or augment `CSSProperties` in your app.

## 0.9.0

### Minor Changes

- 17139f8: A variant can be an array of class values as a boolean shorthand: `$stuck: ["sticky top-0", shared]` is `{ true: [...], false: "" }`, and the prop types as `boolean`. `prefer-boolean-shorthand` also rewrites a true-only array arm.

### Patch Changes

- 6a1a58d: Fix `tw(Component).cva(base, config)` and `tw(Component)(base, config)` failing to typecheck (#27). In React, an inline event handler on a CVA component with children now gets its event type, also with `$as` (#29). `ComponentProps` of a CVA component now gives its variant props, not `any`.
- Updated dependencies [17139f8]
  - @styled-cva/core@0.9.0

## 0.8.0

### Minor Changes

- 02453bb: Accept a string as a boolean variant: `$active: "ring-2"` is the same as `{ true: "ring-2", false: "" }`. The prop type is `boolean`, and `VariantOf` gives `boolean`.
- e20bdac: Add the `VariantsOf<typeof C>` and `VariantOf<typeof C, "$key">` type helpers. They read the variant types from a styled component, so you do not need a separate `cva` only for the types. `VariantOf` removes `null` and `undefined`, and a boolean variant gives `boolean`.

### Patch Changes

- Updated dependencies [02453bb]
  - @styled-cva/core@0.8.0

## 0.7.4

### Patch Changes

- 1e6e76d: Pass `className` once in the React CVA path. Before, non-Tailwind classes from a wrapping CVA component were repeated in the output. Each adapter now builds the default `tw` once at import, not twice.
- 985707b: Clean the class string of a template with no interpolations once, not on each render. Add `createTemplateClassResolver` to `@styled-cva/core`.
- 17229b5: Add `.withProps()` to template-literal components (`tw.tag\`…\``and`tw(Component)\`…\``). Before, a call gave a type error and a runtime `TypeError: withProps is not a function`. Call-site props override the defaults, and the result keeps `.withStyle()`and`.withProps()` for chaining.
- Updated dependencies [985707b]
  - @styled-cva/core@0.7.1

## 0.7.3

### Patch Changes

- Updated dependencies [871a5c8]
  - @styled-cva/core@0.7.0

## 0.7.2

### Patch Changes

- a2537a1: Strip transient `$`-prefixed props when wrapping custom components with `tw(Component)` and enable variant declaration via the `(base, config)` shorthand and `.cva()` method.

## 0.7.1

### Patch Changes

- Publish under **The Unlicense**. Deprecate intrinsic `tw.*.cva(...)` in favor of `tw.*(...)` on React, Solid, and Vue. Narrow Vue `ElementKey` / intrinsic typing; refresh docs and examples.
- Updated dependencies
  - @styled-cva/core@0.6.1

## 0.7.0

### Minor Changes

- 9f94b3c: Add `isTaggedTemplateArg` in core. Intrinsic elements accept `tw.*(base, cvaConfig)` as shorthand for `tw.*.cva(...)`. Re-export `isTaggedTemplateArg` from framework package entries.

### Patch Changes

- Updated dependencies [9f94b3c]
  - @styled-cva/core@0.6.0

## 0.6.0

### Minor Changes

- Add `PolymorphicComponentProps<Component, $As>` utility type for rendering CVA components as custom React components (TanStack Router `Link`, Next.js `Link`, etc.) while preserving every `$`-prefixed variant prop (`$variant`, `$size`, `$tone`, …) from the source component.

  Internals: dedupe the forward-ref shape behind a shared `CVAComponent<K, T>` alias and split `tsconfig.build.json` so `bun run compile` skips spec files (~95% faster typecheck on that script).

### Patch Changes

- Cache `MergeProps<O, P>` and add `in out` variance markers on `TailwindComponentBase`, `WithStyle`, and `TemplateFunction` to skip TS's unreliable variance probe. No public API change. Vue typecheck: ~297k → ~154k instantiations (−48%).
