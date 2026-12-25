import { render } from "@testing-library/vue";
import { expectType, type TypeEqual } from "ts-expect";
import { defineComponent, h, nextTick, ref, type VNodeChild } from "vue";

import tw, { type VariantOf, type VariantsOf } from "../../index";

const Panel = tw.section("panel", {
  root: true,
  variants: {
    $centered: "panel-centered",
    $size: { sm: "panel-sm", lg: "panel-lg" },
  },
  defaultVariants: { $size: "lg" },
});

const Heading = tw.div("heading", {
  root: Panel,
  variants: {
    $centered: "heading-centered",
    $size: { sm: "heading-sm", lg: "heading-lg" },
  },
});

const mount = (view: () => VNodeChild) => {
  const { container } = render(defineComponent({ setup: () => view }));
  return {
    container,
    classesOf: (selector: string) =>
      [...container.querySelectorAll(selector)].map((e) => e.className),
  };
};

// Vue gives the classes of a wrapper to the wrapped component two times.
const unique = (classes: string) => [...new Set(classes.split(" "))].join(" ");

describe("root", () => {
  it("gives the variants of the root to a part at any depth", () => {
    const { container } = mount(() =>
      h(Panel, { $centered: true, $size: "sm" }, () => h("p", h(Heading))),
    );
    expect(container.innerHTML).toBe(
      '<section class="panel panel-centered panel-sm"><p><div class="heading heading-centered heading-sm"></div></p></section>',
    );
  });

  it("resolves the part, then the nearest root, then the defaults", () => {
    const { classesOf } = mount(() => [
      h(Panel, { $size: "sm" }, () => [
        h(Heading, { $size: "lg" }),
        h(Heading, { $size: null }),
        h(Heading, { $size: undefined }),
        h(Panel, null, () => h(Heading)),
      ]),
      h(Heading),
    ]);
    expect(classesOf(".heading")).toEqual([
      "heading heading-lg",
      "heading",
      "heading heading-sm",
      "heading heading-lg",
      "heading heading-lg",
    ]);
  });

  it("uses the withProps defaults of the root for a part with no root around it", () => {
    const Part = tw.i("part", {
      root: Panel.withProps({ $size: "sm" }),
      variants: { $size: { sm: "part-sm", lg: "part-lg" } },
    });
    expect(mount(() => h(Part)).classesOf("i")).toEqual(["part part-sm"]);
  });

  it("gives its defaults to the component that it wraps, and to its parts", () => {
    const Box = tw.div("box", {
      variants: { $size: { sm: "box-sm", lg: "box-lg" } },
      defaultVariants: { $size: "lg" },
    });
    const variants = { $size: { sm: "is-sm", lg: "is-lg" } };
    const Same = tw(Box, "root", { root: true, variants });
    const Small = tw(Box, "root", {
      root: true,
      variants,
      defaultVariants: { $size: "sm" },
    });
    const SamePart = tw.i("part", { root: Same, variants });
    const SmallPart = tw.i("part", { root: Small, variants });
    const { classesOf } = mount(() => [
      h(Same, null, () => h(SamePart)),
      h(Small, null, () => h(SmallPart)),
      h(Small, { $size: null }, () => h(SmallPart)),
    ]);
    expect(classesOf(".root, .part").map(unique)).toEqual([
      "box box-lg root is-lg",
      "part is-lg",
      "box box-sm root is-sm",
      "part is-sm",
      "box root",
      "part",
    ]);
  });

  it("does not give $as to the parts", () => {
    const { container } = mount(() =>
      h(Panel, { $as: "form", $size: "sm" }, () => h(Heading)),
    );
    expect(container.innerHTML).toBe(
      '<form class="panel panel-sm"><div class="heading heading-sm"></div></form>',
    );
  });

  it("works with withProps on the root and on a part", () => {
    const Small = Panel.withProps({ $size: "sm" });
    const Pinned = Heading.withProps({ $size: "lg" });
    const { classesOf } = mount(() =>
      h(Small, null, () => [h(Heading), h(Pinned)]),
    );
    expect(classesOf(".heading")).toEqual([
      "heading heading-sm",
      "heading heading-lg",
    ]);
  });

  it("updates a part without a new DOM node", async () => {
    const size = ref<"sm" | "lg" | undefined>("sm");
    const { container } = mount(() =>
      h(Panel, { $size: size.value }, () => h(Heading)),
    );
    const heading = container.querySelector(".heading");
    expect(heading?.className).toBe("heading heading-sm");
    size.value = "lg";
    await nextTick();
    expect(heading?.className).toBe("heading heading-lg");
    size.value = "sm";
    await nextTick();
    size.value = undefined;
    await nextTick();
    expect(heading?.className).toBe("heading heading-lg");
    expect(container.querySelector(".heading")).toBe(heading);
  });

  it("updates a part that does not render again, when the root had no attrs", async () => {
    const attrs = ref<VariantsOf<typeof Panel> | null>(null);
    let renders = 0;
    const Stable = defineComponent({
      setup: () => () => {
        renders++;
        return h(Heading);
      },
    });
    const slots = { default: () => h(Stable) };
    const { classesOf } = mount(() => h(Panel, attrs.value, slots));
    expect(classesOf(".heading")).toEqual(["heading heading-lg"]);
    attrs.value = { $size: "sm", $centered: true };
    await nextTick();
    expect(classesOf(".heading")).toEqual([
      "heading heading-centered heading-sm",
    ]);
    expect(renders).toBe(1);
  });

  it("lets a part be the root of its own parts", () => {
    const Sub = tw.i("sub", {
      root: Heading,
      variants: { $size: { sm: "sub-sm", lg: "sub-lg" } },
    });
    const { classesOf } = mount(() =>
      h(Panel, { $size: "sm" }, () => [
        h(Sub),
        h(Heading, { $size: "lg" }, () => h(Sub)),
      ]),
    );
    expect(classesOf("i")).toEqual(["sub sub-lg", "sub sub-lg"]);
  });

  it("matches compound variants on variants that only the root has", () => {
    const Part = tw.i("part", {
      root: Panel,
      compoundVariants: [
        { $size: ["sm", "lg"], $centered: true, class: "both" },
      ],
    });
    const { classesOf } = mount(() =>
      h(Panel, { $centered: true }, () => h(Part)),
    );
    expect(classesOf("i")).toEqual(["part both"]);
  });

  it("throws at the definition when the root has no `root: true`", () => {
    const NotRoot = tw.div("x", { variants: { $size: { sm: "" } } });
    expect(() => tw.i("y", { root: NotRoot })).toThrow(
      "styled-cva: StyledDiv is not a root. Add `root: true` to its config.",
    );
  });

  it("takes the same config in .cva()", () => {
    const Box = tw.div.cva("box", {
      root: true,
      variants: { $size: { sm: "", lg: "" } },
    });
    const Part = tw(tw.i``).cva("part", {
      root: Box,
      variants: { $on: "on" },
    });
    expectType<TypeEqual<VariantOf<typeof Part, "$size">, "sm" | "lg">>(true);
    expectType<TypeEqual<VariantOf<typeof Part, "$on">, boolean>>(true);
    tw.i.cva("x", {
      root: Box,
      // @ts-expect-error the root has no `xl`
      variants: { $size: { xl: "" } },
    });
    expect(Part).toBeDefined();
  });

  it("types a part with the variants and values of its root", () => {
    const Gap = tw.div("gap", {
      root: Panel,
      variants: { $size: { lg: "gap-lg" } },
    });
    expectType<TypeEqual<VariantOf<typeof Gap, "$size">, "sm" | "lg">>(true);
    expectType<TypeEqual<VariantsOf<typeof Heading>, VariantsOf<typeof Panel>>>(
      true,
    );
    tw.div("x", {
      root: Panel,
      // @ts-expect-error a wrong default value
      defaultVariants: { $size: "xl" },
    });
    // @ts-expect-error a wrong value in withProps
    Heading.withProps({ $size: "xl" });
    expect(Gap).toBeDefined();
  });
});
