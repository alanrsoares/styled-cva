# styled-cva with React and Vite

A private example. The `check` gate builds it against `@styled-cva/react`, as a consumer does.

`eslint.config.js` runs [`@styled-cva/eslint-plugin`](../../packages/eslint-plugin) on the source. Biome lints the rest, from the repo root.

```bash
bun run build  # at the repo root, first
bun run dev    # in this directory
```
