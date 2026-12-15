import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "bun:test";

const PKG_DIR = resolve(import.meta.dirname, "..");

const biome = (...args: string[]) =>
  spawnSync("bunx", ["@biomejs/biome", ...args], {
    cwd: PKG_DIR,
    encoding: "utf8",
  });

interface Diagnostic {
  message?: string;
  category?: string;
  severity?: string;
  location?: { path?: string };
}

interface Report {
  diagnostics?: Diagnostic[];
}

function diagnosticsFor(target: string): Diagnostic[] {
  const { stdout } = biome("lint", "--reporter=json", target);
  const jsonStart = (stdout ?? "").indexOf("{");
  if (jsonStart === -1) return [];
  const report = JSON.parse((stdout ?? "").slice(jsonStart)) as Report;
  return report.diagnostics ?? [];
}

const messageOf = (d: Diagnostic) => d.message ?? "";

const countMatching = (target: string, substring: string) =>
  diagnosticsFor(target).filter((d) => messageOf(d).includes(substring)).length;

/** Lint `source` as a throwaway fixture and return its diagnostic messages. */
function messagesFor(name: string, source: string): string[] {
  const relative = `fixtures/invalid/${name}`;
  const absolute = resolve(PKG_DIR, relative);
  try {
    writeFileSync(absolute, source);
    return diagnosticsFor(relative).map(messageOf);
  } finally {
    try {
      unlinkSync(absolute);
    } catch {}
  }
}

const countIn = (name: string, source: string, substring: string) =>
  messagesFor(name, source).filter((m) => m.includes(substring)).length;

/**
 * Write `source` to a throwaway fixture, run `biome lint --write` over it and
 * return the result. Fixes are re-applied by Biome until no rule rewrites, so
 * the returned text is the fixpoint, not the result of a single pass.
 */
function writeAndFix(name: string, source: string) {
  const relative = `fixtures/invalid/${name}`;
  const absolute = resolve(PKG_DIR, relative);
  try {
    writeFileSync(absolute, source);
    const { status } = biome("lint", "--write", relative);
    return { exitCode: status ?? -1, text: readFileSync(absolute, "utf8") };
  } finally {
    try {
      unlinkSync(absolute);
    } catch {}
  }
}

describe("normalize-tw-classes", () => {
  test("flags whitespace runs in tw.div template", () => {
    expect(
      countMatching(
        "fixtures/invalid/whitespace-run.ts",
        "irregular whitespace",
      ),
    ).toBeGreaterThan(0);
  });

  test("flags whitespace runs in tw(Component) wrapper", () => {
    expect(
      countMatching("fixtures/invalid/tw-wrapper.ts", "irregular whitespace"),
    ).toBeGreaterThan(0);
  });

  test("autofixes irregular whitespace with --write", () => {
    const { exitCode, text } = writeAndFix(
      "temp-autofix.ts",
      "const A = tw.div`  flex   items-center  gap-2  `;\nconst B = tw(Button)`   px-4 \t py-2   `;\n",
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      "const A = tw.div`flex items-center gap-2`;\nconst B = tw(Button)`px-4 py-2`;\n",
    );
  });

  test("converges on a whitespace run longer than any single arm", () => {
    const { text } = writeAndFix(
      "temp-long-run.ts",
      `const A = tw.div\`flex${" ".repeat(64)}gap-2\`;\n`,
    );
    expect(text).toBe("const A = tw.div`flex gap-2`;\n");
  });
});

describe("multiline-long-tw", () => {
  test("flags single-line tw.div template longer than 80 chars", () => {
    expect(
      countMatching("fixtures/invalid/long-inline.ts", "exceeds 80 chars"),
    ).toBeGreaterThan(0);
  });

  test("wraps a long class list to lines within the budget", () => {
    const { exitCode, text } = writeAndFix(
      "temp-wrap.ts",
      "const A = tw.div`-mx-4 flex flex-col gap-4 border-b border-border/90 px-4 pt-3 pb-7 sm:-mx-6 sm:flex-row sm:items-end sm:justify-between sm:px-6`;\n",
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      "const A = tw.div`\n" +
        "  -mx-4 flex flex-col gap-4 border-b border-border/90 px-4 pt-3 pb-7\n" +
        "  sm:-mx-6 sm:flex-row sm:items-end sm:justify-between sm:px-6\n" +
        "`;\n",
    );
  });

  test("leaves a template already inside the budget alone", () => {
    const source =
      "const A = tw.div`flex items-center justify-between gap-2 rounded-lg`;\n";
    expect(writeAndFix("temp-short.ts", source).text).toBe(source);
  });
});

describe("prefer-size-class", () => {
  test("flags identical w-n and h-n classes", () => {
    expect(
      countMatching("fixtures/invalid/size-class.ts", "Use size-n instead"),
    ).toBe(3);
  });

  test("autofixes w-n h-n classes into size-n with --write", () => {
    const { exitCode, text } = writeAndFix(
      "temp-size-autofix.ts",
      "const A = tw.div`flex w-4 h-4 text-red-500`;\nconst B = tw(Button)`h-8 w-8`;\nconst C = tw.div`md:w-12 md:h-12`;\n",
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      "const A = tw.div`flex size-4 text-red-500`;\nconst B = tw(Button)`size-8`;\nconst C = tw.div`md:size-12`;\n",
    );
  });

  test("collapses every pair in one --write, not just the first", () => {
    const { text } = writeAndFix(
      "temp-size-many.ts",
      "const A = tw.div`w-4 h-4 gap-2 w-8 h-8`;\n",
    );
    expect(text).toBe("const A = tw.div`size-4 gap-2 size-8`;\n");
  });

  test("collapses a pair inside a wrapped multi-line template", () => {
    const { text } = writeAndFix(
      "temp-size-multiline.ts",
      "const A = tw.div`\n  flex items-center\n  w-10 h-10 rounded-full\n`;\n",
    );
    expect(text).toBe(
      "const A = tw.div`\n  flex items-center\n  size-10 rounded-full\n`;\n",
    );
  });

  test("leaves mismatched sizes and mismatched modifiers alone", () => {
    const source =
      "const A = tw.div`w-4 h-6`;\nconst B = tw.div`md:w-4 lg:h-4`;\n";
    expect(writeAndFix("temp-size-mismatch.ts", source).text).toBe(source);
  });
});

describe("prefer-boolean-shorthand", () => {
  test("flags a variant with only a true arm", () => {
    expect(
      countMatching("fixtures/invalid/boolean-shorthand.ts", "only a true arm"),
    ).toBe(3);
  });

  test("rewrites a true-only arm to its value, in every cva call shape", () => {
    const { exitCode, text } = writeAndFix(
      "temp-bool.ts",
      [
        'const A = tw.span("x", { variants: { $a: { true: "ring-2" } } });',
        'const B = tw(Box, "x", { variants: { $b: { true: `p-${n}` } } });',
        'const C = tw.div.cva("x", { variants: { $c: { true: "c" } } });',
        'const D = tw(Box).cva("x", { variants: { $d: { true: "d" } } });',
        'const E = tw.div("x", { variants: { $e: { true: ["a", shared] } } });',
        "",
      ].join("\n"),
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      [
        'const A = tw.span("x", { variants: { $a: "ring-2" } });',
        'const B = tw(Box, "x", { variants: { $b: `p-${n}` } });',
        'const C = tw.div.cva("x", { variants: { $c: "c" } });',
        'const D = tw(Box).cva("x", { variants: { $d: "d" } });',
        'const E = tw.div("x", { variants: { $e: ["a", shared] } });',
        "",
      ].join("\n"),
    );
  });

  test("rewrites a multi-line arm", () => {
    const { text } = writeAndFix(
      "temp-bool-multiline.ts",
      'const A = tw.div("p-2", {\n  variants: {\n    $on: {\n      true: "bg-muted",\n    },\n  },\n});\n',
    );
    expect(text).toBe(
      'const A = tw.div("p-2", {\n  variants: {\n    $on: "bg-muted",\n  },\n});\n',
    );
  });

  test("leaves a false arm, other options, variables and non-cva objects alone", () => {
    const source = [
      'const A = tw.div("x", {',
      "  variants: {",
      '    $both: { true: "a", false: "b" },',
      '    $tone: { info: "i", tip: "t" },',
      "    $ref: { true: someVar },",
      "    $tag: { true: css`x` },",
      '    $short: "s",',
      "  },",
      "});",
      'const plain = { variants: { $on: { true: "keep" } } };',
      "",
    ].join("\n");
    expect(writeAndFix("temp-bool-keep.ts", source).text).toBe(source);
  });
});

describe("normalize-cva-classes", () => {
  test("normalizes a cva base when the config is omitted", () => {
    const { text } = writeAndFix(
      "temp-cva-no-config.ts",
      'import tw from "@styled-cva/react";\nconst A = tw.div("flex   gap-2");\n',
    );
    expect(text).toBe(
      'import tw from "@styled-cva/react";\nconst A = tw.div("flex gap-2");\n',
    );
  });

  test("flags class strings in a cva config", () => {
    expect(
      countMatching("fixtures/invalid/cva-classes.ts", "irregular whitespace"),
    ).toBeGreaterThan(0);
  });

  test("normalizes base, variants and compoundVariants, but not other values", () => {
    const { exitCode, text } = writeAndFix(
      "temp-cva.ts",
      [
        'const Btn = tw.button.cva("inline-flex   items-center ", {',
        "  variants: {",
        '    size: { sm: "h-8   px-3", "2xl": "  h-14  px-8" },',
        "  },",
        '  compoundVariants: [{ size: "sm", class: "gap-1   px-2" }],',
        '  defaultVariants: { size: "sm" },',
        "});",
        "",
      ].join("\n"),
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      [
        'const Btn = tw.button.cva("inline-flex items-center", {',
        "  variants: {",
        '    size: { sm: "h-8 px-3", "2xl": "h-14 px-8" },',
        "  },",
        '  compoundVariants: [{ size: "sm", class: "gap-1 px-2" }],',
        '  defaultVariants: { size: "sm" },',
        "});",
        "",
      ].join("\n"),
    );
  });

  test("flags every call shape, once per call", () => {
    expect(
      countMatching(
        "fixtures/invalid/cva-call-form.ts",
        "irregular whitespace",
      ),
    ).toBe(3);
  });

  test("normalizes tw.tag(base, config) and tw(Component, base, config)", () => {
    const { exitCode, text } = writeAndFix(
      "temp-cva-call.ts",
      [
        'const A = tw.div("flex   gap-2", {',
        '  variants: { size: { sm: "h-8   px-3" } },',
        "});",
        'const B = tw(Card, "rounded   border", {',
        '  variants: { size: { sm: "h-8   px-3" } },',
        "});",
        'const C = tw(Card).cva("rounded   border", {',
        '  variants: { size: { sm: "h-8   px-3" } },',
        "});",
        "",
      ].join("\n"),
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      [
        'const A = tw.div("flex gap-2", {',
        '  variants: { size: { sm: "h-8 px-3" } },',
        "});",
        'const B = tw(Card, "rounded border", {',
        '  variants: { size: { sm: "h-8 px-3" } },',
        "});",
        'const C = tw(Card).cva("rounded border", {',
        '  variants: { size: { sm: "h-8 px-3" } },',
        "});",
        "",
      ].join("\n"),
    );
  });

  test("normalizes the strings of an array base and an array option", () => {
    const { text } = writeAndFix(
      "temp-cva-array.ts",
      [
        'const A = tw.div(["flex   gap-2", "px-4"], {',
        '  variants: { size: { sm: ["h-8   px-3", "p-1"] } },',
        "});",
        "",
      ].join("\n"),
    );
    expect(text).toContain('"flex gap-2"');
    expect(text).toContain('"h-8 px-3"');
  });

  test("leaves a tw(Component) template call alone", () => {
    const source = 'const A = tw(Card)`flex gap-2`;\nconst B = tw("div");\n';
    expect(writeAndFix("temp-cva-none.ts", source).text).toBe(source);
  });
});

describe("multiline-long-variant", () => {
  const LONG =
    "w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4 [&_[data-slot=sidebar-group-label]]:delay-300 [&_[data-sidebar=menu-button]>span:last-child]:animate-in";

  test("flags a long variant option", () => {
    expect(
      countMatching("fixtures/invalid/long-variant.ts", "exceeds 80 chars"),
    ).toBeGreaterThan(0);
  });

  test("wraps a long variant option into an array, one chunk per line", () => {
    const { exitCode, text } = writeAndFix(
      "temp-long-variant.ts",
      [
        'const Rail = tw(Sidebar, "group absolute inset-y-0", {',
        "  variants: {",
        "    $expanded: {",
        `      true: "${LONG}",`,
        '      false: "w-(--sidebar-width-icon)",',
        "    },",
        "  },",
        "});",
        "",
      ].join("\n"),
    );
    expect(exitCode).toBe(0);
    expect(text).toBe(
      [
        'const Rail = tw(Sidebar, "group absolute inset-y-0", {',
        "  variants: {",
        "    $expanded: {",
        "      true: [",
        '        "w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4",',
        '        "[&_[data-slot=sidebar-group-label]]:delay-300",',
        '        "[&_[data-sidebar=menu-button]>span:last-child]:animate-in",',
        "      ],",
        '      false: "w-(--sidebar-width-icon)",',
        "    },",
        "  },",
        "});",
        "",
      ].join("\n"),
    );
  });

  test("wraps a long positional base", () => {
    const { text } = writeAndFix(
      "temp-long-base.ts",
      `const A = tw.div("${LONG}", { variants: { size: { sm: "h-8" } } });\n`,
    );
    expect(text).toBe(
      [
        "const A = tw.div([",
        '  "w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4",',
        '  "[&_[data-slot=sidebar-group-label]]:delay-300",',
        '  "[&_[data-sidebar=menu-button]>span:last-child]:animate-in",',
        '], { variants: { size: { sm: "h-8" } } });',
        "",
      ].join("\n"),
    );
  });

  test("splits a long element of an existing array", () => {
    const { text } = writeAndFix(
      "temp-long-array.ts",
      `const A = tw.div.cva("flex", { variants: { s: { a: ["x", "${LONG}"] } } });\n`,
    );
    expect(text).not.toContain(`"${LONG}"`);
    expect(text).toContain('"x"');
  });

  test("keeps single quotes", () => {
    const { text } = writeAndFix(
      "temp-long-single.ts",
      `const A = tw.div('${LONG}', {});\n`,
    );
    expect(text).toContain(
      "'w-(--rail-width) [&_[data-slot=sidebar-group-label]]:px-4',",
    );
    expect(text).not.toContain('"');
  });

  test("leaves a string nested in an array element expression alone", () => {
    const source = `const A = tw.div([active && "${LONG}", "x"], {});\n`;
    expect(writeAndFix("temp-long-nested.ts", source).text).toBe(source);
  });

  test("leaves short strings and unsplittable tokens alone", () => {
    const source = [
      'const A = tw.div("flex gap-2", {',
      `  variants: { s: { a: "flex gap-2", b: "${"x".repeat(90)}" } },`,
      "});",
      "",
    ].join("\n");
    expect(writeAndFix("temp-long-none.ts", source).text).toBe(source);
  });

  test("ignores a long string outside a cva call", () => {
    const source = `const A = { variants: { s: { a: "${LONG}" } } };\n`;
    expect(writeAndFix("temp-long-outside.ts", source).text).toBe(source);
  });
});

describe("prefer-cva-variants", () => {
  test("flags every state-picking className shape", () => {
    expect(
      countMatching(
        "fixtures/invalid/cva-variants.tsx",
        "picks classes by state",
      ),
    ).toBe(9);
  });

  test("flags a state pick inside parentheses", () => {
    const source = [
      'const A = <p className={(on && "font-bold")} />;',
      'const B = <p className={on ? ("a") : ""} />;',
      'const C = <p className={`flex ${(on && "x")}`} />;',
      'const D = <p className={((on ? "a" : "b"))} />;',
      "",
    ].join("\n");
    expect(countIn("temp-parens.tsx", source, "picks classes by state")).toBe(
      4,
    );
  });

  test("leaves the site to no-class-interpolation when nothing branches", () => {
    expect(
      countMatching(
        "fixtures/invalid/class-interpolation.tsx",
        "picks classes by state",
      ),
    ).toBe(0);
  });
});

describe("no-class-interpolation", () => {
  const FIXTURE = "fixtures/invalid/class-interpolation.tsx";

  test("flags interpolated and concatenated className values", () => {
    expect(countMatching(FIXTURE, "Class string built by")).toBe(5);
  });

  test("flags class constants by name and Tailwind-like literal parts", () => {
    expect(countMatching(FIXTURE, "Class constant built by")).toBe(2);
  });

  test("flags each interpolated template in a cva base or variant", () => {
    expect(
      countMatching(
        FIXTURE,
        "Interpolated or concatenated class string in a cva slot",
      ),
    ).toBe(3);
  });

  test("gives a state-picking template one diagnostic, not two", () => {
    expect(
      countMatching(
        "fixtures/invalid/cva-variants.tsx",
        "Class string built by",
      ),
    ).toBe(0);
  });

  test("honours a biome-ignore comment for the rule", () => {
    expect(
      messagesFor(
        "temp-ignore.tsx",
        "// biome-ignore lint/plugin/no-class-interpolation: API needs one string\nconst A = <p className={`flex ${x}`} />;\n",
      ),
    ).toEqual([]);
  });

  test("flags a cva base when the config is omitted", () => {
    const source = [
      'import tw from "@styled-cva/react";',
      "const A = tw.div(`flex ${x}`);",
      "const B = tw(Card).cva(`flex ${x}`);",
      "",
    ].join("\n");
    expect(countIn("temp-no-config.tsx", source, "in a cva slot")).toBe(2);
  });

  test("flags each concatenation chain in a cva slot once", () => {
    const source = [
      'import tw from "@styled-cva/react";',
      'const A = tw.div("flex " + x, {',
      '  variants: { $tone: { primary: "bg-" + color + " px-2" } },',
      "});",
      'const B = tw.div(["flex", "p-" + n], {});',
      "",
    ].join("\n");
    expect(countIn("temp-concat-slot.tsx", source, "in a cva slot")).toBe(3);
  });

  test("flags each const declarator and a leading utility", () => {
    const source = [
      'const unused = 0, rowCls = "px-3 " + tone;',
      'let letCls = "px-3 " + tone;',
      'const f = () => { let innerCls = "px-3 " + tone; };',
      "",
    ].join("\n");
    expect(countIn("temp-declarators.tsx", source, "Class constant")).toBe(1);
  });

  test("flags a parenthesized className value", () => {
    const source = [
      "const A = <p className={(`flex ${x}`)} />;",
      'const B = <p className={("px-3 " + tone)} />;',
      'const C = <p className={`flex ${(on && "x")}`} />;',
      "",
    ].join("\n");
    expect(countIn("temp-parens.tsx", source, "Class string built by")).toBe(2);
  });
});

describe("binding resolution", () => {
  test("matches an aliased default import from a @styled-cva adapter", () => {
    const diags = diagnosticsFor("fixtures/invalid/aliased-import.ts");
    expect(
      diags.some((d) => messageOf(d).includes("irregular whitespace")),
    ).toBe(true);
    expect(diags.some((d) => messageOf(d).includes("Use size-n instead"))).toBe(
      true,
    );
  });

  test("ignores a tw imported from another library", () => {
    expect(diagnosticsFor("fixtures/valid/foreign-tw.ts")).toEqual([]);
  });

  test("ignores method calls and tags that are not styled-cva", () => {
    expect(diagnosticsFor("fixtures/valid/non-styled-cva.ts")).toEqual([]);
  });

  test("rewrites only the styled-cva call when the file imports tw", () => {
    const others = [
      'const a = s.replace(" ", "T");',
      'const b = s.split("x  y", 2);',
      'const c = s.concat("x", { variants: { $x: { true: "y" } } });',
      "const d = String.raw`w-4 h-4  gap-2`;",
      "const e = sc.div`w-4 h-4`;",
    ];
    const { text } = writeAndFix(
      "temp-binding-scope.ts",
      [
        'import tw from "@styled-cva/react";',
        ...others,
        'const T = tw.div("flex   gap-2", {});',
        "",
      ].join("\n"),
    );
    expect(text).toBe(
      [
        'import tw from "@styled-cva/react";',
        ...others,
        'const T = tw.div("flex gap-2", {});',
        "",
      ].join("\n"),
    );
  });

  test("matches a single-quoted or combined adapter import", () => {
    const fix = (name: string, importLine: string, root: string) =>
      writeAndFix(name, `${importLine}\nconst S = ${root}.div\`w-4 h-4\`;\n`)
        .text;
    expect(
      fix("temp-quote.ts", "import tw from '@styled-cva/react';", "tw"),
    ).toBe("import tw from '@styled-cva/react';\nconst S = tw.div`size-4`;\n");
    expect(
      fix(
        "temp-combined.ts",
        'import sc, { cn } from "@styled-cva/react";',
        "sc",
      ),
    ).toBe(
      'import sc, { cn } from "@styled-cva/react";\nconst S = sc.div`size-4`;\n',
    );
  });

  test.each([
    'import { tw } from "other";',
    'import * as tw from "other";',
    'import { other as tw } from "other";',
  ])("ignores a tw bound by %s", (importLine) => {
    expect(
      messagesFor(
        "temp-foreign-tw.tsx",
        `${importLine}\nconst A = tw.div(\`flex \${x}\`, {});\nconst B = tw.div\`w-4 h-4\`;\n`,
      ),
    ).toEqual([]);
  });

  test("ignores a bare tw call when an alias is the styled-cva import", () => {
    const source =
      'import sc from "@styled-cva/react";\nconst T = tw.div`w-4 h-4`;\nconst S = sc.div`w-4 h-4`;\n';
    expect(writeAndFix("temp-binding-alias.ts", source).text).toBe(
      'import sc from "@styled-cva/react";\nconst T = tw.div`w-4 h-4`;\nconst S = sc.div`size-4`;\n',
    );
  });

  // The root check reads the first default import name from the file text;
  // a second adapter import or a commented-out one must not hide the real root.
  test("matches every adapter import, not only the first in the text", () => {
    const source = [
      '// import old from "@styled-cva/react";',
      "import tw, {",
      "  cn,",
      '} from "@styled-cva/react";',
      'import sc from "@styled-cva/solid";',
      "const A = tw.div`w-4 h-4`;",
      "const B = sc.div`w-4 h-4`;",
      "const C = old.div`w-4 h-4`;",
      "",
    ].join("\n");
    expect(writeAndFix("temp-binding-many.ts", source).text).toBe(
      source
        .replace("A = tw.div`w-4 h-4`", "A = tw.div`size-4`")
        .replace("B = sc.div`w-4 h-4`", "B = sc.div`size-4`"),
    );
  });

  test.each([
    'import sc, * as all from "@styled-cva/react";',
    'import /* root */ sc from "@styled-cva/react";',
  ])("matches the default import in %s", (importLine) => {
    expect(
      writeAndFix(
        "temp-binding-form.ts",
        `${importLine}\nconst S = sc.div\`w-4 h-4\`;\n`,
      ).text,
    ).toBe(`${importLine}\nconst S = sc.div\`size-4\`;\n`);
  });

  test("rewrites a true-only array arm when no argument is a string", () => {
    const head =
      'import sc from "@styled-cva/react";\nconst base = "a";\nconst shared = "b";\n';
    expect(
      writeAndFix(
        "temp-binding-array.ts",
        `${head}const B = sc.div(base, { variants: { $on: { true: [shared] } } });\n`,
      ).text,
    ).toBe(`${head}const B = sc.div(base, { variants: { $on: [shared] } });\n`);
  });
});

// #35: the root check runs once per candidate call, so a scan of the whole
// file there made the lint time quadratic in the file size.
describe("performance", () => {
  const calls = (count: number, line: (i: number) => string) =>
    Array.from({ length: count }, (_, i) => line(i)).join("\n");

  test.each([
    [
      "without styled-cva",
      "const a = 1;\nconst b = 2;",
      calls(1000, (i) => `export const v${i} = Math.max(a, b);`) +
        "\n" +
        calls(1000, (i) => `export const w${i} = i18n.t("key.${i}", a);`),
    ],
    [
      "with a styled-cva import",
      'import tw from "@styled-cva/react";',
      calls(300, (i) => `export const w${i} = i18n.t("key.${i}", opts);`),
    ],
  ])(
    "lints a large file %s in linear time",
    (_, head, body) => {
      const relative = "fixtures/invalid/temp-perf.ts";
      writeFileSync(resolve(PKG_DIR, relative), `${head}\n${body}\n`);
      const started = performance.now();
      try {
        // A plugin that fails to load also prints no diagnostics: require a run.
        const { status, stdout } = biome("lint", "--reporter=json", relative);
        expect(status).toBe(0);
        expect(JSON.parse(stdout.slice(stdout.indexOf("{")))).toMatchObject({
          diagnostics: [],
        });
      } finally {
        unlinkSync(resolve(PKG_DIR, relative));
      }
      // The quadratic rules took minutes here; the fixed ones take about 2 s.
      expect(performance.now() - started).toBeLessThan(15_000);
    },
    30_000,
  );
});

describe("exemptions", () => {
  test("normalized templates produce no diagnostics", () => {
    expect(diagnosticsFor("fixtures/valid/normalized.ts")).toEqual([]);
  });

  test("static, pass-through and non-class strings produce no diagnostics", () => {
    expect(diagnosticsFor("fixtures/valid/class-composition.tsx")).toEqual([]);
  });

  test("aliased but already-normalized templates produce no diagnostics", () => {
    expect(diagnosticsFor("fixtures/valid/aliased-import.ts")).toEqual([]);
  });
});
