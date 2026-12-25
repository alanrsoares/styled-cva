import { render } from "@solidjs/testing-library";
import { createSignal, type JSX } from "solid-js";
import { expectType, type TypeEqual } from "ts-expect";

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

const classesOf = (view: () => JSX.Element, selector: string) =>
  [...render(view).container.querySelectorAll(selector)].map(
    (element) => element.className,
  );

// Solid gives the classes of a wrapper to the wrapped component two times.
const unique = (classes: string) => [...new Set(classes.split(" "))].join(" ");

describe("root", () => {
  it("gives the variants of the root to a part at any depth", () => {
    const { container } = render(() => (
      <Panel $centered $size="sm">
        <p>
          <Heading />
        </p>
      </Panel>
    ));
    expect(container.innerHTML).toBe(
      '<section class="panel panel-centered panel-sm"><p><div class="heading heading-centered heading-sm"></div></p></section>',
    );
  });

  it("resolves the part, then the nearest root, then the defaults", () => {
    expect(
      classesOf(
        () => (
          <>
            <Panel $size="sm">
              <Heading $size="lg" />
              <Heading $size={null} />
              <Heading $size={undefined} />
              <Panel>
                <Heading />
              </Panel>
            </Panel>
            <Heading />
          </>
        ),
        ".heading",
      ),
    ).toEqual([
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
    expect(classesOf(() => <Part />, "i")).toEqual(["part part-sm"]);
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
    expect(
      classesOf(
        () => (
          <>
            <Same>
              <SamePart />
            </Same>
            <Small>
              <SmallPart />
            </Small>
            <Small $size={null}>
              <SmallPart />
            </Small>
          </>
        ),
        ".root, .part",
      ).map(unique),
    ).toEqual([
      "box box-lg root is-lg",
      "part is-lg",
      "box box-sm root is-sm",
      "part is-sm",
      "box root",
      "part",
    ]);
  });

  it("does not give $as to the parts", () => {
    const { container } = render(() => (
      <Panel $as="form" $size="sm">
        <Heading />
      </Panel>
    ));
    expect(container.innerHTML).toBe(
      '<form class="panel panel-sm"><div class="heading heading-sm"></div></form>',
    );
  });

  it("works with withProps on the root and on a part", () => {
    const Small = Panel.withProps({ $size: "sm" });
    const Pinned = Heading.withProps({ $size: "lg" });
    expect(
      classesOf(
        () => (
          <Small>
            <Heading />
            <Pinned />
          </Small>
        ),
        ".heading",
      ),
    ).toEqual(["heading heading-sm", "heading heading-lg"]);
  });

  it("updates a part without a new DOM node", () => {
    const [size, setSize] = createSignal<"sm" | "lg" | undefined>("sm");
    const { container } = render(() => (
      <Panel $size={size()}>
        <Heading />
      </Panel>
    ));
    const heading = container.querySelector(".heading");
    expect(heading?.className).toBe("heading heading-sm");
    setSize("lg");
    expect(heading?.className).toBe("heading heading-lg");
    setSize("sm");
    setSize(undefined);
    expect(heading?.className).toBe("heading heading-lg");
    expect(container.querySelector(".heading")).toBe(heading);
  });

  it("updates a part when a spread adds a variant later", () => {
    const [props, setProps] = createSignal<VariantsOf<typeof Panel>>({});
    const { container } = render(() => (
      <Panel {...props()}>
        <Heading />
      </Panel>
    ));
    setProps({ $size: "sm", $centered: true });
    expect(container.querySelector(".heading")?.className).toBe(
      "heading heading-centered heading-sm",
    );
  });

  it("creates the children of a root one time", () => {
    let created = 0;
    const Child = () => {
      created++;
      return <i />;
    };
    const [size, setSize] = createSignal<"sm" | "lg">("sm");
    render(() => (
      <Panel $size={size()}>
        <Heading>
          <Child />
        </Heading>
      </Panel>
    ));
    setSize("lg");
    expect(created).toBe(1);
  });

  it("lets a part be the root of its own parts", () => {
    const Sub = tw.i("sub", {
      root: Heading,
      variants: { $size: { sm: "sub-sm", lg: "sub-lg" } },
    });
    expect(
      classesOf(
        () => (
          <Panel $size="sm">
            <Sub />
            <Heading $size="lg">
              <Sub />
            </Heading>
          </Panel>
        ),
        "i",
      ),
    ).toEqual(["sub sub-lg", "sub sub-lg"]);
  });

  it("matches compound variants on variants that only the root has", () => {
    const Part = tw.i("part", {
      root: Panel,
      compoundVariants: [
        { $size: ["sm", "lg"], $centered: true, class: "both" },
      ],
    });
    expect(
      classesOf(
        () => (
          <Panel $centered>
            <Part />
          </Panel>
        ),
        "i",
      ),
    ).toEqual(["part both"]);
  });

  it("throws at the definition when the root has no `root: true`", () => {
    const NotRoot = tw.div("x", { variants: { $size: { sm: "" } } });
    expect(() => {
      tw.i("y", { root: NotRoot });
    }).toThrow(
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
    expectType<
      TypeEqual<
        VariantsOf<typeof Heading>,
        {
          $centered?: boolean | null | undefined;
          $size?: "sm" | "lg" | null | undefined;
        }
      >
    >(true);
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
