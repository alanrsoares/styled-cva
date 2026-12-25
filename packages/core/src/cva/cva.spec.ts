import { describe, expect, it } from "bun:test";

import { cva } from "./cva";

describe("cva boolean shorthand (issue #18)", () => {
  const frame = cva("base", {
    variants: {
      $active: "ring-2",
      $tone: { info: "bg-blue", tip: "bg-green" },
    },
    compoundVariants: [
      { $active: true, $tone: "info", class: "active-info" },
      { $active: false, $tone: "tip", class: "idle-tip" },
    ],
  });

  it.each([
    [{ $active: true }, "base ring-2"],
    [{ $active: false }, "base"],
    [{}, "base"],
    [
      { $active: true, $tone: "info" as const },
      "base ring-2 bg-blue active-info",
    ],
    [{ $active: false, $tone: "tip" as const }, "base bg-green idle-tip"],
  ])("resolves %o", (props, expected) => {
    expect(frame(props)).toBe(expected);
  });

  it("uses the default variant", () => {
    const withDefault = cva("base", {
      variants: { $active: "ring-2" },
      defaultVariants: { $active: true },
    });
    expect(withDefault()).toBe("base ring-2");
    expect(withDefault({ $active: false })).toBe("base");
  });

  it("matches the object form", () => {
    const short = cva("base", { variants: { $on: "x" } });
    const long = cva("base", { variants: { $on: { true: "x", false: "" } } });
    for (const $on of [true, false, undefined]) {
      expect(short({ $on })).toBe(long({ $on }));
    }
  });

  describe("array shorthand", () => {
    const shared = "pt-3";
    const head = cva("base", {
      variants: {
        $stuck: ["sticky z-10", shared, { "pb-2": true }],
        $edge: "shadow",
      },
      compoundVariants: [{ $stuck: true, $edge: true, class: "both" }],
      defaultVariants: { $edge: false },
    });

    it.each([
      [{ $stuck: true }, "base sticky z-10 pt-3 pb-2"],
      [{ $stuck: false }, "base"],
      [{}, "base"],
      [{ $stuck: true, $edge: true }, "base sticky z-10 pt-3 pb-2 shadow both"],
    ])("resolves %o", (props, expected) => {
      expect(head(props)).toBe(expected);
    });

    it("types the prop as a boolean", () => {
      type Props = NonNullable<Parameters<typeof head>[0]>;
      const ok: Props = { $stuck: true };
      // @ts-expect-error an array shorthand is a boolean variant
      const bad: Props = { $stuck: "0" };
      expect([ok, bad]).toHaveLength(2);
    });

    it("accepts a readonly array", () => {
      const ro = cva("base", {
        variants: { $on: ["a", "b"] as const },
      });
      expect(ro({ $on: true })).toBe("base a b");
    });
  });
});

describe("cva reads props lazily", () => {
  const box = cva("base", {
    variants: { $tone: { a: "p-1", b: "p-2" } },
    defaultVariants: { $tone: "a" },
    compoundVariants: [{ $tone: ["a"], class: "both" }],
  });

  it("does not read a prop that the config does not name", () => {
    const props = {
      $tone: "a" as const,
      get children(): never {
        throw new Error("read children");
      },
    };
    expect(box(props)).toBe("base p-1 both");
  });

  it.each([
    [{ $tone: undefined }, "base p-1 both"],
    [{ $tone: null }, "base"],
    [{ $tone: "b" as const }, "base p-2"],
  ])("resolves the default for %o", (props, expected) => {
    expect(box(props)).toBe(expected);
  });
});

describe("cva with compound variants and no variants", () => {
  it("reads the props that only a compound variant names", () => {
    // The config of a part whose root declares `$size`.
    const part = cva<{ $size: { sm: string; lg: string } }>("base", {
      compoundVariants: [{ $size: "sm", class: "small" }],
    });
    expect(part({ $size: "sm" })).toBe("base small");
    expect(part({ $size: "lg" })).toBe("base");
  });
});
