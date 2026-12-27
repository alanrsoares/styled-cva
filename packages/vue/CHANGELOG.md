# @styled-cva/vue

## 0.9.2

### Patch Changes

- 4a2ad85: Keep a `style` that is a string. Before, a styled component dropped it.

## 0.9.1

### Patch Changes

- 2290155: `.withProps()` of `tw(Component)(base, config)` and `tw(Component).cva(base, config)` accepts the props of `Component`. It accepted only the variants and `data-*` when the props of `Component` have an index signature, as those of `defineComponent` do.

## 0.9.0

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

- f272efe: Write the `class` prop once on a component with variants. A class that Tailwind does not know was in the DOM two times, for example `custom custom px-4`.
- b963486: Make rendering faster. `cva` prepares compound variants once and reads only the props that the config names. A React component with variants renders its element directly, with one component less in the tree. Vue components compute their attributes in the render function instead of in one computed per value.
- ec85384: Keep the prop types of a wrapped component. `tw(Button)` and `tw(Button, base, config)` lost the types of `Button` when it had variants, so a wrong value such as `$size: "xl"` gave no error, and `VariantsOf` did not have the variants of `Button`. TypeScript now reports wrong props that it did not report before.
- Updated dependencies [b963486]
- Updated dependencies [5a57f35]
  - @styled-cva/core@0.10.0

## 0.8.0

### Minor Changes

- 17139f8: A variant can be an array of class values as a boolean shorthand: `$stuck: ["sticky top-0", shared]` is `{ true: [...], false: "" }`, and the prop types as `boolean`. `prefer-boolean-shorthand` also rewrites a true-only array arm.

### Patch Changes

- 6a1a58d: Fix `tw(Component).cva(base, config)` and `tw(Component)(base, config)` failing to typecheck (#27). In React, an inline event handler on a CVA component with children now gets its event type, also with `$as` (#29). `ComponentProps` of a CVA component now gives its variant props, not `any`.
- Updated dependencies [17139f8]
  - @styled-cva/core@0.9.0

## 0.7.0

### Minor Changes

- 02453bb: Accept a string as a boolean variant: `$active: "ring-2"` is the same as `{ true: "ring-2", false: "" }`. The prop type is `boolean`, and `VariantOf` gives `boolean`.
- e20bdac: Add the `VariantsOf<typeof C>` and `VariantOf<typeof C, "$key">` type helpers. They read the variant types from a styled component, so you do not need a separate `cva` only for the types. `VariantOf` removes `null` and `undefined`, and a boolean variant gives `boolean`.

### Patch Changes

- Updated dependencies [02453bb]
  - @styled-cva/core@0.8.0

## 0.6.4

### Patch Changes

- 1e6e76d: Pass `className` once in the React CVA path. Before, non-Tailwind classes from a wrapping CVA component were repeated in the output. Each adapter now builds the default `tw` once at import, not twice.
- 985707b: Clean the class string of a template with no interpolations once, not on each render. Add `createTemplateClassResolver` to `@styled-cva/core`.
- 17229b5: Add `.withProps()` to template-literal components (`tw.tag\`…\``and`tw(Component)\`…\``). Before, a call gave a type error and a runtime `TypeError: withProps is not a function`. Call-site props override the defaults, and the result keeps `.withStyle()`and`.withProps()` for chaining.
- Updated dependencies [985707b]
  - @styled-cva/core@0.7.1

## 0.6.3

### Patch Changes

- Updated dependencies [871a5c8]
  - @styled-cva/core@0.7.0

## 0.6.2

### Patch Changes

- a2537a1: Strip transient `$`-prefixed props when wrapping custom components with `tw(Component)` and enable variant declaration via the `(base, config)` shorthand and `.cva()` method.

## 0.6.1

### Patch Changes

- Publish under **The Unlicense**. Deprecate intrinsic `tw.*.cva(...)` in favor of `tw.*(...)` on React, Solid, and Vue. Narrow Vue `ElementKey` / intrinsic typing; refresh docs and examples.
- Updated dependencies
  - @styled-cva/core@0.6.1

## 0.6.0

### Minor Changes

- 9f94b3c: Add `isTaggedTemplateArg` in core. Intrinsic elements accept `tw.*(base, cvaConfig)` as shorthand for `tw.*.cva(...)`. Re-export `isTaggedTemplateArg` from framework package entries.

### Patch Changes

- Updated dependencies [9f94b3c]
  - @styled-cva/core@0.6.0

## 0.5.3

### Patch Changes

- Cache `MergeProps<O, P>` and add `in out` variance markers on `TailwindComponentBase`, `WithStyle`, and `TemplateFunction` to skip TS's unreliable variance probe. No public API change. Vue typecheck: ~297k → ~154k instantiations (−48%).
