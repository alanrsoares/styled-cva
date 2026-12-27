---
name: styled-cva
description: Type-safe styled components with CVA variants for React, Solid, Vue, and ReScript. Use when authoring components with Tailwind CSS, implementing variant-based styling, using `tw` template literals or the intrinsic CVA shorthand (`tw.tag(base, config)`), refactoring `className`/`cn()` logic into named components, or configuring the companion lint/format tooling. Triggers on `@styled-cva/react`, `@styled-cva/solid`, `@styled-cva/vue`, `@styled-cva/rescript`, `@styled-cva/eslint-plugin`, `@styled-cva/prettier-plugin`, `@styled-cva/biome-plugin`, `tw.div`, `tw.button`, `tw(Component)`, `.cva(`, `.withProps(`, `$variant`, `$size`, `$as` props, `root: true` (multi-part components, slots), `PolymorphicComponentProps`, `VariantProps`, `VariantOf`, and `VariantsOf`. Also applies to React Native and Expo (`@styled-cva/react/native`, `tw.View`, `tw.Text`, `tw.Pressable`), and under Preact via the `preact/compat` alias.
---

# styled-cva

A TypeScript-first library combining class-variance-authority (CVA) with a styled-components-like API. Same surface across React, Solid, Vue, and ReScript.

Adapters and current major:
- **React** — `@styled-cva/react` (React 19+; for React 18 use 0.3.x)
- **Solid** — `@styled-cva/solid`
- **Vue** — `@styled-cva/vue`
- **ReScript** — `@styled-cva/rescript` (ReScript v12+)
- **React Native** — `@styled-cva/react/native`, with Uniwind. See [references/react-native.md](references/react-native.md).
- **Preact** — use `@styled-cva/react` with the `preact/compat` bundler alias. See [references/preact.md](references/preact.md).

Everything below uses the React import path; the API and triggers are identical across all adapters unless called out.

## Two ways to declare variants

**Preferred — intrinsic shorthand:** `tw.tag(baseClasses, config)`. The factory is called directly. This is the canonical form going forward.

**Deprecated — `.cva()` form:** `tw.tag.cva(baseClasses, config)` — still works, behaves identically, kept for backwards compatibility. Migrate to the shorthand for new code.

```tsx
import tw from "@styled-cva/react";

// PREFERRED
const Button = tw.button("px-4 py-2 rounded", {
  variants: {
    $variant: {
      primary: "bg-blue-500 text-white",
      secondary: "bg-gray-200 text-gray-900",
    },
    $size: { sm: "text-sm h-8", md: "text-base h-10", lg: "text-lg h-12" },
  },
  defaultVariants: { $variant: "primary", $size: "md" },
});

<Button $variant="primary" $size="lg">Click me</Button>

// DEPRECATED (equivalent)
const Old = tw.button.cva("px-4 py-2 rounded", { variants: { … } });
```

Custom components (anything that accepts `className`) use the tagged-template form `` tw(Component)`…` `` or the CVA form `tw(Component)(base, config)`, which is the same as `tw(Component, base, config)`.

In React, a component whose `className` can be a function (Base UI: `(state) => string | undefined`) keeps that type when styled. The styled component passes a function on, and that function adds the styled classes to the result for each state.

### Transient props rule

**Variant prop names start with `$`** (e.g. `$variant`, `$size`, `$tone`). The `$` prefix marks them as transient: they drive variant resolution but are stripped before the underlying DOM element receives props, preventing the "unknown prop" warning. This is a hard convention — variants without `$` will leak to the DOM.

## Core API

### Basic styled components

```tsx
const Card = tw.div`p-4 rounded-lg shadow-md`;
const Input = tw.input`border px-3 py-2 rounded`;

// Custom component (must accept className)
const StyledLink = tw(NextLink)`text-blue-500 hover:underline`;

// Extending another styled component
const BaseButton = tw.button`px-4 py-2`;
const PrimaryButton = tw(BaseButton)`bg-blue-500 text-white`;
```

### `.withProps()` — default props

Sets defaults that the consumer can override. Chains after the variant factory.

```tsx
const SubmitButton = tw
  .button("px-4 py-2 rounded", {
    variants: {
      $variant: {
        primary: "bg-blue-500 text-white",
        secondary: "bg-gray-200 text-gray-900",
      },
    },
  })
  .withProps({
    type: "submit",
    "data-testid": "submit-button",
    $variant: "primary",
  });
```

Template components have `.withProps()` too. Use it to pin a wrapped component's own props:

```tsx
const BannerLink = tw(Button)`h-auto p-0 underline`.withProps({
  variant: "link",
});
```

On a template component, the result keeps `.withStyle()` and `.withProps()`, so you can chain them.
A CVA component's `.withProps()` result has no `.withProps()`.

### `root` — variants for several elements

When one variant must style several elements, set it once on a root. Do not repeat the prop on each part, write a context by hand, or pass classes down. Needs `@styled-cva/react` 0.10+, or `@styled-cva/solid` / `@styled-cva/vue` 0.9+.

```tsx
"use client"; // Next.js: `root` uses React context

const Panel = tw.section("flex flex-col p-10", {
  root: true, // gives its variants to its parts
  variants: { $centered: "items-center", $size: { sm: "p-4", lg: "p-10" } },
  defaultVariants: { $size: "lg" },
});

const PanelHeading = tw.div("flex flex-col gap-2", {
  root: Panel, // a part of Panel
  variants: { $centered: "items-center text-center", $size: { lg: "gap-4" } },
});

<Panel $centered>
  <PanelHeading>…</PanelHeading> {/* centered too */}
</Panel>;
```

- A variant on a part resolves in this order: the prop on the part, the nearest root, the root's `defaultVariants`, the part's `defaultVariants`. `undefined` inherits; `null` means no classes.
- A part accepts each variant and value of its root. It declares only the ones that change its classes.
- Declare a variant that only the parts use on the root too: `$dense: { true: "", false: "" }`.
- A part can wrap a component that already has the variants: `tw(Toggle, "shrink-0", { root: ToggleGroup })`.
- A part can be the root of its own parts (`Table` > `Row` > `Cell`).
- If a variant changes only one value (a gap, a padding), set a CSS variable on the root and read it in the part. That needs no `root` and works in server components.

### `$as` — polymorphic rendering

Render as a different element or component:

```tsx
const Button = tw.button("btn", { variants: { $variant: { primary: "btn-primary" } } });

<Button $as="a" href="/link">Link Button</Button>
<Button $as={Link} href="/page">Nav Link</Button>
```

For typed wrappers around router `Link` components (TanStack / Next / Remix), use `PolymorphicComponentProps<Component, $As>`:

```tsx
import type { PolymorphicComponentProps } from "@styled-cva/react";
import { Link } from "@tanstack/react-router";

const StyledLink = tw(Link, "text-blue-500 hover:underline", {
  variants: {
    $tone: {
      brand: "text-brand-600",
      muted: "text-muted",
    },
  },
});

type StyledLinkProps = PolymorphicComponentProps<typeof StyledLink, typeof Link>;
// Picks up router Link props AND every $-prefixed variant.
```

### Variant patterns

```tsx
// Boolean variants — use "true" / "false" string keys
const Wrapper = tw.div("border rounded", {
  variants: {
    $active: { true: "border-blue-500 bg-blue-50", false: "border-gray-200" },
  },
  defaultVariants: { $active: false },
});
<Wrapper $active={isActive}>…</Wrapper>

// Boolean shorthand — a string or array adds classes only when the prop is true
const Row = tw.li("p-2", {
  variants: {
    $selected: "bg-blue-50 font-medium", // = { true: "…", false: "" }
    $pinned: ["sticky top-0", shadowClass], // arrays compose shared fragments
  },
});
<Row $selected={isSelected}>…</Row>

// Compound variants — apply when multiple variants match
const Btn = tw.button("px-4 py-2", {
  variants: {
    $variant: { primary: "bg-blue-500", outline: "border border-blue-500" },
    $size: { sm: "text-sm", lg: "text-lg" },
  },
  compoundVariants: [
    { $variant: "outline", $size: "lg", class: "border-2" },
  ],
});
```

## Utilities

```tsx
import { cn, cva, type VariantProps } from "@styled-cva/react";

// cn — Tailwind class merging + conflict resolution
cn("text-red-500", condition && "bg-blue-500", "text-blue-500"); // last text-* wins

// cva — raw class-variance-authority, no $ prefix needed
const buttonVariants = cva("btn-base", {
  variants: { variant: { primary: "btn-primary" } },
});
<button className={buttonVariants({ variant: "primary" })}>Click</button>

// VariantProps — the variant props of a standalone `cva` function
type ButtonVariantProps = VariantProps<typeof buttonVariants>;
// { variant?: "primary" | null }

// VariantsOf / VariantOf — the variant types of a styled component
// (VariantProps does not work on a styled component: it gives `any`)
import { type VariantOf, type VariantsOf } from "@styled-cva/react";
const Button = tw.button("…", {
  variants: { $variant: { primary: "…" }, $size: { sm: "…", lg: "…" } },
});
type ButtonVariants = VariantsOf<typeof Button>;
// { $variant?: "primary" | null; $size?: "sm" | "lg" | null }
type Size = VariantOf<typeof Button, "$size">; // "sm" | "lg"
```

`VariantOf` removes `null` and `undefined`, and a boolean variant (`{ true, false }` or a string) gives `boolean`. Both helpers work on `tw.tag(base, config)`, `tw(Component, base, config)`, `.withProps()` results and template components. They leave out `$as`. Use them to type a `Record<Size, …>` or a prop of a parent component without a second `cva` only for the types.

## When to reach for styled-cva

Good candidates:
- JSX cluttered with long inline Tailwind class strings
- `cn()` chains that branch on multiple props
- Buttons / badges / inputs / cards with size / tone / state variants
- Polymorphic wrappers (router `Link`, primitives with `$as`)

```tsx
// Before — branching cn at the call site
<button
  className={cn(
    "flex items-center gap-2 rounded-full border px-3 py-2",
    !isConnected && "opacity-50 cursor-not-allowed",
    canInteract && "cursor-pointer hover:border-white/30",
  )}
>

// After — variant on a named component
const PillButton = tw.button("flex items-center gap-2 rounded-full border px-3 py-2", {
  variants: {
    $state: {
      disconnected: "opacity-50 cursor-not-allowed",
      interactive: "cursor-pointer hover:border-white/30",
    },
  },
});
<PillButton $state={isConnected ? "interactive" : "disconnected"} />
```

## Companion lint and format tooling

Three first-party plugins ship in the same monorepo. They are independent — install only what your toolchain uses. Full configuration recipes in [references/tooling.md](references/tooling.md).

- **`@styled-cva/eslint-plugin`** — rule `prefer-styled-cva` (fixable) flags JSX elements whose `className` has more than `threshold` classes and offers to extract them into a styled component.
- **`@styled-cva/prettier-plugin`** — Prettier preprocess that normalizes whitespace inside `tw.tag\`…\``, `tw(Component)\`…\``, and `tw.tag.cva({ base, variants })` constructs, and rewrites overflowing inline templates into multi-line form. Load **before** `prettier-plugin-tailwindcss` if both are present.
- **`@styled-cva/biome-plugin`** — Biome 2.x GritQL rules (`normalize-tw-classes`, `normalize-cva-classes`, `multiline-long-tw`, `multiline-long-variant`, `prefer-size-class`, `prefer-boolean-shorthand`) that flag and safe-fix class strings in templates and in `cva(base, config)` calls, including `tw.tag(base, config)` and `tw(Component, base, config)`; plus two report-only rules: `prefer-cva-variants` (a JSX `className` that picks classes by state → a `$` variant) and `no-class-interpolation` (a class string built by `${…}` or `+` → a `tw` component or a cva class array).

## VSCode Tailwind IntelliSense

Add to `.vscode/settings.json` for autocomplete inside tagged templates, `tw.tag(base, { variants })`, standalone `cva()`, and `cn()`. Full patterns and caveats: [references/vscode-tailwind-intellisense.md](references/vscode-tailwind-intellisense.md).

```json
{
  "tailwindCSS.experimental.classRegex": [
    "tw`([^`]*)",
    "tw\\.\\w+`([^`]*)`",
    "tw\\([^)]*\\)`([^`]*)`",
    ["tw\\.\\w+\\s*\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["tw\\.\\w+\\.cva\\s*\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["tw\\(\\s*[^,()]+\\s*,([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["cva\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"],
    ["cn\\(([^;]*)\\)", "[\"'`]([^\"'`]*)[\"'`]"]
  ],
  "editor.quickSuggestions": { "strings": true }
}
```

## Testing

```tsx
import { render, screen } from "@testing-library/react";

const Button = tw.button("btn", { variants: { $variant: { primary: "btn-primary" } } });

test("applies variant classes", () => {
  render(<Button $variant="primary">Click</Button>);
  expect(screen.getByRole("button")).toHaveClass("btn", "btn-primary");
});

test("polymorphic rendering", () => {
  render(<Button $as="a" href="/test">Link</Button>);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/test");
});
```

Solid uses `@solidjs/testing-library`; Vue uses `@vue/test-utils`. Variant assertions are identical.

## Cross-framework gotchas

- **Solid / Vue / ReScript** — same `tw` API surface; the `$as` prop and `.withProps()` chaining behave identically. Vue templates use `:class` rather than `className` inside SFCs, but `tw.div(…)` calls are the same.
- **Vue: define `tw` components outside `<script setup>`** — in a `.ts` file, or in a second plain `<script lang="ts">` block. `<script setup>` runs for each instance, so a `tw` call there makes a new component each time.
- **Vite 8: unused `tw` components stay in the bundle** unless you set `build.rolldownOptions.treeshake.manualPureFunctions: ["tw"]`.
- **Don't replace `{}` with `Record<string, …>` in this codebase's types** — it widens variant unions to `string`. If you contribute to the styled-cva monorepo, read `AGENTS.md` first.

## Resources

- Docs: <https://styled-cva.vercel.app>
- MCP docs server: <https://styled-cva.vercel.app/api/mcp>
- GitHub: <https://github.com/alanrsoares/styled-cva>
