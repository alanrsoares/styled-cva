import { defineConfig } from "tsup";

import { baseTsupOptions } from "../../tsup.base";

export default defineConfig({
  ...baseTsupOptions,
  entry: ["src/index.ts", "src/formatting/index.ts", "src/scope/index.ts"],
  format: ["cjs", "esm"],
  splitting: false,
  treeshake: true,
  minify: true,
});
