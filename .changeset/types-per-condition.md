---
"@styled-cva/core": patch
"@styled-cva/eslint-plugin": patch
"@styled-cva/prettier-plugin": patch
---

Give `import` and `require` their own type declarations. TypeScript read the CommonJS types for an ES module import of core, and the ES module types for a `require` of the two plugins, so `node16` and `nodenext` projects saw the wrong module format.
