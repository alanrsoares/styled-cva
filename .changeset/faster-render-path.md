---
"@styled-cva/core": patch
"@styled-cva/react": patch
"@styled-cva/vue": patch
---

Make rendering faster. `cva` prepares compound variants once and reads only the props that the config names. A React component with variants renders its element directly, with one component less in the tree. Vue components compute their attributes in the render function instead of in one computed per value.
