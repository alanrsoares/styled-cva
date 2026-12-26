import solid from "eslint-plugin-solid";
import tseslint from "typescript-eslint";

// Biome lints this package too. ESLint stays for the Solid rules: Biome has no
// `solid/reactivity`, and it turns its own Solid rules on only for a package named `solid`.
export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    linterOptions: { reportUnusedDisableDirectives: "error" },
    languageOptions: { parser: tseslint.parser },
    plugins: { solid },
    rules: solid.configs["flat/typescript"].rules,
  },
];
