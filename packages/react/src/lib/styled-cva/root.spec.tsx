import { act, render } from "@testing-library/react";
import {
  createRef,
  forwardRef,
  memo,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { expectType, type TypeEqual } from "ts-expect";
import { vi } from "vitest";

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

const headingClass = (node: ReactNode) =>
  render(node).container.querySelector(".heading")?.className;

describe("root", () => {
  it("gives the variants of the root to a part at any depth", () => {
    expect(
      html(
        <Panel $centered $size="sm">
          <p>
            <Heading />
          </p>
        </Panel>,
      ),
    ).toBe(
      '<section class="panel panel-centered panel-sm"><p><div class="heading heading-centered heading-sm"></div></p></section>',
    );
  });

  it.each([
    ["a value", { $centered: false, $size: "lg" }, "heading heading-lg"],
    ["null", { $size: null }, "heading heading-centered"],
    [
      "undefined, which inherits",
      { $size: undefined },
      "heading heading-centered heading-sm",
    ],
  ] as const)("lets a part override with %s", (_, props, expected) => {
    expect(
      headingClass(
        <Panel $centered $size="sm">
          <Heading {...props} />
        </Panel>,
      ),
    ).toBe(expected);
  });

  it("gives the defaults of the root", () => {
    expect(
      headingClass(
        <Panel>
          <Heading />
        </Panel>,
      ),
    ).toBe("heading heading-lg");
  });

  it("uses the defaults of the root for a part with no root around it", () => {
    expect(headingClass(<Heading />)).toBe("heading heading-lg");
  });

  it("uses the withProps defaults of the root for a part with no root around it", () => {
    const Small = Panel.withProps({ $size: "sm" });
    const Part = tw.div("heading", {
      root: Small,
      variants: { $size: { sm: "part-sm", lg: "part-lg" } },
    });
    expect(headingClass(<Part />)).toBe("heading part-sm");
  });

  it("does not inherit through a nested root of the same kind", () => {
    expect(
      headingClass(
        <Panel $centered $size="sm">
          <Panel>
            <Heading />
          </Panel>
        </Panel>,
      ),
    ).toBe("heading heading-lg");
  });

  it("does not give $as to the parts", () => {
    expect(
      html(
        <Panel $as="form" $size="sm">
          <Heading />
          <Heading $as="h2" />
        </Panel>,
      ),
    ).toBe(
      '<form class="panel panel-sm"><div class="heading heading-sm"></div><h2 class="heading heading-sm"></h2></form>',
    );
  });

  it("works with withProps on the root and on a part", () => {
    const Small = Panel.withProps({ $size: "sm" });
    const Pinned = Heading.withProps({ $size: "sm" });
    expect(
      headingClass(
        <Small>
          <Heading />
        </Small>,
      ),
    ).toBe("heading heading-sm");
    expect(
      headingClass(
        <Small $size="lg">
          <Heading />
        </Small>,
      ),
    ).toBe("heading heading-lg");
    expect(
      headingClass(
        <Panel $centered>
          <Pinned />
        </Panel>,
      ),
    ).toBe("heading heading-centered heading-sm");
  });

  it("wraps a component that takes a function className, and forwards refs", () => {
    const Primitive = forwardRef<
      HTMLButtonElement,
      Omit<ComponentProps<"button">, "ref" | "className"> & {
        className?: string | ((state: { pressed: boolean }) => string);
      }
    >(function Primitive({ className, ...props }, ref) {
      return (
        <button
          ref={ref}
          data-keys={Object.keys(props).join()}
          className={
            typeof className === "function"
              ? className({ pressed: true })
              : className
          }
        />
      );
    });
    const Item = tw(Primitive, "item", {
      root: Panel,
      variants: { $size: { sm: "item-sm" } },
    });
    const ref = createRef<HTMLButtonElement>();
    const rootRef = createRef<HTMLElement>();
    render(
      <Panel ref={rootRef} $size="sm">
        <Item ref={ref} title="t" className={(s) => (s.pressed ? "on" : "")} />
      </Panel>,
    );
    expect(rootRef.current?.tagName).toBe("SECTION");
    expect(ref.current?.className).toBe("item item-sm on");
    expect(ref.current?.dataset["keys"]).toBe("title,style");
  });

  it("updates a memoized part only when a variant changes", () => {
    let renders = 0;
    const Counted = tw(
      ({ className }: { className?: string }) => {
        renders++;
        return <i className={className} />;
      },
      "count",
      { root: Panel, variants: { $size: { sm: "count-sm", lg: "count-lg" } } },
    );
    const Stable = memo(function Stable() {
      return <Counted />;
    });
    let update!: (props: { $size: "sm" | "lg"; title?: string }) => void;
    const App = () => {
      const [props, setProps] = useState<Parameters<typeof update>[0]>({
        $size: "sm",
      });
      update = setProps;
      return (
        <Panel {...props}>
          <Stable />
        </Panel>
      );
    };
    const { container } = render(<App />);
    const node = container.querySelector("i");
    expect(node?.className).toBe("count count-sm");
    act(() => update({ $size: "lg" }));
    expect(node?.className).toBe("count count-lg");
    expect(container.querySelector("i")).toBe(node);
    act(() => update({ $size: "lg", title: "t" }));
    expect(renders).toBe(2);
  });

  it("keeps a $ prop that is not a variant on the root", () => {
    const seen: object[] = [];
    const Inner = tw.i<{ $node?: unknown; $size?: string }>`i ${(p) => {
      seen.push(p);
      return null;
    }}`;
    const Part = tw(Inner, "part", {
      root: Panel,
      variants: { $size: { sm: "part-sm" } },
    });
    const Wide = tw(Panel)<{ $node?: unknown }>`wide`;
    render(
      <Wide $size="sm" $node={{}}>
        <Part />
      </Wide>,
    );
    expect(seen[0]).toHaveProperty("$size", "sm");
    expect(seen[0]).not.toHaveProperty("$node");
  });

  it("matches compound variants on variants that only the root has", () => {
    const compoundVariants = [
      { $size: ["sm", "lg"], $centered: true, class: "both" },
    ] satisfies ComponentConfig["compoundVariants"];
    const OnlyCompound = tw.i("part", { root: Panel, compoundVariants });
    const Part = tw.i("part", {
      root: Panel,
      variants: { $on: "on" },
      compoundVariants: [
        { $size: ["sm", "lg"], $on: true, class: "on-any-size" },
      ],
    });
    expect(
      html(
        <Panel $centered>
          <OnlyCompound />
          <Part $on />
        </Panel>,
      ),
    ).toContain('<i class="part both"></i><i class="part on on-any-size"></i>');
  });

  it("throws at the definition when the root has no `root: true`", () => {
    const NotRoot = tw.div("x", { variants: { $size: { sm: "" } } });
    expect(() => tw.i("y", { root: NotRoot })).toThrow(
      "styled-cva: StyledDiv is not a root. Add `root: true` to its config.",
    );
  });

  it("names the fix in a server component, where React has no context", async () => {
    vi.resetModules();
    vi.doMock("react", async (original) => ({
      ...(await original<typeof import("react")>()),
      createContext: undefined,
    }));
    const { default: server } = await import("../../index");
    vi.doUnmock("react");
    expect(server.div("x", { variants: { $on: "on" } })).toBeDefined();
    expect(() => server.div("x", { root: true })).toThrow('Add "use client"');
  });
});

type ComponentConfig = {
  compoundVariants: {
    $size: ("sm" | "lg")[];
    $centered: true;
    class: string;
  }[];
};

describe("root composition", () => {
  it("lets a part be the root of its own parts", () => {
    const Table = tw.div("table", {
      root: true,
      variants: { $density: { cozy: "", compact: "" } },
      defaultVariants: { $density: "cozy" },
    });
    const Row = tw.div("row", {
      root: Table,
      variants: { $selected: "row-on" },
    });
    const Cell = tw.i("cell", {
      root: Row,
      variants: { $density: { compact: "p-1" }, $selected: "font-bold" },
    });
    expect(
      html(
        <Table $density="compact">
          <Row $selected>
            <Cell />
          </Row>
          <Row>
            <Cell />
          </Row>
        </Table>,
      ),
    ).toBe(
      '<div class="table"><div class="row row-on"><i class="cell p-1 font-bold"></i></div><div class="row"><i class="cell p-1"></i></div></div>',
    );
    expectType<
      TypeEqual<
        VariantsOf<typeof Cell>,
        {
          $density?: "cozy" | "compact" | null | undefined;
          $selected?: boolean | null | undefined;
        }
      >
    >(true);
  });

  it("reads through a different root", () => {
    const Other = tw.div("other", {
      root: true,
      variants: { $size: { sm: "", lg: "" } },
    });
    expect(
      headingClass(
        <Panel $size="sm">
          <Other $size="lg">
            <Heading />
          </Other>
        </Panel>,
      ),
    ).toBe("heading heading-sm");
  });

  it("treats withProps and a template on a root as the same root", () => {
    const Root = Panel.withProps({ $size: "sm" });
    const Wide = tw(Root)`wide`;
    const Part = tw.i("part", {
      root: Wide,
      variants: { $size: { sm: "part-sm", lg: "part-lg" } },
    });
    expect(
      html(
        <Wide>
          <Part />
        </Wide>,
      ),
    ).toBe(
      '<section class="panel panel-sm wide"><i class="part part-sm"></i></section>',
    );
  });

  it("gives the variants of the component that a new root wraps", () => {
    const Box = tw.div("box", {
      variants: { $size: { sm: "box-sm", lg: "box-lg" } },
    });
    const Root = tw(Box, "root", { root: true, variants: { $on: "root-on" } });
    const Part = tw.i("part", {
      root: Root,
      variants: { $size: { sm: "part-sm" }, $on: "part-on" },
    });
    expect(
      html(
        <Root $on $size="sm">
          <Part />
        </Root>,
      ),
    ).toBe(
      '<div class="box box-sm root root-on"><i class="part part-sm part-on"></i></div>',
    );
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
      html(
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
        </>,
      ),
    ).toBe(
      '<div class="box box-lg root is-lg"><i class="part is-lg"></i></div>' +
        '<div class="box box-sm root is-sm"><i class="part is-sm"></i></div>' +
        '<div class="box root"><i class="part"></i></div>',
    );
  });

  it("needs no variants on a root that wraps a component with variants", () => {
    const Box = tw.div("box", {
      variants: { $size: { sm: "box-sm", lg: "box-lg" } },
    });
    const Root = tw(Box, "root", { root: true });
    const Part = tw.i("part", {
      root: Root,
      variants: { $size: { sm: "part-sm" } },
    });
    expect(
      html(
        <Root $size="sm">
          <Part />
        </Root>,
      ),
    ).toBe('<div class="box box-sm root"><i class="part part-sm"></i></div>');
    // @ts-expect-error a misspelled key
    tw.div("x", { variant: { $size: { sm: "" } } });
    // @ts-expect-error compound variants need variants
    tw.div("x", { compoundVariants: [{ $size: "sm", class: "" }] });
  });

  it("needs no variants on a part that wraps a component with the same ones", () => {
    const Toggle = tw.button("toggle", {
      variants: { $size: { sm: "toggle-sm", lg: "toggle-lg" } },
      defaultVariants: { $size: "lg" },
    });
    const Item = tw(Toggle, "item", { root: Panel });
    expect(
      html(
        <Panel $size="sm">
          <Item />
        </Panel>,
      ),
    ).toContain('class="toggle toggle-sm item"');
  });
});

describe("types of root", () => {
  it("gives a part the variants and values of its root", () => {
    const Gap = tw.div("gap", {
      root: Panel,
      variants: { $size: { lg: "gap-lg" } },
    });
    expectType<TypeEqual<VariantOf<typeof Gap, "$size">, "sm" | "lg">>(true);
    expectType<TypeEqual<VariantsOf<typeof Heading>, VariantsOf<typeof Panel>>>(
      true,
    );
    type Size = "sm" | "lg" | null | undefined;
    expectType<TypeEqual<Parameters<typeof Heading>[0]["$size"], Size>>(true);
    expectType<TypeEqual<ComponentProps<typeof Heading>["$size"], Size>>(true);
    expect(Gap).toBeDefined();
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

  it("checks call sites and keeps inline handlers typed", () => {
    const view = (
      <>
        <Panel
          onClick={(e) =>
            expectType<
              TypeEqual<
                typeof e,
                MouseEvent<HTMLElement, globalThis.MouseEvent>
              >
            >(true)
          }
        />
        <Heading $as="a" href="/x" onClick={(e) => e.currentTarget.href} />
        {/* @ts-expect-error a wrong value on the root */}
        <Panel $size="xl" />
        {/* @ts-expect-error a wrong value on the part */}
        <Heading $size="xl" />
        {/* @ts-expect-error a wrong value of a boolean variant */}
        <Heading $centered="yes" />
        {/* @ts-expect-error a wrong element prop */}
        <Heading href="/x" />
      </>
    );
    expect(view).toBeDefined();
  });

  it("checks the config of a part against its root", () => {
    tw.div("x", {
      root: Panel,
      // @ts-expect-error the root has no `xl`
      variants: { $size: { sm: "", xl: "" } },
    });
    tw.div("x", {
      root: Panel,
      // @ts-expect-error the root's `$size` is not boolean
      variants: { $size: "x" },
    });
    tw.div("x", {
      root: Panel,
      // @ts-expect-error a wrong default value
      defaultVariants: { $size: "xl" },
    });
    tw.div("x", {
      root: Panel,
      variants: { $active: "on" },
      // @ts-expect-error a wrong value of a variant that only the root has
      compoundVariants: [{ $active: true, $size: "xl", class: "" }],
    });
    const Button = tw.button("x", { variants: { $size: { tiny: "" } } });
    // @ts-expect-error Button does not take the values of the root
    tw(Button, "x", { root: Panel });
    // @ts-expect-error a wrong value in withProps
    Heading.withProps({ $size: "xl" });
    expect(Button).toBeDefined();
  });
});
