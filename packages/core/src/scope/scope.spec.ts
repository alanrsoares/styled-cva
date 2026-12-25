import { describe, expect, it } from "bun:test";

import { createScope, scopeKey, scopeWithProps, setVariants } from "./scope";

const context = (defaults: object) => ({ defaults });
const component = (scope: object) => ({
  displayName: "Box",
  [scopeKey]: scope,
});

const root = component(
  createScope(
    "div",
    true,
    { variants: { $size: {} }, defaultVariants: { $size: "lg" } },
    context,
  ),
);

describe("createScope", () => {
  it("has no context without a root option", () => {
    expect(
      createScope("div", undefined, { variants: { $on: "" } }, context),
    ).toEqual({ names: ["$on"], defaults: {} });
  });

  it("gives a part the variants of its root, whose defaults win", () => {
    const scope = createScope(
      "div",
      root,
      {
        variants: { $size: {}, $on: "" },
        defaultVariants: { $size: "sm", $on: true },
      },
      context,
    );
    expect(scope.names).toEqual(["$size", "$on"]);
    expect(scope.defaults).toEqual({ $size: "lg", $on: true });
    expect(scope.context).toEqual({ defaults: scope.defaults });
  });

  it("throws when the root option is not a root", () => {
    const plain = component(createScope("div", undefined, {}, context));
    expect(() => createScope("div", plain, {}, context)).toThrow(
      "styled-cva: Box is not a root. Add `root: true` to its config.",
    );
  });
});

describe("scopeWithProps", () => {
  it("takes only the variants into the defaults", () => {
    const scope = scopeWithProps(root, { $size: "sm", id: "x", $as: "a" });
    expect(scope.defaults).toEqual({ $size: "sm" });
  });
});

describe("setVariants", () => {
  it("keeps null and drops undefined and other props", () => {
    expect(
      setVariants(["$a", "$b", "$c"], { $a: null, $b: undefined, $d: 1 }),
    ).toEqual({ $a: null });
  });
});
