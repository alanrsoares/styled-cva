---
"@styled-cva/react": patch
---

Accept the variants of the wrapped component in `.withProps()`. For `tw(Button, base, config)`, `.withProps({ $size: "sm" })` gave a type error when `$size` is a variant of `Button`.
