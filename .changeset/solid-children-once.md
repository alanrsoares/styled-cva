---
"@styled-cva/solid": patch
---

Create children one time. A component with variants or an interpolated template read `children` twice, so nested components created their children 2^depth times. A change to any prop also created the children again and replaced their DOM nodes. Props are now forwarded as getters.

An interpolation function now receives all the component's props, including `class`, `style` and `ref`.
