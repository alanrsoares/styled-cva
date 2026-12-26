# @styled-cva/prettier-plugin

## 0.2.4

### Patch Changes

- a4c48a4: Give `import` and `require` their own type declarations. TypeScript read the CommonJS types for an ES module import of core, and the ES module types for a `require` of the two plugins, so `node16` and `nodenext` projects saw the wrong module format.
- Updated dependencies [a4c48a4]
  - @styled-cva/core@0.10.1

## 0.2.3

### Patch Changes

- Updated dependencies [b963486]
- Updated dependencies [5a57f35]
  - @styled-cva/core@0.10.0

## 0.2.2

### Patch Changes

- Updated dependencies [17139f8]
  - @styled-cva/core@0.9.0

## 0.2.1

### Patch Changes

- Updated dependencies [02453bb]
  - @styled-cva/core@0.8.0

## 0.2.0

### Minor Changes

- 5037825: Normalize class strings in every `cva(base, config)` call shape — `tw.tag(base, config)`, `tw(Component, base, config)`, `tw.tag.cva(…)` and `tw(Component).cva(…)` — and in `compoundVariants` entries. The positional `base` is now visited; the plugin used to look for a `base` key that the config does not have.

### Patch Changes

- 13bc0ae: Replace `workspace:*` internal dependency specifiers with concrete semver ranges to avoid unresolved workspace references on npm publish, fix double-caret typos in peerDependencies, and widen `@rescript/react` peer dependency to include `^0.14.0`.
- Updated dependencies [985707b]
  - @styled-cva/core@0.7.1

## 0.1.1

### Patch Changes

- Updated dependencies [871a5c8]
  - @styled-cva/core@0.7.0
