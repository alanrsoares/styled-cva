---
"@styled-cva/react": patch
---

`tw(Component)(base, config)` and `tw(Component).cva(base, config)` accept each prop when the props of `Component` have an index signature, for example `Record<string, any>`. The JSX call and `.withProps()` rejected these props. `tw(Component, base, config)` did not have this problem.
