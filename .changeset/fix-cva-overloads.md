---
"@styled-cva/react": patch
"@styled-cva/solid": patch
"@styled-cva/vue": patch
---

Fix `tw(Component).cva(base, config)` and `tw(Component)(base, config)` failing to typecheck (#27). In React, an inline event handler on a CVA component with children now gets its event type, also with `$as` (#29). `ComponentProps` of a CVA component now gives its variant props, not `any`.
