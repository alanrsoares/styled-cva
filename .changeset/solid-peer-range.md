---
"@styled-cva/solid": patch
---

Accept `solid-js` 1 only: the peer range is now `^1.8.0`, not `>=1.8.0`. This package imports `solid-js/web`, which Solid 2 does not have, so an install with Solid 2 gave an error at the first import.
