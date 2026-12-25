---
"@styled-cva/vue": patch
---

Keep the prop types of a wrapped component. `tw(Button)` and `tw(Button, base, config)` lost the types of `Button` when it had variants, so a wrong value such as `$size: "xl"` gave no error, and `VariantsOf` did not have the variants of `Button`. TypeScript now reports wrong props that it did not report before.
