---
"@styled-cva/react": patch
---

Declare `react` as a peer dependency, `>=19.0.0`. The package imports it, but the manifest did not say so: a project without React got an error at the first import, and a project with React 18 got no warning.
