import solid from "eslint-plugin-solid";
import tseslint from "typescript-eslint";

// Biome lints this package too. ESLint stays for `solid/reactivity` only: it finds a
// prop that is read outside a tracked scope, and Biome has no such rule.
export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    linterOptions: { reportUnusedDisableDirectives: "error" },
    languageOptions: { parser: tseslint.parser },
    plugins: { solid },
    rules: { "solid/reactivity": "error", "solid/components-return-once": "error" },
  },
];
