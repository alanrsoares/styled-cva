/// <reference types="vitest/globals" />
import { render, screen, waitFor } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { type Component, createSignal, type JSX, type ValidComponent } from "solid-js";
import { expectType, type TypeEqual } from "ts-expect";
import { vi } from "vitest";

import {
  type AnyTailwindComponent,
  isTaggedTemplateArg,
  type TailwindComponentInnerProps,
  type VariantOf,
  type VariantsOf,
} from "../../index";
import { createStyledCVA } from "./styled-cva";

const tw = createStyledCVA();

// Helper to get component props type
type ComponentProps<T extends Component<any>> = T extends Component<infer P> ? P : never;

describe("styled-cva", () => {
  it("re-exports isTaggedTemplateArg from the package entry", () => {
    const tag = ((strings: TemplateStringsArray) => strings)`x`;
    expect(isTaggedTemplateArg(tag)).toBe(true);
    expect(isTaggedTemplateArg("x")).toBe(false);
  });

  const StyledButton = tw.button.cva("btn-base", {
    variants: {
      // variant keys starting with $ will not be sent to the DOM,
      // this avoids extraneous props warning
      $variant: {
        primary: "btn-primary",
        secondary: "btn-secondary",
      },
    },
  });

  it("should derive a union type from the variant prop", () => {
    type StyledButtonProps = ComponentProps<typeof StyledButton>;
    type VariantProp = NonNullable<StyledButtonProps["$variant"]>;

    expectType<TypeEqual<"primary" | "secondary", VariantProp>>(true);
    expectType<TypeEqual<string, VariantProp>>(false);
  });

  it("accepts intrinsic CVA shorthand tw.button(...args) as equivalent to tw.button.cva(...args)", () => {
    const ShorthandButton = tw.button("btn-base", {
      variants: {
        $variant: {
          primary: "btn-primary",
          secondary: "btn-secondary",
        },
      },
    });

    expectType<
      TypeEqual<ComponentProps<typeof StyledButton>, ComponentProps<typeof ShorthandButton>>
    >(true);

    const { container } = render(() => <ShorthandButton $variant="secondary">Hi</ShorthandButton>);
    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-secondary"
      >
        Hi
      </button>
    `);
  });

  it("should preserve $variant union at the JSX call site (not widen to string)", () => {
    // Regression: previously, the second TailwindComponent generic in
    // CVAWithPropsReturn used `Record<string, never>` / `Record<string, unknown>`,
    // which added an index signature and widened keyof inside TailwindPropHelper —
    // making `$variant` infer as `string` when hovering JSX attributes.
    type JsxProps = Parameters<typeof StyledButton>[0];
    type V = NonNullable<JsxProps extends { $variant?: infer X } ? X : never>;
    expectType<TypeEqual<"primary" | "secondary", V>>(true);
    expectType<TypeEqual<string, V>>(false);
  });

  it("should render the button with the primary variant", () => {
    const { container } = render(() => <StyledButton $variant="primary">Click me</StyledButton>);

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-primary"
      >
        Click me
      </button>
    `);
  });

  it("should render the button with the secondary variant", () => {
    const { container } = render(() => <StyledButton $variant="secondary">Test</StyledButton>);
    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-secondary"
      >
        Test
      </button>
    `);
  });

  it("should extend the component", () => {
    const ExtendedStyledButton = tw(StyledButton)`bg-green-500`;

    const { container } = render(() => (
      <ExtendedStyledButton $variant="secondary">Extended</ExtendedStyledButton>
    ));

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-secondary bg-green-500"
      >
        Extended
      </button>
    `);
  });

  it("should extend the component with additional variant", () => {
    const ExtendedStyledButton = tw(StyledButton)`bg-green-500`;

    const { container } = render(() => <ExtendedStyledButton>Extended</ExtendedStyledButton>);

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base bg-green-500"
      >
        Extended
      </button>
    `);
  });

  it("should style a custom component with class prop", () => {
    const MyButton: Component<{ class: string }> = (props) => (
      <button class={props.class}>Hello</button>
    );

    const StyledMyButton = tw(MyButton)`text-red-500`;

    const { container } = render(() => <StyledMyButton />);

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="text-red-500"
      >
        Hello
      </button>
    `);
  });

  it("should render a different jsx element using $as prop", () => {
    const StyledDiv = tw.div.cva("div-base", {
      variants: {
        $variant: {
          primary: "div-primary",
          secondary: "div-secondary",
        },
      },
    });

    const { container } = render(() => (
      <StyledDiv $as="button" $variant="primary">
        I'm originally a div, but I'm rendered as a button
      </StyledDiv>
    ));

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="div-base div-primary"
      >
        I'm originally a div, but I'm rendered as a button
      </button>
    `);
  });

  it('should forward anchor props (e.g. href) when using $as="a"', () => {
    const StyledButton = tw.button.cva("btn-base", {
      variants: {
        $variant: {
          primary: "btn-primary",
          secondary: "btn-secondary",
        },
      },
    });

    const { container } = render(() => (
      <StyledButton
        $as="a"
        href="https://example.com"
        target="_blank"
        rel="noreferrer"
        $variant="primary"
      >
        Button as link
      </StyledButton>
    ));

    const anchor = container.querySelector("a");
    expect(anchor).not.toBeNull();
    expect(anchor).toHaveAttribute("href", "https://example.com");
    expect(anchor).toHaveAttribute("target", "_blank");
    expect(anchor).toHaveAttribute("rel", "noreferrer");
    expect(container.firstChild).toMatchInlineSnapshot(`
      <a
        class="btn-base btn-primary"
        href="https://example.com"
        rel="noreferrer"
        target="_blank"
      >
        Button as link
      </a>
    `);
  });

  it('should accept polymorphic anchor props (href) when $as="a" at type level', () => {
    const PolymorphicButton = tw.button.cva("btn-base", {
      variants: { $variant: { primary: "btn-primary" } },
    });
    // Polymorphic props when $as="a" must include anchor props (e.g. href)
    type PolymorphicButtonProps = ComponentProps<typeof PolymorphicButton>;
    const anchorProps = {
      $as: "a" as const,
      href: "https://example.com",
      target: "_blank" as const,
      rel: "noreferrer",
      $variant: "primary" as const,
      children: "Link",
    };
    expectType<PolymorphicButtonProps>(anchorProps);
  });

  it("should render a different component using $as prop", () => {
    const StyledDiv = tw.div.cva("div-base", {
      variants: {
        $variant: {
          primary: "div-primary",
          secondary: "div-secondary",
        },
      },
    });

    const { container } = render(() => (
      <StyledDiv $as={StyledButton} $variant="primary">
        I was once a div, but now I'm a button
      </StyledDiv>
    ));

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base div-base div-primary"
      >
        I was once a div, but now I'm a button
      </button>
    `);
  });

  describe("withProps", () => {
    it("should apply default props to the component", () => {
      const StyledButtonWithProps = tw.button
        .cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        })
        .withProps({
          "data-some-prop": "some-value",
          $variant: "secondary",
        });

      const { container } = render(() => <StyledButtonWithProps>Click me</StyledButtonWithProps>);

      expect(container.firstChild).toMatchInlineSnapshot(`
        <button
          class="btn-base btn-secondary"
          data-some-prop="some-value"
        >
          Click me
        </button>
      `);
    });

    it("should allow variant props to be overridden by user props", () => {
      const StyledButtonWithProps = tw.button
        .cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        })
        .withProps({
          $variant: "primary",
        });

      const { container } = render(() => (
        <StyledButtonWithProps $variant="secondary">Click me</StyledButtonWithProps>
      ));

      // User prop should override default
      expect(container.firstChild).toMatchInlineSnapshot(`
        <button
          class="btn-base btn-secondary"
        >
          Click me
        </button>
      `);
    });

    it("should allow user props to override default props", () => {
      const StyledButtonWithProps = tw.button
        .cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        })
        .withProps({
          "data-testid": "default-id",
          "data-some-prop": "default-value",
        });

      const { container } = render(() => (
        <StyledButtonWithProps $variant="primary" data-testid="user-id">
          Click me
        </StyledButtonWithProps>
      ));

      const button = container.firstChild as HTMLElement;
      expect(button.getAttribute("data-testid")).toBe("user-id");
      expect(button.getAttribute("data-some-prop")).toBe("default-value");
    });

    it("should work with multiple default props", () => {
      const StyledButtonWithProps = tw.button
        .cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
            },
          },
        })
        .withProps({
          "data-prop1": "value1",
          "data-prop2": "value2",
          type: "button" as const,
        });

      const { container } = render(() => (
        <StyledButtonWithProps $variant="primary">Click me</StyledButtonWithProps>
      ));

      const button = container.firstChild as HTMLElement;
      expect(button.getAttribute("data-prop1")).toBe("value1");
      expect(button.getAttribute("data-prop2")).toBe("value2");
      expect(button.getAttribute("type")).toBe("button");
    });

    it("should not have withProps method on the returned component", () => {
      const StyledButtonWithProps = tw.button
        .cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
            },
          },
        })
        .withProps({
          "data-some-prop": "some-value",
        });

      // Verify that withProps is not available on the returned component
      expect("withProps" in StyledButtonWithProps).toBe(false);
    });

    it("should accept variant props in withProps", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
            secondary: "btn-secondary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that $variant IS in the allowed props
      type HasVariant = "$variant" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasVariant, true>>(true);

      // Verify that variant prop values are validated (excluding undefined)
      type VariantValue = NonNullable<WithPropsParams["$variant"]>;
      expectType<TypeEqual<VariantValue, "primary" | "secondary">>(true);
    });

    it("should reject invalid variant prop values in withProps", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
            secondary: "btn-secondary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that "tertiary" is NOT a valid variant value
      type HasTertiary = "tertiary" extends WithPropsParams["$variant"] ? true : false;
      expectType<TypeEqual<HasTertiary, false>>(true);
    });

    it("should reject unknown props in withProps", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that unknown props are NOT in the allowed props
      type HasUnknownProp = "unknownProp" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasUnknownProp, false>>(true);
    });

    it("should accept valid element props in withProps", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that valid button props ARE in the allowed props
      type HasType = "type" extends keyof WithPropsParams ? true : false;
      type HasDisabled = "disabled" extends keyof WithPropsParams ? true : false;
      type HasClass = "class" extends keyof WithPropsParams ? true : false;

      expectType<TypeEqual<HasType, true>>(true);
      expectType<TypeEqual<HasDisabled, true>>(true);
      expectType<TypeEqual<HasClass, true>>(true);
    });

    it("should accept data attributes in withProps", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that data attributes ARE in the allowed props
      type HasDataTestId = "data-testid" extends keyof WithPropsParams ? true : false;
      type HasDataCustom = "data-custom-attr" extends keyof WithPropsParams ? true : false;

      expectType<TypeEqual<HasDataTestId, true>>(true);
      expectType<TypeEqual<HasDataCustom, true>>(true);
    });

    it("should reject extraneous props at compile time", () => {
      const TestStyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof TestStyledButton.withProps>[0];

      // Verify that extraneous props are NOT in the allowed props
      type HasFasdas = "fasdas" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasFasdas, false>>(true);

      // Verify that other unknown props are also excluded
      type HasUnknown = "completelyUnknownProp" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasUnknown, false>>(true);
    });
  });

  describe("User Interactions and Business Logic", () => {
    describe("Event Handlers", () => {
      it("should handle click events", async () => {
        const handleClick = vi.fn();
        const SubmitButton = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        });

        render(() => (
          <SubmitButton $variant="primary" onClick={handleClick}>
            Submit
          </SubmitButton>
        ));

        const button = screen.getByRole("button", { name: /submit/i });
        await userEvent.click(button);

        expect(handleClick).toHaveBeenCalledTimes(1);
      });

      it("should handle form submission", async () => {
        const handleSubmit = vi.fn((e: Event) => e.preventDefault());
        const SubmitButton = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
            },
          },
        });

        render(() => (
          <form onSubmit={handleSubmit}>
            <SubmitButton $variant="primary" type="submit">
              Submit Form
            </SubmitButton>
          </form>
        ));

        const button = screen.getByRole("button", { name: /submit form/i });
        await userEvent.click(button);

        expect(handleSubmit).toHaveBeenCalledTimes(1);
      });

      it("should handle keyboard events", async () => {
        const handleKeyDown = vi.fn();
        const Input = tw.input.cva("input-base", {
          variants: {
            $variant: {
              default: "input-default",
              error: "input-error",
            },
          },
        });

        render(() => (
          <Input $variant="default" onKeyDown={handleKeyDown} placeholder="Type here" />
        ));

        const input = screen.getByPlaceholderText(/type here/i);
        await userEvent.type(input, "test{Enter}");

        expect(handleKeyDown).toHaveBeenCalled();
      });
    });

    describe("State-Driven Styling", () => {
      it("should apply loading state styles", () => {
        const Button = tw.button.cva("btn-base", {
          variants: {
            $loading: {
              true: "btn-loading opacity-50 cursor-not-allowed",
              false: "btn-normal",
            },
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        });

        const { container, unmount } = render(() => (
          <Button $variant="primary" $loading={false}>
            Click me
          </Button>
        ));

        expect(container.firstChild).toHaveClass("btn-normal");
        unmount();

        const { container: container2 } = render(() => (
          <Button $variant="primary" $loading={true}>
            Loading...
          </Button>
        ));

        expect(container2.firstChild).toHaveClass(
          "btn-loading",
          "opacity-50",
          "cursor-not-allowed",
        );
      });

      it("should apply error state styles", () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $error: {
              true: "input-error border-red-500",
              false: "input-normal border-gray-300",
            },
          },
        });

        const { container, unmount } = render(() => <Input $error={false} placeholder="Email" />);

        expect(container.firstChild).toHaveClass("input-normal");
        unmount();

        const { container: container2 } = render(() => <Input $error={true} placeholder="Email" />);

        expect(container2.firstChild).toHaveClass("input-error", "border-red-500");
      });

      it("should apply success state styles", () => {
        const Alert = tw.div.cva("alert-base", {
          variants: {
            $status: {
              success: "alert-success bg-green-100 text-green-800",
              error: "alert-error bg-red-100 text-red-800",
              info: "alert-info bg-blue-100 text-blue-800",
            },
          },
        });

        const { container } = render(() => (
          <Alert $status="success">Operation completed successfully</Alert>
        ));

        expect(container.firstChild).toHaveClass("alert-success", "bg-green-100", "text-green-800");
      });

      it("should apply disabled state styles", () => {
        const Button = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        });

        const { container } = render(() => (
          <Button $variant="primary" disabled>
            Disabled Button
          </Button>
        ));

        const button = container.firstChild as HTMLButtonElement;
        expect(button).toBeDisabled();
        expect(button).toHaveClass("btn-base", "btn-primary");
      });

      it("should prevent interaction when disabled", async () => {
        const handleClick = vi.fn();
        const Button = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
            },
          },
        });

        render(() => (
          <Button $variant="primary" disabled onClick={handleClick}>
            Disabled
          </Button>
        ));

        const button = screen.getByRole("button", { name: /disabled/i });
        await userEvent.click(button);

        expect(handleClick).not.toHaveBeenCalled();
      });
    });

    describe("Form Validation", () => {
      it("should show validation error state", () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $hasError: {
              true: "border-red-500 focus:ring-red-500",
              false: "border-gray-300 focus:ring-blue-500",
            },
            $touched: {
              true: "",
              false: "",
            },
          },
          compoundVariants: [
            {
              $hasError: true,
              $touched: true,
              class: "ring-2 ring-red-500",
            },
          ],
        });

        const { container } = render(() => (
          <Input $hasError={true} $touched={true} placeholder="Email" aria-invalid="true" />
        ));

        const input = container.firstChild as HTMLInputElement;
        expect(input).toHaveClass("border-red-500", "ring-2", "ring-red-500");
        expect(input).toHaveAttribute("aria-invalid", "true");
      });

      it("should show validation success state", () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $isValid: {
              true: "border-green-500",
              false: "border-gray-300",
            },
          },
        });

        const { container } = render(() => <Input $isValid={true} placeholder="Email" />);

        expect(container.firstChild).toHaveClass("border-green-500");
      });
    });

    describe("Conditional Rendering", () => {
      it("should conditionally render based on props", () => {
        const Alert = tw.div.cva("alert-base", {
          variants: {
            $show: {
              true: "block",
              false: "hidden",
            },
            $variant: {
              info: "bg-blue-100",
              warning: "bg-yellow-100",
            },
          },
        });

        const { container, unmount } = render(() => (
          <Alert $show={false} $variant="info">
            Hidden message
          </Alert>
        ));

        expect(container.firstChild).toHaveClass("hidden");
        unmount();

        const { container: container2 } = render(() => (
          <Alert $show={true} $variant="info">
            Visible message
          </Alert>
        ));

        expect(container2.firstChild).toHaveClass("block");
      });

      it("should change variant based on business logic", () => {
        const StatusBadge = tw.span.cva("badge-base", {
          variants: {
            $status: {
              active: "bg-green-500 text-white",
              inactive: "bg-gray-500 text-white",
              pending: "bg-yellow-500 text-white",
            },
          },
        });

        // Simulate business logic: determine status from data
        const getStatus = (isActive: boolean, isPending: boolean) => {
          if (isPending) return "pending" as const;
          return isActive ? ("active" as const) : ("inactive" as const);
        };

        const { container, unmount } = render(() => (
          <StatusBadge $status={getStatus(true, false)}>User</StatusBadge>
        ));

        expect(container.firstChild).toHaveClass("bg-green-500");
        unmount();

        const { container: container2, unmount: unmount2 } = render(() => (
          <StatusBadge $status={getStatus(false, false)}>User</StatusBadge>
        ));

        expect(container2.firstChild).toHaveClass("bg-gray-500");
        unmount2();

        const { container: container3 } = render(() => (
          <StatusBadge $status={getStatus(false, true)}>User</StatusBadge>
        ));

        expect(container3.firstChild).toHaveClass("bg-yellow-500");
      });
    });

    describe("Solid State Integration", () => {
      it("should work with createSignal for interactive components", async () => {
        const ToggleButton = tw.button.cva("btn-base", {
          variants: {
            $isActive: {
              true: "bg-blue-500 text-white",
              false: "bg-gray-200 text-gray-800",
            },
          },
        });

        const TestComponent: Component = () => {
          const [isActive, setIsActive] = createSignal(false);

          return (
            <ToggleButton $isActive={isActive()} onClick={() => setIsActive(!isActive())}>
              {isActive() ? "Active" : "Inactive"}
            </ToggleButton>
          );
        };

        render(() => <TestComponent />);

        const button = screen.getByRole("button");
        expect(button).toHaveClass("bg-gray-200");
        expect(button).toHaveTextContent("Inactive");

        await userEvent.click(button);

        expect(button).toHaveClass("bg-blue-500");
        expect(button).toHaveTextContent("Active");
      });

      it("should work with form state management", async () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $hasError: {
              true: "border-red-500",
              false: "border-gray-300",
            },
          },
        });

        const SubmitButton = tw.button.cva("btn-base", {
          variants: {
            $isLoading: {
              true: "opacity-50 cursor-not-allowed",
              false: "",
            },
          },
        });

        const FormComponent: Component = () => {
          const [error, setError] = createSignal(false);
          const [isLoading, setIsLoading] = createSignal(false);

          return (
            <div>
              <Input $hasError={error()} placeholder="Email" />
              <SubmitButton $isLoading={isLoading()}>
                {isLoading() ? "Submitting..." : "Submit"}
              </SubmitButton>
              <button data-testid="trigger-error" onClick={() => setError(true)}>
                Trigger Error
              </button>
              <button data-testid="trigger-loading" onClick={() => setIsLoading(true)}>
                Trigger Loading
              </button>
            </div>
          );
        };

        render(() => <FormComponent />);

        const input = screen.getByPlaceholderText(/email/i);
        const submitButton = screen.getByRole("button", { name: /submit/i });

        // Initial state
        expect(input).toHaveClass("border-gray-300");

        // Test error state
        await userEvent.click(screen.getByTestId("trigger-error"));
        expect(input).toHaveClass("border-red-500");

        // Test loading state
        await userEvent.click(screen.getByTestId("trigger-loading"));
        expect(submitButton).toHaveClass("opacity-50");
        expect(submitButton).toHaveTextContent("Submitting...");
      });

      it("should handle multiple state changes", async () => {
        const Card = tw.div.cva("card-base", {
          variants: {
            $isSelected: {
              true: "ring-2 ring-blue-500",
              false: "",
            },
            $isHovered: {
              true: "shadow-lg",
              false: "shadow-md",
            },
            $isDisabled: {
              true: "opacity-50 pointer-events-none",
              false: "",
            },
          },
        });

        const TestComponent: Component = () => {
          const [isSelected, setIsSelected] = createSignal(false);
          const [isHovered, setIsHovered] = createSignal(false);
          const [isDisabled] = createSignal(false);

          return (
            <Card
              $isSelected={isSelected()}
              $isHovered={isHovered()}
              $isDisabled={isDisabled()}
              onClick={() => !isDisabled() && setIsSelected(!isSelected())}
              onMouseEnter={() => !isDisabled() && setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              Card Content
            </Card>
          );
        };

        const { container } = render(() => <TestComponent />);
        const card = container.firstChild as HTMLElement;

        // Initial state
        expect(card).toHaveClass("shadow-md");
        expect(card).not.toHaveClass("ring-2");

        // Simulate hover
        await userEvent.hover(card);
        await waitFor(() => {
          expect(card).toHaveClass("shadow-lg");
        });

        // Simulate click
        await userEvent.click(card);
        await waitFor(() => {
          expect(card).toHaveClass("ring-2", "ring-blue-500");
        });
      });
    });

    describe("Accessibility", () => {
      it("should maintain accessibility attributes", () => {
        const Button = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
              secondary: "btn-secondary",
            },
          },
        });

        const { container } = render(() => (
          <Button $variant="primary" aria-label="Submit form" aria-pressed="false">
            Submit
          </Button>
        ));

        const button = container.firstChild as HTMLButtonElement;
        expect(button).toHaveAttribute("aria-label", "Submit form");
        expect(button).toHaveAttribute("aria-pressed", "false");
      });

      it("should handle aria-invalid for form validation", () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $hasError: {
              true: "border-red-500",
              false: "border-gray-300",
            },
          },
        });

        const { container, unmount } = render(() => (
          <Input $hasError={false} aria-invalid="false" />
        ));

        expect(container.firstChild).toHaveAttribute("aria-invalid", "false");
        unmount();

        const { container: container2 } = render(() => (
          <Input $hasError={true} aria-invalid="true" />
        ));

        expect(container2.firstChild).toHaveAttribute("aria-invalid", "true");
        expect(container2.firstChild).toHaveClass("border-red-500");
      });
    });

    describe("Real-World Component Patterns", () => {
      it("should handle a toggle component with state", async () => {
        const Toggle = tw.button.cva("toggle-base", {
          variants: {
            $isOn: {
              true: "bg-blue-500",
              false: "bg-gray-300",
            },
          },
        });

        const ToggleComponent: Component = () => {
          const [isOn, setIsOn] = createSignal(false);

          return (
            <Toggle
              $isOn={isOn()}
              onClick={() => setIsOn(!isOn())}
              aria-pressed={isOn()}
              role="switch"
            >
              {isOn() ? "ON" : "OFF"}
            </Toggle>
          );
        };

        render(() => <ToggleComponent />);

        const toggle = screen.getByRole("switch");
        expect(toggle).toHaveClass("bg-gray-300");
        expect(toggle).toHaveTextContent("OFF");
        expect(toggle).toHaveAttribute("aria-pressed", "false");

        await userEvent.click(toggle);

        expect(toggle).toHaveClass("bg-blue-500");
        expect(toggle).toHaveTextContent("ON");
        expect(toggle).toHaveAttribute("aria-pressed", "true");
      });
    });
  });

  describe("wrapped components (issue #5)", () => {
    const Alert: Component<JSX.HTMLAttributes<HTMLDivElement>> = (props) => (
      <div data-testid="alert" {...props} />
    );

    it("should strip transient $-prefixed props when wrapping a foreign component with tagged template", () => {
      const WrappedAlert = tw(Alert)`p-4 border`;
      render(() => (
        <WrappedAlert {...({ $tone: "tip", $size: "lg" } as any)}>Alert text</WrappedAlert>
      ));

      const el = screen.getByTestId("alert");
      expect(el).toHaveClass("p-4", "border");
      expect(el.getAttribute("$tone")).toBeNull();
      expect(el.getAttribute("$size")).toBeNull();
    });

    it("should support (base, config) variant shorthand on wrapped foreign components", () => {
      const VariantAlert = tw(Alert)("p-4", {
        variants: {
          $tone: {
            tip: "bg-green-100 text-green-800",
            danger: "bg-red-100 text-red-800",
          },
        },
        defaultVariants: {
          $tone: "tip",
        },
      });

      type Props = ComponentProps<typeof VariantAlert>;
      expectType<TypeEqual<"tip" | "danger" | null | undefined, Props["$tone"]>>(true);

      const [tone, setTone] = createSignal<"tip" | "danger">("danger");
      render(() => <VariantAlert $tone={tone()}>Alert message</VariantAlert>);

      const el = screen.getByTestId("alert");
      expect(el).toHaveClass("p-4", "bg-red-100", "text-red-800");
      expect(el.getAttribute("$tone")).toBeNull();

      setTone("tip");
      expect(el).toHaveClass("p-4", "bg-green-100", "text-green-800");
      expect(el.getAttribute("$tone")).toBeNull();
    });

    it("should support .cva() on wrapped foreign components", () => {
      const AlertCva = tw(Alert).cva("p-4", {
        variants: {
          $tone: {
            tip: "bg-green-100",
          },
        },
      });

      render(() => <AlertCva $tone="tip">CVA alert</AlertCva>);
      const el = screen.getByTestId("alert");
      expect(el).toHaveClass("p-4", "bg-green-100");
      expect(el.getAttribute("$tone")).toBeNull();
    });

    it("should support withProps on wrapped foreign components with variants", () => {
      const DefaultAlert = tw(Alert)("p-4", {
        variants: {
          $tone: {
            tip: "bg-green-100",
            warn: "bg-yellow-100",
          },
        },
      }).withProps({
        $tone: "warn",
        title: "Warning Alert",
      });

      render(() => <DefaultAlert>Warning text</DefaultAlert>);
      const el = screen.getByTestId("alert");
      expect(el).toHaveClass("p-4", "bg-yellow-100");
      expect(el).toHaveAttribute("title", "Warning Alert");
      expect(el.getAttribute("$tone")).toBeNull();
    });
  });

  describe("withProps on template components (issue #12)", () => {
    const Base = tw.button`px-2 rounded`;

    it("applies default props to a tw.tag template component", () => {
      const Button = Base.withProps({ type: "button", "data-x": "1" } as any);
      render(() => <Button>Go</Button>);
      const el = screen.getByRole("button");
      expect(el).toHaveAttribute("type", "button");
      expect(el).toHaveAttribute("data-x", "1");
      expect(el).toHaveClass("px-2", "rounded");
    });

    it("lets call-site props override the defaults", () => {
      const Button = Base.withProps({ type: "button" });
      render(() => <Button type="submit">Go</Button>);
      expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
    });

    it("pins a wrapped component's own props", () => {
      const Link: Component<{
        variant?: "link" | "solid";
        class?: string;
        children?: JSX.Element;
      }> = (props) => (
        <a href="#" data-variant={props.variant} class={props.class}>
          {props.children}
        </a>
      );
      const BannerLink = tw(Link)`underline`.withProps({ variant: "link" });
      render(() => <BannerLink>Go</BannerLink>);
      const el = screen.getByText("Go");
      expect(el).toHaveAttribute("data-variant", "link");
      expect(el).toHaveClass("underline");
    });

    it("keeps a style string, with and without withStyle", () => {
      const style = "opacity: 0.5";
      const Plain = tw.button`p-2`;
      const Styled = Plain.withStyle({ color: "red" });
      const { container } = render(() => (
        <>
          <Plain style={style} />
          <Styled style={style} />
        </>
      ));
      const [plain, styled] = container.querySelectorAll("button");
      expect(plain?.style.opacity).toBe("0.5");
      expect(styled?.style.opacity).toBe("0.5");
      expect(styled?.style.color).toBe("red");
    });

    it("leaves an undefined style out of a style string", () => {
      const style = "opacity: 0.5";
      const Styled = tw.button`p-2`.withStyle({ "--accent": undefined, "z-index": 0 });
      const { container } = render(() => <Styled style={style} />);
      const el = container.querySelector("button");
      expect(el?.style.getPropertyValue("--accent")).toBe("");
      expect(el?.style.zIndex).toBe("0");
    });

    it("chains withProps and withStyle", () => {
      const Button = Base.withProps({ type: "button" })
        .withProps({ title: "t" })
        .withStyle({ color: "red" });
      render(() => <Button>Go</Button>);
      const el = screen.getByRole("button");
      expect(el).toHaveAttribute("type", "button");
      expect(el).toHaveAttribute("title", "t");
      expect(el.style.color).toBe("red");
    });

    it("forwards the ref", () => {
      const Button = Base.withProps({ type: "button" });
      // The Solid compiler assigns `ref` through the `ref={ref}` binding.
      let ref: HTMLButtonElement | undefined;
      render(() => <Button ref={ref}>Go</Button>);
      expect(ref).toBe(screen.getByRole("button"));
    });

    it("types the defaults from the component props", () => {
      type Params = Parameters<typeof Base.withProps>[0];
      expectType<Params>({ type: "button", disabled: true });
      // @ts-expect-error unknown prop
      expectType<Params>({ notAProp: 1 });
      // @ts-expect-error wrong value type
      expectType<Params>({ disabled: "yes" });
    });
  });
  describe("VariantOf and VariantsOf (issue #17)", () => {
    const Callout = tw.div("p-2", {
      variants: {
        $tone: { info: "bg-blue-100", tip: "bg-green-100" },
        $active: { true: "ring-2", false: "" },
      },
    });

    it("gives the values of one variant without null or undefined", () => {
      expectType<TypeEqual<VariantOf<typeof Callout, "$tone">, "info" | "tip">>(true);
    });

    it("gives boolean for a boolean variant", () => {
      expectType<TypeEqual<VariantOf<typeof Callout, "$active">, boolean>>(true);
    });

    it("gives all variant props, without $as", () => {
      type All = VariantsOf<typeof Callout>;
      expectType<TypeEqual<keyof All, "$tone" | "$active">>(true);
      expectType<All>({ $tone: "tip" });
      // @ts-expect-error unknown variant value
      expectType<All>({ $tone: "nope" });
    });

    // On TS 7 these were `never`: `P` and `O` came from different signatures.
    it("keeps the variants of a component that is wrapped two times", () => {
      const Card: Component<{ class?: string; title: string }> = (props) => (
        <div class={props.class}>{props.title}</div>
      );
      const Panel = tw(Card, "p-2", {
        variants: { $size: { sm: "p-1", lg: "p-4" } },
      });
      const Outer = tw(Panel, "m-3", {
        variants: { $tone: { info: "bg-blue-100", tip: "bg-green-100" } },
      });
      const Template = tw(Panel)<{ $open: boolean }>`p-3`;
      expectType<TypeEqual<VariantOf<typeof Outer, "$size">, "sm" | "lg">>(true);
      expectType<TypeEqual<VariantOf<typeof Outer, "$tone">, "info" | "tip">>(true);
      expectType<TypeEqual<VariantOf<typeof Template, "$size">, "sm" | "lg">>(true);
      expectType<TypeEqual<VariantOf<typeof Template, "$open">, boolean>>(true);

      const { container } = render(() => <Outer title="x" $size="lg" $tone="info" />);
      expect(container.firstElementChild?.className).toBe("p-4 m-3 bg-blue-100");
    });

    it("works on a wrapped component and on .withProps()", () => {
      const Card: Component<{ class?: string; title: string }> = (props) => (
        <div class={props.class}>{props.title}</div>
      );
      const Panel = tw(Card, "p-2", {
        variants: { $size: { sm: "p-1", lg: "p-4" } },
      });
      expectType<TypeEqual<VariantOf<typeof Panel, "$size">, "sm" | "lg">>(true);
      const Info = Callout.withProps({ $tone: "info" });
      expectType<TypeEqual<VariantOf<typeof Info, "$tone">, "info" | "tip">>(true);
    });

    it("gives the $ props of a template component", () => {
      const Item = tw.li<{ $selected?: boolean }>`p-2 ${(p) => (p.$selected ? "font-bold" : "")}`;
      expectType<TypeEqual<VariantOf<typeof Item, "$selected">, boolean>>(true);
    });

    it("rejects an unknown variant key", () => {
      // @ts-expect-error "$size" is not a variant of Callout
      type Bad = VariantOf<typeof Callout, "$size">;
      expectType<Bad | undefined>(undefined);
    });
  });
  describe("boolean variant shorthand (issue #18)", () => {
    const Frame = tw.div("p-2", {
      variants: {
        $active: "ring-2",
        $tone: { info: "bg-blue-100", tip: "bg-green-100" },
      },
      compoundVariants: [{ $active: true, $tone: "info", class: "font-bold" }],
    });

    it("types the shorthand as a boolean variant", () => {
      expectType<TypeEqual<VariantOf<typeof Frame, "$active">, boolean>>(true);
      type Props = Parameters<typeof Frame.withProps>[0];
      expectType<Props>({ $active: true });
      // @ts-expect-error the shorthand takes a boolean, not a string
      expectType<Props>({ $active: "ring-2" });
    });

    it("types and renders an array shorthand", () => {
      const Head = tw.header("p-2", {
        variants: { $stuck: ["sticky", { "top-0": true }] },
      });
      expectType<TypeEqual<VariantOf<typeof Head, "$stuck">, boolean>>(true);
      const { container } = render(() => <Head $stuck />);
      expect(container.firstElementChild?.className).toBe("p-2 sticky top-0");
    });

    it.each([
      [true, "p-2 ring-2 bg-blue-100 font-bold"],
      [false, "p-2 bg-blue-100"],
    ])("renders $active=%s", (active, expected) => {
      const { container } = render(() => <Frame $active={active} $tone="info" />);
      expect(container.firstElementChild?.className).toBe(expected);
    });
  });

  describe("tw(C) keeps the template overloads first", () => {
    it("types a tagged template as a template component", () => {
      const T = tw("button")<{ $tone: "a" | "b" }>`p-2`;
      expectType<TypeEqual<VariantOf<typeof T, "$tone">, "a" | "b">>(true);
      const S = tw("button")<{ $tone: "a" | "b" }>`p-2`.withStyle((p) => ({
        color: p.$tone === "a" ? "red" : "blue",
      }));
      expect(S).toBeDefined();
    });
  });

  // The JSX in these tests is for the typecheck, so most of it does not run.
  describe("types of a component with variants", () => {
    const config = { variants: { $size: { sm: "text-sm", lg: "text-lg" } } };
    const Card: Component<{ title: string; class?: string }> = (props) => (
      <div class={props.class}>{props.title}</div>
    );
    const Link: Component<{ to: string; class?: string; children?: JSX.Element }> = (props) => (
      <a href={props.to} class={props.class}>
        {props.children}
      </a>
    );
    const Button = tw.button("p-1", config);
    const Panel = tw(Card, "p-1", config);

    it("rejects a wrong variant value at the JSX call site", () => {
      const Cva = tw.button.cva("p-1", config);
      const Called = tw(Card)("p-1", config);
      const CalledCva = tw(Card).cva("p-1", config);
      const Outer = tw(Panel, "p-2", { variants: { $on: "ring-2" } });
      const View = () => (
        <>
          <Button $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Cva $size="xl" />
          <Panel title="t" $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Panel title="t" $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Called title="t" $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <CalledCva title="t" $size="xl" />
          <Outer title="t" $size="sm" $on />
          {/* @ts-expect-error "xl" is not a $size of the wrapped component */}
          <Outer title="t" $size="xl" />
          {/* @ts-expect-error "yes" is not a boolean */}
          <Outer title="t" $on="yes" />
        </>
      );
      expect(View).toBeDefined();
    });

    it("checks the props of the element", () => {
      const View = () => (
        <>
          <Button type="submit" disabled data-x="1" classList={{ a: true }} />
          {/* @ts-expect-error a button has no href */}
          <Button href="/" />
          {/* @ts-expect-error `disabled` is a boolean */}
          <Button disabled="yes" />
          {/* @ts-expect-error Card requires `title` */}
          <Panel $size="sm" />
        </>
      );
      expect(View).toBeDefined();
    });

    it("reads the props through ComponentProps", () => {
      type ButtonProps = ComponentProps<typeof Button>;
      type Element = JSX.IntrinsicElements["button"];
      expectType<TypeEqual<ButtonProps["$size"], "sm" | "lg" | null | undefined>>(true);
      expectType<TypeEqual<ButtonProps["onClick"], Element["onClick"]>>(true);
      expectType<TypeEqual<ButtonProps["ref"], Element["ref"]>>(true);
      expectType<TypeEqual<ComponentProps<typeof Panel>["title"], string>>(true);
      const Forward = (props: ButtonProps) => <Button {...props} $size="sm" />;
      expect(Forward).toBeDefined();
    });

    it("lets an interface extend its props", () => {
      interface IconButtonProps extends ComponentProps<typeof Button> {
        icon: string;
      }
      interface IconPanelProps extends ComponentProps<typeof Panel> {
        icon: string;
      }
      expectType<TypeEqual<IconButtonProps["$size"], "sm" | "lg" | null | undefined>>(true);
      expectType<TypeEqual<IconPanelProps["title"], string>>(true);
      const Forward = (props: IconButtonProps) => <Button {...props}>{props.icon}</Button>;
      expect(Forward).toBeDefined();
    });

    it("switches the element props with $as", () => {
      const View = (props: { as: ValidComponent }) => (
        <>
          <Button $as="a" href="/" target="_blank" $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $as="a" href="/" $size="xl" />
          {/* @ts-expect-error a link has no formAction */}
          <Button $as="a" formAction="/" />
          {/* @ts-expect-error not an element */}
          <Button $as="nope" />
          <Panel $as="a" href="/" $size="sm" />
          <Button $as={props.as} title="t" $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $as={props.as} $size="xl" />
        </>
      );
      expect(View).toBeDefined();
    });

    it("checks the props of a custom $as component", () => {
      const Loose: Component<any> = () => null;
      const View = () => (
        <>
          {/* @ts-expect-error Link requires `to` */}
          <Button $as={Link} />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $as={Link} to="/a" $size="xl" />
          <Button $as={Loose} foo={1} $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $as={Loose} $size="xl" />
          <Button $as={Panel} title="t" />
          {/* @ts-expect-error Panel requires `title` */}
          <Button $as={Panel} />
        </>
      );
      expect(View).toBeDefined();
      const { container } = render(() => <Button $as={Link} to="/a" $size="sm" />);
      expect(container.firstElementChild).toHaveAttribute("href", "/a");
    });

    // An untyped parameter (TS7006) fails the spec typecheck.
    it("types refs and inline handlers", () => {
      const View = () => (
        <>
          <Button ref={(el) => el.disabled} onClick={(event) => event.currentTarget.disabled} />
          <Button $as="a" ref={(el) => el.href} onClick={(event) => event.currentTarget.href} />
          {/* @ts-expect-error a button has no href */}
          <Button ref={(el) => el.href} />
          {/* @ts-expect-error a link has no disabled */}
          <Button $as="a" onClick={(event) => event.currentTarget.disabled} />
        </>
      );
      expect(View).toBeDefined();
    });

    it("takes each prop of a component with loose props", () => {
      const Any: Component<any> = () => null;
      const Indexed: Component<Record<string, any>> = () => null;
      const FromAny = tw(Any)("p-1", config);
      const FromIndexed = tw(Indexed)("p-1", config);
      const Outer = tw(FromAny, "p-2", { variants: { $on: "ring-2" } });
      const View = () => (
        <>
          <FromAny foo={1} $size="sm" />
          <FromIndexed foo={1} $size="sm" />
          <Outer foo={1} $size="sm" $on />
          {/* @ts-expect-error "xl" is not a $size */}
          <FromAny $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <FromIndexed $size="xl" />
          {/* @ts-expect-error "xl" is not a $size of the wrapped component */}
          <Outer $size="xl" />
        </>
      );
      expect(View).toBeDefined();
      expect(FromIndexed.withProps({ title: "t", $size: "sm" })).toBeDefined();
    });

    it("takes each prop of an untyped component", () => {
      const Untyped: any = () => null;
      const Direct = tw(Untyped, "p-1", config);
      const Called = tw(Untyped)("p-1", config);
      const View = () => (
        <>
          <Direct foo={1} $size="sm" />
          <Called foo={1} $size="sm" />
          <Button $as={Untyped} foo={1} $size="sm" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Direct $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Called $size="xl" />
          {/* @ts-expect-error "xl" is not a $size */}
          <Button $as={Untyped} $size="xl" />
        </>
      );
      expect(View).toBeDefined();
    });

    it("is an AnyTailwindComponent", () => {
      expectType<AnyTailwindComponent>(Button);
      expectType<AnyTailwindComponent>(Panel);
      expectType<TypeEqual<TailwindComponentInnerProps<typeof Panel>["title"], string>>(true);
    });
  });

  describe("children are created once", () => {
    const Template: Component<any> = tw.div`m-1`;
    const Interpolated: Component<any> = tw.div`m-1 ${(p: any) => (p.$tone === "a" ? "p-1" : "p-2")}`;
    const Cva: Component<any> = tw.div("m-1", {
      variants: { $tone: { a: "p-1", b: "p-2" } },
    });

    describe.each([
      ["template", Template],
      ["interpolated template", Interpolated],
      ["cva", Cva],
      ["cva with default props", (Cva as any).withProps({ id: "x" })],
    ] as [string, Component<any>][])("%s", (_name, Box) => {
      it("creates a nested child one time", () => {
        let created = 0;
        const Leaf = () => {
          created++;
          return <i />;
        };
        render(() => (
          <Box $tone="a">
            <Box $tone="a">
              <Box $tone="a">
                <Leaf />
              </Box>
            </Box>
          </Box>
        ));
        expect(created).toBe(1);
      });

      it("keeps the child DOM node when a prop changes", () => {
        const [title, setTitle] = createSignal("one");
        const [tone, setTone] = createSignal("a");
        const { container } = render(() => (
          <Box title={title()} $tone={tone()}>
            <input />
          </Box>
        ));
        const input = container.querySelector("input");
        setTitle("two");
        setTone("b");
        expect(container.firstElementChild?.getAttribute("title")).toBe("two");
        expect(container.querySelector("input")).toBe(input);
      });
    });
  });

  it("writes a non-Tailwind class once on a variant component", () => {
    const Box = tw.div("px-2", { variants: { $size: { sm: "text-sm" } } });
    const [name, setName] = createSignal("custom px-4");
    const { container } = render(() => <Box $size="sm" class={name()} />);
    expect(container.firstElementChild?.className).toBe("text-sm custom px-4");
    setName("other");
    expect(container.firstElementChild?.className).toBe("px-2 text-sm other");
  });
});
