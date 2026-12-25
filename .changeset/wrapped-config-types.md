---
"@styled-cva/react": patch
"@styled-cva/solid": patch
---

On TypeScript 7, report a wrong value in the config of `tw(Component, base, config)` at that value. The error was on `Component`, as "not assignable to `keyof IntrinsicElements`".
