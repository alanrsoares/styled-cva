import { render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createRef } from "react";
import type { HostInstance, ViewStyle } from "react-native";
import { expectType, type TypeEqual } from "ts-expect";
import { beforeEach, describe, expect, it, vi } from "vitest";

// React Native's own source is Flow, which only its bundler reads. Each stand-in keeps the props
// it got: the adapter's work is what it hands to the component.
const got = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));
vi.mock("react-native", () => {
  const host = (name: string) =>
    Object.assign(
      (props: Record<string, unknown>) => {
        got.props = props;
        return props.children as never;
      },
      { displayName: name },
    );
  return Object.fromEntries(
    ["Image", "KeyboardAvoidingView", "Pressable", "ScrollView", "Text", "TextInput", "View"].map(
      (name) => [name, host(name)],
    ),
  );
});

const { default: tw } = await import("./native");

beforeEach(() => {
  got.props = {};
});

describe("@styled-cva/react/native", () => {
  it("gives a template's classes to the component", () => {
    const Card = tw.View`rounded-lg p-4`;
    render(<Card className="p-2" testID="card" />);
    expect(got.props).toMatchObject({ className: "rounded-lg p-2", testID: "card" });
  });

  it("resolves variants, and keeps them from the component", () => {
    const Label = tw.Text("text-base", {
      variants: { $tone: { quiet: "text-muted", loud: "text-primary" } },
      defaultVariants: { $tone: "quiet" },
    });
    render(<Label>a</Label>);
    expect(got.props.className).toBe("text-base text-muted");
    render(<Label $tone="loud">a</Label>);
    expect(got.props.className).toBe("text-base text-primary");
    expect(got.props).not.toHaveProperty("$tone");
  });

  it.each([
    ["an array", [{ opacity: 1 }, { width: 2 }]],
    ["an object, as it is: an animated style is known by its identity", { opacity: 1 }],
  ])("hands over a style that is %s", (_, style) => {
    const Box = tw.View("p-2");
    render(<Box style={style} />);
    expect(got.props.style).toBe(style);
    const Plain = tw.View`p-2`;
    render(<Plain style={style} />);
    expect(got.props.style).toBe(style);
  });

  it("hands over a style that is a function of the press", () => {
    const style = ({ pressed }: { pressed: boolean }): ViewStyle => ({
      opacity: pressed ? 0.5 : 1,
    });
    const Row = tw.Pressable("p-2");
    render(<Row style={style} />);
    expect(got.props.style).toBe(style);
  });

  it("styles another component, and one of its own again", () => {
    const Base = (props: { className?: string; title: string }) => {
      got.props = props;
      return null;
    };
    const Styled = tw(Base, "p-2", { variants: { $on: { true: "bg-primary" } } });
    const Wide = tw(Styled)`w-full`;
    render(<Wide $on title="a" />);
    expect(got.props).toMatchObject({ className: "p-2 bg-primary w-full", title: "a" });
    expect(got.props).not.toHaveProperty("$on");
  });

  it("applies withProps under the caller's props", () => {
    const Button = tw
      .Pressable("p-2", { variants: { $size: { sm: "h-8", lg: "h-12" } } })
      .withProps({ accessibilityRole: "button", $size: "sm" });
    render(<Button $size="lg" />);
    expect(got.props).toMatchObject({ accessibilityRole: "button", className: "p-2 h-12" });
  });

  it("gives a part the variant of its root", () => {
    const Card = tw.View("p-2", {
      root: true,
      variants: { $tone: { quiet: "bg-muted", loud: "bg-primary" } },
    });
    const Title = tw.Text("text-base", {
      root: Card,
      variants: { $tone: { loud: "text-primary-foreground" } },
    });
    render(
      <Card $tone="loud">
        <Title>a</Title>
      </Card>,
    );
    expect(got.props.className).toBe("text-base text-primary-foreground");
  });

  it("types the component's own props, its ref and its variants", () => {
    const Box = tw.View("p-2", { variants: { $gap: { sm: "gap-1", lg: "gap-4" } } });
    type Props = ComponentProps<typeof Box>;
    expectType<TypeEqual<Props["$gap"], "sm" | "lg" | null | undefined>>(true);
    expectType<TypeEqual<Props["className"], string | undefined>>(true);
    const ref = createRef<HostInstance>();
    render(<Box ref={ref} $gap="sm" onLayout={(e) => e.nativeEvent.layout.width} />);
    // @ts-expect-error: not one of the values
    expectType(<Box $gap="xl" />);
    const Curried = tw(Box)("p-2", { variants: { $wide: "w-full" } });
    expectType<TypeEqual<ComponentProps<typeof Curried>["$wide"], boolean | null | undefined>>(
      true,
    );
    expectType<TypeEqual<ComponentProps<typeof Curried>["$gap"], Props["$gap"]>>(true);
    // @ts-expect-error: a View has no `href`
    expectType(<Box href="/" />);
  });

  it("keeps each branch of a component's props", () => {
    type MarkProps = { kind: "icon"; icon: string } | { kind: "text"; text: string };
    const Mark = tw((_: MarkProps) => null)`p-2`;
    expectType(<Mark kind="icon" icon="star" className="p-4" />);
    // @ts-expect-error: an icon has no `text`
    expectType(<Mark kind="icon" text="star" />);
    // @ts-expect-error: an icon needs its `icon`
    expectType(<Mark kind="icon" />);
  });

  it("chains withProps on a template, and ends the chain on a variant config", () => {
    const Template = tw.View`p-2`.withProps({ accessible: true }).withProps({ testID: "box" });
    render(<Template />);
    expect(got.props).toMatchObject({ accessible: true, testID: "box" });
    const Config = tw.View("p-2").withProps({ accessible: true });
    expectType<TypeEqual<"withProps" extends keyof typeof Config ? true : false, false>>(true);
    expect("withProps" in Config).toBe(false);
  });
});
