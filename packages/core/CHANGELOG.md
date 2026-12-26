# @styled-cva/core

## 0.10.1

### Patch Changes

- a4c48a4: Give `import` and `require` their own type declarations. TypeScript read the CommonJS types for an ES module import of core, and the ES module types for a `require` of the two plugins, so `node16` and `nodenext` projects saw the wrong module format.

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

## 0.9.0

### Minor Changes

- 17139f8: A variant can be an array of class values as a boolean shorthand: `$stuck: ["sticky top-0", shared]` is `{ true: [...], false: "" }`, and the prop types as `boolean`. `prefer-boolean-shorthand` also rewrites a true-only array arm.

## 0.8.1

### Patch Changes

- 473437e: Bump the `cn` runtime dependency from `^0.2.5` to `^0.5.2`. Class merging output is unchanged. `cn` 0.5 declares `engines.node >=22`, so installs with `engine-strict` now need Node 22 or later (Node 20 reached end of life in April 2026).

## 0.8.0

### Minor Changes

- 02453bb: Accept a string as a boolean variant: `$active: "ring-2"` is the same as `{ true: "ring-2", false: "" }`. The prop type is `boolean`, and `VariantOf` gives `boolean`.

## 0.7.1

### Patch Changes

- 985707b: Clean the class string of a template with no interpolations once, not on each render. Add `createTemplateClassResolver` to `@styled-cva/core`.

## 0.7.0

### Minor Changes

- 871a5c8: Replace `clsx` and `tailwind-merge` with `cn` to target Tailwind CSS v4 class merging and conflict resolution with argument-identity caching.

## 0.6.1

### Patch Changes

- Publish under **The Unlicense**. Deprecate intrinsic `tw.*.cva(...)` in favor of `tw.*(...)` on React, Solid, and Vue. Narrow Vue `ElementKey` / intrinsic typing; refresh docs and examples.

## 0.6.0

### Minor Changes

- 9f94b3c: Add `isTaggedTemplateArg` in core. Intrinsic elements accept `tw.*(base, cvaConfig)` as shorthand for `tw.*.cva(...)`. Re-export `isTaggedTemplateArg` from framework package entries.
