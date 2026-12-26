---
"@styled-cva/vue": patch
---

`.withProps()` of `tw(Component)(base, config)` and `tw(Component).cva(base, config)` accepts the props of `Component`. It accepted only the variants and `data-*` when the props of `Component` have an index signature, as those of `defineComponent` do.
