import { defineConfig } from "tsup";

import { baseTsupOptions } from "../../tsup.base";

export default defineConfig((options) => ({
  ...baseTsupOptions,
  entry: ["src/index.ts", "src/native.ts"],
  format: ["cjs", "esm"],
  splitting: false,
  treeshake: true,
  minify: !options.watch,
  external: ["react", "react-native"],
}));
