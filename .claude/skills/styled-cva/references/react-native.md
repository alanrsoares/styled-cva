# React Native and Expo

`@styled-cva/react/native` is the web's `tw` on React Native's components. Uniwind must be set up first: it gives `className` to those components. NativeWind is not tested. iOS and Android only.

```tsx
import tw from "@styled-cva/react/native";

const Card = tw.View`rounded-xl bg-card p-4`;
const Button = tw
  .Pressable("min-h-12 rounded-lg px-4", {
    variants: { $variant: { primary: "bg-primary", outline: "border border-input" } },
    defaultVariants: { $variant: "primary" },
  })
  .withProps({ accessibilityRole: "button" });
```

- Elements: `Image`, `KeyboardAvoidingView`, `Pressable`, `ScrollView`, `Text`, `TextInput`, `View`. No HTML tags.
- Other components: `` tw(Component)`…` `` or `tw(Component)(base, config)`. The component must read `className`: wrap a third-party one with `withUniwind` first.
- `style` is handed on as it is: object, array, animated style, or a `Pressable`'s function.
- Variants, `defaultVariants`, `compoundVariants`, `root`, `withProps` and `$as` work as on the web. `.cva()` and `.withStyle()` are not in the types.
- Text does not inherit color or size from a `View`: use `root` to share a variant.
