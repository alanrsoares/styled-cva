<p align="center">
  <img src="https://raw.githubusercontent.com/alanrsoares/styled-cva/refs/heads/main/assets/styled-cva.svg" alt="styled-cva logo" width="128" height="128" />
</p>

<h1 align="center">styled-cva</h1>

<p align="center">
  <strong>A typesafe, <a href="https://github.com/joe-bell/cva">class-variance-authority-based</a>, styled-components-like library for authoring Vue 3 components with Tailwind CSS.</strong>
</p>

<p align="center">
  <a href="https://github.com/prettier/prettier"><img alt="code style: prettier" src="https://img.shields.io/badge/code_style-prettier-ff69b4.svg" /></a>
  <a href="https://github.com/alanrsoares/styled-cva"><img alt="License" src="https://img.shields.io/github/license/alanrsoares/styled-cva" /></a>
  <a href="https://www.npmjs.com/package/@styled-cva/vue"><img alt="Types" src="https://img.shields.io/npm/types/@styled-cva/vue" /></a>
  <a href="https://www.npmjs.com/package/@styled-cva/vue" rel="nofollow"><img src="https://img.shields.io/npm/v/@styled-cva/vue.svg?sanitize=true"></a>
</p>

## Why styled-cva?

`styled-cva` offers the best of both worlds: the expressiveness of `styled-components` and the power of `class-variance-authority`, all while being fully typesafe and optimized for Tailwind CSS.

- **Familiar `styled-components` API:** If you love the `tw.button`...` syntax, you'll feel right at home.
- **Powered by CVA:** Easily create components with complex variants.
- **Fully Typesafe:** Enjoy autocompletion and type-checking for all your component's variants.
- **Seamless Tailwind CSS Integration:** `styled-cva` is designed to work perfectly with Tailwind CSS and the official Tailwind CSS VSCode extension.
- **Lightweight and Performant:** No unnecessary abstractions, just the essentials to build beautiful and consistent UIs.

## Features

- ✅ Supports all HTML elements.
- ✅ Full TypeScript support, including prop and variant inference.
- ✅ Re-exports `@styled-cva/core` utilities (`cn`, `cva`, `isTaggedTemplateArg`, …) from the package entry.
- ✅ `cva` and `withProps` for powerful component customization.
- ✅ Polymorphic `$as` prop to change the rendered element.
- ✅ Smart prop filtering to avoid extraneous props on the DOM.
- ✅ Works with custom Vue components.
- ✅ Extend CVA components with `tw(Button)\`extra-classes\`` — variant props (`$variant`, `$size`) are preserved.

## Installation

npm

```bash
npm i --save @styled-cva/vue
```

pnpm

```bash
pnpm add @styled-cva/vue
```

bun

```bash
bun add @styled-cva/vue
```

## Usage

Define `tw` components in a `.ts` file and import them. Vue runs `<script setup>` one time for each instance, so a `tw` call there makes a new component each time.

To keep them in the same file, put them in a second, plain `<script lang="ts">` block. Vue runs that block one time, and the template can use its constants.

### Basic Example

Create a simple, styled button.

```ts
// button.ts
import tw from "@styled-cva/vue";

export const Button = tw.button`
  bg-blue-500 text-white font-bold py-2 px-4 rounded
`;
```

```vue
<script setup lang="ts">
import { Button } from "./button";
</script>

<template>
  <Button>Click Me</Button>
</template>
```

### Variants with `cva`

Create a button with different variants.

```ts
// button.ts
import tw from "@styled-cva/vue";

export const Button = tw.button.cva(
  "font-bold py-2 px-4 rounded", // base class
  {
    variants: {
      // Use '$' to prevent the prop from being passed to the DOM
      $variant: {
        primary: "bg-blue-500 text-white",
        secondary: "bg-gray-500 text-white",
      },
      $size: {
        small: "text-sm",
        large: "text-lg",
      },
    },
    defaultVariants: {
      $variant: "primary",
    },
  },
);
```

```vue
<script setup lang="ts">
import { Button } from "./button";
</script>

<template>
  <Button :$variant="'secondary'" :$size="'large'"> Click Me </Button>
</template>
```

### `withProps` for Default Props

Apply default props to your component.

```ts
// button.ts
import tw from "@styled-cva/vue";

export const PrimaryButton = tw.button
  .cva("font-bold py-2 px-4 rounded", {
    variants: {
      $variant: {
        primary: "bg-blue-500 text-white",
        secondary: "bg-gray-500 text-white",
      },
    },
  })
  .withProps({
    "data-testid": "my-button",
    type: "button",
    $variant: "primary", // Default variant
  });
```

```vue
<script setup lang="ts">
import { PrimaryButton } from "./button";
</script>

<template>
  <PrimaryButton>Click Me</PrimaryButton>
</template>
```

### Polymorphic `$as` Prop

Render a different element or component.

```ts
// button.ts
import tw from "@styled-cva/vue";

export const Button = tw.button.cva("font-bold py-2 px-4 rounded", {
  variants: {
    $variant: {
      primary: "bg-blue-500 text-white",
      secondary: "bg-gray-500 text-white",
    },
  },
});
```

```vue
<script setup lang="ts">
import { Button } from "./button";
</script>

<template>
  <!-- Renders as an anchor tag -->
  <Button $as="a" href="/some/url" :$variant="'primary'"> I'm a link! </Button>
</template>
```

### Styling Custom Components

Create a styled component from a custom component that accepts a `class` prop. You can use template literals or declare CVA variants directly:

```ts
// button.ts
import tw from "@styled-cva/vue";
import { defineComponent, h } from "vue";

const MyButton = defineComponent({
  props: { class: { type: String, default: "" } },
  setup(props, { slots }) {
    return () => h("button", { class: props.class }, slots.default?.());
  },
});

// Tagged template syntax
export const StyledButton = tw(MyButton)`text-red-500`;

// Or with CVA variants (transient $-props are stripped before forwarding)
export const VariantButton = tw(MyButton, "px-4 py-2 rounded", {
  variants: {
    $variant: {
      primary: "bg-blue-500 text-white",
      secondary: "bg-gray-500 text-white",
    },
  },
  defaultVariants: {
    $variant: "primary",
  },
});
```

```vue
<script setup lang="ts">
import { VariantButton } from "./button";
</script>

<template>
  <VariantButton :$variant="'primary'">Click Me</VariantButton>
</template>
```

### Extending CVA Components

Add extra classes to a CVA component; variant props stay typed and available.

```ts
// button.ts
import tw from "@styled-cva/vue";

export const Button = tw.button.cva("font-bold py-2 px-4 rounded", {
  variants: {
    $variant: { primary: "bg-blue-500", secondary: "bg-gray-500" },
    $size: { small: "text-sm", large: "text-lg" },
  },
});

export const StyledButton = tw(Button)`text-red-500`;
```

```vue
<script setup lang="ts">
import { StyledButton } from "./button";
</script>

<template>
  <!-- $size and $variant are still available -->
  <StyledButton :$size="'large'" :$variant="'primary'"> foo </StyledButton>
</template>
```

## VSCode intellisense

For Tailwind CSS IntelliSense, add to `.vscode/settings.json`:

```json
{
  "tailwindCSS.emmetCompletions": true,
  "tailwindCSS.includeLanguages": {
    "typescript": "javascript",
    "vue": "html"
  },
  "tailwindCSS.experimental.classRegex": [
    "tw`([^`]*)",
    "tw\\.\\w+`([^`]*)`",
    "tw\\([^)]*\\)`([^`]*)`",
    ["tw\\.\\w+\\s*\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["tw\\.\\w+\\.cva\\s*\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["tw\\([^)]+\\)\\s*\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["cva\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["cn\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"]
  ],
  "editor.quickSuggestions": {
    "strings": true
  }
}
```

Use capturing group `([^;]*)` on tuple patterns so `tw.span("base", { variants })` variant strings are included.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

This project is dedicated to the public domain under [The Unlicense](https://unlicense.org/). See [`LICENSE`](LICENSE) in this package.

### Acknowledgements

- [Tailwind-Styled-Components](https://github.com/MathiasGilson/Tailwind-Styled-Component)

- [CVA](https://github.com/joe-bell/cva)

- [cn](https://github.com/shadcn-ui/cn)

- [CLSX](https://github.com/lukeed/clsx)

- [tailwind-merge](https://github.com/dcastil/tailwind-merge)
