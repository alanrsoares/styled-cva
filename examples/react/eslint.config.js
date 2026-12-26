import styledCvaPlugin from "@styled-cva/eslint-plugin";
import tseslint from "typescript-eslint";

// Biome lints this repo. ESLint runs here to use the published plugin as a consumer does.
export default [
  { ignores: ["dist"] },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@styled-cva": styledCvaPlugin },
    rules: { "@styled-cva/prefer-styled-cva": ["error", { threshold: 5 }] },
  },
];
