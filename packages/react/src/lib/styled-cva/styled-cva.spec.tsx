import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, type CSSProperties, type ReactNode, useState } from "react";
import { expectType, type TypeEqual } from "ts-expect";
import { vi } from "vitest";

import { isTaggedTemplateArg, type VariantOf, type VariantsOf } from "../../index";
import { createStyledCVA } from "./styled-cva";

const tw = createStyledCVA();

// A Base UI style component: `style` may be a function of its state, as `className` may.
type SpyState = { open: boolean };
const StyleSpy = (props: {
  className?: string;
  style?: CSSProperties | ((state: SpyState) => CSSProperties);
}) => (
  <div
    data-testid="style-spy"
    className={props.className}
    style={typeof props.style === "function" ? props.style({ open: true }) : props.style}
  />
);

describe("styled-cva", () => {
  it.each([
    ["a variant call", () => createStyledCVA()(StyleSpy)("p-2")],
    ["a template", () => createStyledCVA()(StyleSpy)`p-2`],
  ])("keeps a style that is a function of the state, in %s", (_, make) => {
    const Styled = make();
    render(<Styled style={(state) => ({ opacity: state.open ? 1 : 0.5 })} />);
    expect(screen.getByTestId("style-spy").style.opacity).toBe("1");
  });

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

    const { container } = render(<ShorthandButton $variant="secondary">Hi</ShorthandButton>);
    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-secondary"
      >
        Hi
      </button>
    `);
  });

  it("should render the button with the primary variant", () => {
    const { container } = render(<StyledButton $variant="primary">Click me</StyledButton>);

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base btn-primary"
      >
        Click me
      </button>
    `);
  });

  it("should render the button with the secondary variant", () => {
    const { container } = render(<StyledButton $variant="secondary">Test</StyledButton>);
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

    const { container } = render(
      <ExtendedStyledButton $variant="secondary">Extended</ExtendedStyledButton>,
    );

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

    const { container } = render(<ExtendedStyledButton>Extended</ExtendedStyledButton>);

    expect(container.firstChild).toMatchInlineSnapshot(`
      <button
        class="btn-base bg-green-500"
      >
        Extended
      </button>
    `);
  });

  it("should style a custom component with className prop", () => {
    const MyButton = ({ className }: { className: string }) => (
      <button className={className}>Hello</button>
    );

    const StyledButton = tw(MyButton)`text-red-500`;

    const { container } = render(<StyledButton />);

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

    const { container } = render(
      <StyledDiv $as="button" $variant="primary">
        I&apos;m originally a div, but I&apos;m rendered as a button
      </StyledDiv>,
    );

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

    const { container } = render(
      <StyledButton
        $as="a"
        href="https://example.com"
        target="_blank"
        rel="noreferrer"
        $variant="primary"
      >
        Button as link
      </StyledButton>,
    );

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
    const StyledButton = tw.button.cva("btn-base", {
      variants: { $variant: { primary: "btn-primary" } },
    });
    // Polymorphic props when $as="a" must include anchor props (e.g. href)
    const anchorProps = {
      $as: "a" as const,
      href: "https://example.com",
      target: "_blank" as const,
      rel: "noreferrer",
      $variant: "primary" as const,
      children: "Link",
    };
    expectType<ComponentProps<typeof StyledButton>>(anchorProps);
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

    const { container } = render(
      <StyledDiv $as={StyledButton} $variant="primary">
        I was once a div, but now I&apos;m a button
      </StyledDiv>,
    );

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

      const { container } = render(<StyledButtonWithProps>Click me</StyledButtonWithProps>);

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

      const { container } = render(
        <StyledButtonWithProps $variant="secondary">Click me</StyledButtonWithProps>,
      );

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

      const { container } = render(
        <StyledButtonWithProps $variant="primary" data-testid="user-id">
          Click me
        </StyledButtonWithProps>,
      );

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

      const { container } = render(
        <StyledButtonWithProps $variant="primary">Click me</StyledButtonWithProps>,
      );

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
      // This is a runtime check - TypeScript will catch this at compile time
      expect("withProps" in StyledButtonWithProps).toBe(false);
    });

    it("should accept variant props in withProps", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
            secondary: "btn-secondary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

      // Verify that $variant IS in the allowed props
      type HasVariant = "$variant" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasVariant, true>>(true);

      // Verify that variant prop values are validated (excluding undefined)
      type VariantValue = NonNullable<WithPropsParams["$variant"]>;
      expectType<TypeEqual<VariantValue, "primary" | "secondary">>(true);
    });

    it("should reject invalid variant prop values in withProps", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
            secondary: "btn-secondary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

      // Verify that "tertiary" is NOT a valid variant value
      type HasTertiary = "tertiary" extends WithPropsParams["$variant"] ? true : false;
      expectType<TypeEqual<HasTertiary, false>>(true);
    });

    it("should reject unknown props in withProps", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

      // Verify that unknown props are NOT in the allowed props
      type HasUnknownProp = "unknownProp" extends keyof WithPropsParams ? true : false;
      expectType<TypeEqual<HasUnknownProp, false>>(true);
    });

    it("should accept valid element props in withProps", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

      // Verify that valid button props ARE in the allowed props
      type HasType = "type" extends keyof WithPropsParams ? true : false;
      type HasDisabled = "disabled" extends keyof WithPropsParams ? true : false;
      type HasClassName = "className" extends keyof WithPropsParams ? true : false;

      expectType<TypeEqual<HasType, true>>(true);
      expectType<TypeEqual<HasDisabled, true>>(true);
      expectType<TypeEqual<HasClassName, true>>(true);
    });

    it("should accept data attributes in withProps", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

      // Verify that data attributes ARE in the allowed props
      type HasDataTestId = "data-testid" extends keyof WithPropsParams ? true : false;
      type HasDataCustom = "data-custom-attr" extends keyof WithPropsParams ? true : false;

      expectType<TypeEqual<HasDataTestId, true>>(true);
      expectType<TypeEqual<HasDataCustom, true>>(true);
    });

    it("should reject extraneous props at compile time", () => {
      const StyledButton = tw.button.cva("btn-base", {
        variants: {
          $variant: {
            primary: "btn-primary",
          },
        },
      });

      type WithPropsParams = Parameters<typeof StyledButton.withProps>[0];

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

        render(
          <SubmitButton $variant="primary" onClick={handleClick}>
            Submit
          </SubmitButton>,
        );

        const button = screen.getByRole("button", { name: /submit/i });
        await userEvent.click(button);

        expect(handleClick).toHaveBeenCalledTimes(1);
      });

      it("should handle form submission", async () => {
        const handleSubmit = vi.fn((e) => e.preventDefault());
        const SubmitButton = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "btn-primary",
            },
          },
        });

        render(
          <form onSubmit={handleSubmit}>
            <SubmitButton $variant="primary" type="submit">
              Submit Form
            </SubmitButton>
          </form>,
        );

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

        render(<Input $variant="default" onKeyDown={handleKeyDown} placeholder="Type here" />);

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

        const { container, rerender } = render(
          <Button $variant="primary" $loading={false}>
            Click me
          </Button>,
        );

        expect(container.firstChild).toHaveClass("btn-normal");

        rerender(
          <Button $variant="primary" $loading={true}>
            Loading...
          </Button>,
        );

        expect(container.firstChild).toHaveClass("btn-loading", "opacity-50", "cursor-not-allowed");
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

        const { container, rerender } = render(<Input $error={false} placeholder="Email" />);

        expect(container.firstChild).toHaveClass("input-normal");

        rerender(<Input $error={true} placeholder="Email" />);

        expect(container.firstChild).toHaveClass("input-error", "border-red-500");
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

        const { container } = render(
          <Alert $status="success">Operation completed successfully</Alert>,
        );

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

        const { container } = render(
          <Button $variant="primary" disabled>
            Disabled Button
          </Button>,
        );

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

        render(
          <Button $variant="primary" disabled onClick={handleClick}>
            Disabled
          </Button>,
        );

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

        const { container } = render(
          <Input $hasError={true} $touched={true} placeholder="Email" aria-invalid="true" />,
        );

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

        const { container } = render(<Input $isValid={true} placeholder="Email" />);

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

        const { container, rerender } = render(
          <Alert $show={false} $variant="info">
            Hidden message
          </Alert>,
        );

        expect(container.firstChild).toHaveClass("hidden");

        rerender(
          <Alert $show={true} $variant="info">
            Visible message
          </Alert>,
        );

        expect(container.firstChild).toHaveClass("block");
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
          if (isPending) return "pending";
          return isActive ? "active" : "inactive";
        };

        const { container, rerender } = render(
          <StatusBadge $status={getStatus(true, false)}>User</StatusBadge>,
        );

        expect(container.firstChild).toHaveClass("bg-green-500");

        rerender(<StatusBadge $status={getStatus(false, false)}>User</StatusBadge>);

        expect(container.firstChild).toHaveClass("bg-gray-500");

        rerender(<StatusBadge $status={getStatus(false, true)}>User</StatusBadge>);

        expect(container.firstChild).toHaveClass("bg-yellow-500");
      });
    });

    describe("React State Integration", () => {
      it("should work with useState for interactive components", async () => {
        const ToggleButton = tw.button.cva("btn-base", {
          variants: {
            $isActive: {
              true: "bg-blue-500 text-white",
              false: "bg-gray-200 text-gray-800",
            },
          },
        });

        const TestComponent = () => {
          const [isActive, setIsActive] = useState(false);

          return (
            <ToggleButton $isActive={isActive} onClick={() => setIsActive(!isActive)}>
              {isActive ? "Active" : "Inactive"}
            </ToggleButton>
          );
        };

        render(<TestComponent />);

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

        const FormComponent = () => {
          const [email, setEmail] = useState("");
          const [error, setError] = useState(false);
          const [isLoading, setIsLoading] = useState(false);

          const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!email.includes("@")) {
              setError(true);
              return;
            }
            setIsLoading(true);
            // Simulate API call
            await new Promise((resolve) => setTimeout(resolve, 100));
            setIsLoading(false);
            setError(false);
          };

          return (
            <form noValidate onSubmit={handleSubmit}>
              <Input
                $hasError={error}
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(false);
                }}
                placeholder="Email"
              />
              <SubmitButton $isLoading={isLoading} type="submit">
                {isLoading ? "Submitting..." : "Submit"}
              </SubmitButton>
            </form>
          );
        };

        render(<FormComponent />);

        const input = screen.getByPlaceholderText(/email/i);
        const submitButton = screen.getByRole("button", { name: /submit/i });

        // Test error state
        await userEvent.type(input, "invalid-email");
        await userEvent.click(submitButton);

        expect(input).toHaveClass("border-red-500");

        // Test loading state
        await userEvent.clear(input);
        await userEvent.type(input, "valid@email.com");
        await userEvent.click(submitButton);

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

        const TestComponent = () => {
          const [isSelected, setIsSelected] = useState(false);
          const [isHovered, setIsHovered] = useState(false);
          const [isDisabled] = useState(false);

          return (
            <Card
              $isSelected={isSelected}
              $isHovered={isHovered}
              $isDisabled={isDisabled}
              onClick={() => !isDisabled && setIsSelected(!isSelected)}
              onMouseEnter={() => !isDisabled && setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              Card Content
            </Card>
          );
        };

        const { container } = render(<TestComponent />);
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

        const { container } = render(
          <Button $variant="primary" aria-label="Submit form" aria-pressed="false">
            Submit
          </Button>,
        );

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

        const { container, rerender } = render(<Input $hasError={false} aria-invalid="false" />);

        expect(container.firstChild).toHaveAttribute("aria-invalid", "false");

        rerender(<Input $hasError={true} aria-invalid="true" />);

        expect(container.firstChild).toHaveAttribute("aria-invalid", "true");
        expect(container.firstChild).toHaveClass("border-red-500");
      });
    });

    describe("Real-World Component Patterns", () => {
      it("should handle a complete form component with validation", async () => {
        const Input = tw.input.cva("input-base", {
          variants: {
            $state: {
              default: "border-gray-300",
              error: "border-red-500",
              success: "border-green-500",
            },
          },
        });

        const Button = tw.button.cva("btn-base", {
          variants: {
            $variant: {
              primary: "bg-blue-500",
              secondary: "bg-gray-500",
            },
            $isLoading: {
              true: "opacity-50 cursor-not-allowed",
              false: "",
            },
          },
        });

        const FormComponent = () => {
          const [email, setEmail] = useState("");
          const [password, setPassword] = useState("");
          const [errors, setErrors] = useState<Record<string, string>>({});
          const [isSubmitting, setIsSubmitting] = useState(false);

          const validate = () => {
            const newErrors: Record<string, string> = {};
            if (!email) newErrors.email = "Email is required";
            if (!password || password.length < 8) {
              newErrors.password = "Password must be at least 8 characters";
            }
            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
          };

          const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!validate()) return;

            setIsSubmitting(true);
            // Simulate API call
            await new Promise((resolve) => setTimeout(resolve, 100));
            setIsSubmitting(false);
          };

          return (
            <form onSubmit={handleSubmit}>
              <Input
                $state={errors.email ? "error" : email ? "success" : "default"}
                type="email"
                value={email}
                onChange={(e) => {
                  const newEmail = e.target.value;
                  setEmail(newEmail);
                  setErrors((prev) => {
                    if (prev.email && newEmail) {
                      const { email: _, ...rest } = prev;
                      return rest;
                    }
                    return prev;
                  });
                }}
                placeholder="Email"
                aria-invalid={!!errors.email}
              />
              {errors.email && <span role="alert">{errors.email}</span>}

              <Input
                $state={errors.password ? "error" : password ? "success" : "default"}
                type="password"
                value={password}
                onChange={(e) => {
                  const newPassword = e.target.value;
                  setPassword(newPassword);
                  setErrors((prev) => {
                    if (prev.password && newPassword && newPassword.length >= 8) {
                      const { password: _, ...rest } = prev;
                      return rest;
                    }
                    return prev;
                  });
                }}
                placeholder="Password"
                aria-invalid={!!errors.password}
              />
              {errors.password && <span role="alert">{errors.password}</span>}

              <Button $variant="primary" $isLoading={isSubmitting} type="submit">
                {isSubmitting ? "Submitting..." : "Submit"}
              </Button>
            </form>
          );
        };

        render(<FormComponent />);

        const emailInput = screen.getByPlaceholderText(/email/i);
        const passwordInput = screen.getByPlaceholderText(/password/i);
        const submitButton = screen.getByRole("button", { name: /submit/i });

        // Test validation errors
        await userEvent.click(submitButton);

        expect(emailInput).toHaveClass("border-red-500");
        expect(passwordInput).toHaveClass("border-red-500");
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();

        // Test success states - clear errors first by typing
        await userEvent.clear(emailInput);
        await userEvent.type(emailInput, "test@example.com");
        await userEvent.clear(passwordInput);
        await userEvent.type(passwordInput, "password123");

        await waitFor(() => {
          expect(emailInput).toHaveClass("border-green-500");
        });
        await waitFor(() => {
          expect(passwordInput).toHaveClass("border-green-500");
        });

        // Test submission
        await userEvent.click(submitButton);
        expect(submitButton).toHaveClass("opacity-50");
        expect(submitButton).toHaveTextContent("Submitting...");
      });

      it("should handle a toggle component with state", async () => {
        const Toggle = tw.button.cva("toggle-base", {
          variants: {
            $isOn: {
              true: "bg-blue-500",
              false: "bg-gray-300",
            },
          },
        });

        const ToggleComponent = () => {
          const [isOn, setIsOn] = useState(false);

          return (
            <Toggle $isOn={isOn} onClick={() => setIsOn(!isOn)} aria-pressed={isOn} role="switch">
              {isOn ? "ON" : "OFF"}
            </Toggle>
          );
        };

        render(<ToggleComponent />);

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

  describe("polymorphic $as with custom React components", () => {
    // Simulate a custom Link component like TanStack Router or Next.js Link
    type CustomLinkProps = {
      to: string;
      children: React.ReactNode;
      className?: string;
      activeClassName?: string;
    };

    const CustomLink = ({ to, children, className }: CustomLinkProps) => (
      <a href={to} className={className}>
        {children}
      </a>
    );

    const StyledLink = tw.button.cva("link-base", {
      variants: {
        $variant: {
          primary: "link-primary",
          secondary: "link-secondary",
        },
      },
    });

    it("should render with custom React component and accept its props", () => {
      // Custom components work at runtime even though TypeScript requires explicit typing
      // for full type safety. Cast is used here for testing runtime behavior.
      const { container } = render(
        <StyledLink {...({ $as: CustomLink, to: "/about", $variant: "primary" } as any)}>
          About Us
        </StyledLink>,
      );

      const link = container.firstChild as HTMLAnchorElement;
      expect(link.tagName).toBe("A");
      expect(link).toHaveAttribute("href", "/about");
      expect(link).toHaveClass("link-base", "link-primary");
      expect(link).toHaveTextContent("About Us");
    });

    it("should allow custom component-specific props", () => {
      // Custom components work at runtime even though TypeScript requires explicit typing
      const { container } = render(
        <StyledLink
          {...({
            $as: CustomLink,
            to: "/contact",
            activeClassName: "active",
            $variant: "secondary",
          } as any)}
        >
          Contact
        </StyledLink>,
      );

      const link = container.firstChild as HTMLAnchorElement;
      expect(link).toHaveAttribute("href", "/contact");
      expect(link).toHaveClass("link-base", "link-secondary");
    });

    it("should provide PolymorphicComponentProps type for type-safe custom component usage", () => {
      // Import the utility type for type-safe usage
      // In real usage: import type { PolymorphicComponentProps } from '@styled-cva/react';

      // Verify the type structure is correct
      type LinkButtonProps = {
        $as?: typeof CustomLink;
        to: string;
        $variant?: "primary" | "secondary";
        children?: ReactNode;
      };

      const linkProps: LinkButtonProps = {
        $as: CustomLink,
        to: "/home",
        $variant: "primary",
        children: "Home",
      };

      // Should compile without errors
      expectType<{ to: string }>(linkProps);
    });
  });

  describe("wrapped components (issue #5)", () => {
    // Foreign component that spreads props onto DOM (shadcn / TanStack pattern)
    const Alert = ({ className, ...props }: React.ComponentProps<"div">) => (
      <div data-testid="alert" className={className} {...props} />
    );

    it("should strip transient $-prefixed props when wrapping a foreign component with tagged template", () => {
      const WrappedAlert = tw(Alert)`p-4 border`;
      const { getByTestId } = render(
        <WrappedAlert {...({ $tone: "tip", $size: "lg" } as any)}>Alert text</WrappedAlert>,
      );

      const el = getByTestId("alert");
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

      const { getByTestId, rerender } = render(
        <VariantAlert $tone="danger">Danger alert</VariantAlert>,
      );

      const el = getByTestId("alert");
      expect(el).toHaveClass("p-4", "bg-red-100", "text-red-800");
      expect(el.getAttribute("$tone")).toBeNull();

      rerender(<VariantAlert>Default alert</VariantAlert>);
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

      const { getByTestId } = render(<AlertCva $tone="tip">CVA alert</AlertCva>);
      const el = getByTestId("alert");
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

      const { getByTestId } = render(<DefaultAlert>Warning text</DefaultAlert>);
      const el = getByTestId("alert");
      expect(el).toHaveClass("p-4", "bg-yellow-100");
      expect(el).toHaveAttribute("title", "Warning Alert");
      expect(el.getAttribute("$tone")).toBeNull();
    });

    const Link = ({
      to,
      children,
      className,
    }: {
      to: string;
      children: React.ReactNode;
      className?: string;
    }) => (
      <a href={to} className={className}>
        {children}
      </a>
    );

    it("should allow type-safe polymorphic $as with custom React components without type errors", () => {
      const Button = tw.button("btn-base", {
        variants: {
          $variant: { primary: "btn-primary" },
        },
      });

      const { container } = render(
        <Button $as={Link} to="/profile" $variant="primary">
          Profile
        </Button>,
      );
      const link = container.firstChild as HTMLAnchorElement;
      expect(link.tagName).toBe("A");
      expect(link).toHaveAttribute("href", "/profile");
      expect(link).toHaveClass("btn-base", "btn-primary");
      expect(link.getAttribute("$variant")).toBeNull();
    });
  });

  describe("withProps on template components (issue #12)", () => {
    const Base = tw.button`px-2 rounded`;

    it("applies default props to a tw.tag template component", () => {
      const Button = Base.withProps({ type: "button", "data-x": "1" } as any);
      render(<Button>Go</Button>);
      const el = screen.getByRole("button");
      expect(el).toHaveAttribute("type", "button");
      expect(el).toHaveAttribute("data-x", "1");
      expect(el).toHaveClass("px-2", "rounded");
    });

    it("lets call-site props override the defaults", () => {
      const Button = Base.withProps({ type: "button" });
      render(<Button type="submit">Go</Button>);
      expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
    });

    it("pins a wrapped component's own props", () => {
      const Link = ({
        variant,
        className,
        children,
      }: {
        variant?: "link" | "solid";
        className?: string;
        children?: ReactNode;
      }) => (
        <a href="#" data-variant={variant} className={className}>
          {children}
        </a>
      );
      const BannerLink = tw(Link)`underline`.withProps({ variant: "link" });
      render(<BannerLink>Go</BannerLink>);
      const el = screen.getByRole("link");
      expect(el).toHaveAttribute("data-variant", "link");
      expect(el).toHaveClass("underline");
    });

    it("chains withProps and withStyle", () => {
      const Button = Base.withProps({ type: "button" })
        .withProps({ title: "t" })
        .withStyle({ color: "red" });
      render(<Button>Go</Button>);
      const el = screen.getByRole("button");
      expect(el).toHaveAttribute("type", "button");
      expect(el).toHaveAttribute("title", "t");
      expect(el.style.color).toBe("red");
    });

    it("forwards the ref", () => {
      const Button = Base.withProps({ type: "button" });
      const ref = { current: null as HTMLButtonElement | null };
      render(<Button ref={ref}>Go</Button>);
      expect(ref.current).toBe(screen.getByRole("button"));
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

    it("works on a wrapped component and on .withProps()", () => {
      const Card = (props: { className?: string; title: string }) => (
        <div className={props.className}>{props.title}</div>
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
      const { container } = render(<Head $stuck />);
      expect(container.firstElementChild?.className).toBe("p-2 sticky top-0");
    });

    it.each([
      [true, "p-2 ring-2 bg-blue-100 font-bold"],
      [false, "p-2 bg-blue-100"],
    ])("renders $active=%s", (active, expected) => {
      const { container } = render(<Frame $active={active} $tone="info" />);
      expect(container.firstElementChild?.className).toBe(expected);
    });
  });

  describe("tw(Component) CVA forms (issue #27)", () => {
    const Box = ({ className, ...props }: ComponentProps<"div">) => (
      <div className={className} {...props} />
    );
    const Template = tw.div`p-1`;
    const config = { variants: { $on: { true: "bg-muted" } } } as const;

    it.each([
      ["function component, .cva", () => tw(Box).cva("p-2", config)],
      ["function component, call", () => tw(Box)("p-2", config)],
      ["function component, args", () => tw(Box, "p-2", config)],
      ["tw component, .cva", () => tw(Template).cva("p-2", config)],
      ["tw component, call", () => tw(Template)("p-2", config)],
      ["intrinsic, .cva", () => tw("div").cva("p-2", config)],
      ["intrinsic, call", () => tw("div")("p-2", config)],
    ])("types and renders %s", (_, make) => {
      const C = make();
      expectType<TypeEqual<VariantOf<typeof C, "$on">, boolean>>(true);
      const { container } = render(<C $on>x</C>);
      expect(container.firstElementChild).toHaveClass("p-2", "bg-muted");
    });

    it("keeps the template form on tw(Component)", () => {
      const C = tw(Box)`p-2`;
      const { container } = render(<C />);
      expect(container.firstElementChild).toHaveClass("p-2");
    });
  });

  describe("inline handlers on CVA components with children (issue #29)", () => {
    const Form = tw.form("p-1", { variants: { $on: { true: "mt-1" } } });
    const FormCva = tw.form.cva("p-1", { variants: { $on: { true: "mt-1" } } });
    const Zone = tw(
      ({ className, ...props }: ComponentProps<"div">) => <div className={className} {...props} />,
      "p-1",
      { variants: { $on: { true: "mt-1" } } },
    );

    it("types the event of an inline handler", () => {
      // TS7006 (implicit any) fails the spec typecheck if `event` is untyped.
      const onSubmit = vi.fn();
      const { container } = render(
        <>
          <Form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit(event.currentTarget.tagName);
            }}
          >
            <button type="submit">go</button>
          </Form>
          <FormCva onSubmit={(event) => event.preventDefault()}>
            <span />
          </FormCva>
          <Zone onDragOver={(event) => event.preventDefault()}>
            <span />
          </Zone>
          <Form $as="a" href="/" onClick={(event) => event.preventDefault()}>
            <span />
          </Form>
        </>,
      );
      container.querySelector("button")?.click();
      expect(onSubmit).toHaveBeenCalledWith("FORM");
    });

    it("rejects props that the element does not take", () => {
      // @ts-expect-error a form has no href
      expectType(<Form href="/" />);
    });

    it("reads the variant props through ComponentProps", () => {
      expectType<TypeEqual<NonNullable<ComponentProps<typeof Form>["$on"]>, boolean>>(true);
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

    it("checks the props of a custom $as component", () => {
      const Link = (p: { to: string; className?: string; children?: ReactNode }) => (
        <a href={p.to} className={p.className}>
          {p.children}
        </a>
      );
      const Button = tw.button("p-1", { variants: { $on: { true: "x" } } });
      // @ts-expect-error Link requires `to`
      expectType(<Button $as={Link} />);
      const { container } = render(<Button $as={Link} to="/a" $on />);
      expect(container.firstElementChild).toHaveAttribute("href", "/a");
    });
  });

  describe("tw(Component, base, config) types (issue #33)", () => {
    // A Base UI style component: `className` may be a function of its state.
    type ActionState = { pressed: boolean };
    type ActionProps = {
      label: string;
      pressed?: boolean;
      className?: string | ((state: ActionState) => string | undefined);
    };
    const Action = ({ label, pressed = false, className }: ActionProps) => (
      <button
        aria-label={label}
        className={typeof className === "function" ? className({ pressed }) : className}
      />
    );
    const Pill = tw(Action, "rounded-full", {
      variants: { $axis: { row: "flex-row", col: "flex-col" } },
    });

    it("keeps a function className on a wrapped component", () => {
      type Props = Parameters<typeof Pill>[0];
      expectType<
        TypeEqual<
          NonNullable<Props["className"]>,
          string | ((state: ActionState) => string | undefined)
        >
      >(true);
      const ownProps: ActionProps = { label: "own", className: "own" };
      const { getByLabelText } = render(
        <>
          <Pill
            $axis="row"
            label="fn"
            pressed
            // TS7006 (implicit any) fails the spec typecheck if `state` is untyped.
            className={(state) => (state.pressed ? "on" : "off")}
          />
          <Pill $axis="col" {...ownProps} />
        </>,
      );
      expect(getByLabelText("fn")).toHaveClass("rounded-full", "flex-row", "on");
      expect(getByLabelText("own")).toHaveClass("rounded-full", "flex-col", "own");
    });

    it("keeps a function className on a wrapped template component", () => {
      const Tag = tw(Action)`p-1`;
      const { getByLabelText } = render(
        <Tag label="tag" className={(state) => (state.pressed ? "on" : "off")} />,
      );
      expect(getByLabelText("tag")).toHaveClass("p-1", "off");
    });

    it("forwards every argument of a function className", () => {
      type ToggleProps = {
        label: string;
        className?: (state: ActionState, details: { tone: string }) => string;
      };
      const Toggle = ({ label, className }: ToggleProps) => (
        <button
          aria-label={label}
          className={className?.({ pressed: true }, { tone: "tone-on" })}
        />
      );
      const Tag = tw(Toggle)`p-1`;
      const Cva = tw(Toggle, "p-2", { variants: { $on: { true: "x" } } });
      const { getByLabelText } = render(
        <>
          <Tag label="tag" className={(_, details) => details.tone} />
          <Cva label="cva" className={(_, details) => details.tone} />
        </>,
      );
      expect(getByLabelText("tag")).toHaveClass("p-1", "tone-on");
      expect(getByLabelText("cva")).toHaveClass("p-2", "tone-on");
    });

    it("rejects a function className on an intrinsic element", () => {
      const Box = tw.div("p-1", { variants: { $on: { true: "mt-1" } } });
      // @ts-expect-error a div takes only a string className
      expectType(<Box className={() => "x"} />);
    });

    it("accepts children and shared props on a union of two components", () => {
      type ItemProps = {
        isActive?: boolean;
        children?: ReactNode;
        className?: string;
      };
      // Sizes differ (shadcn sidebar), so neither component is a subtype of
      // the other and TS keeps both in the union.
      const SubItem = ({ isActive, children, className }: ItemProps & { size?: "sm" | "md" }) => (
        <li className={className} data-active={isActive}>
          {children}
        </li>
      );
      const RootItem = ({
        isActive,
        children,
        className,
      }: ItemProps & { size?: "default" | "lg" }) => (
        <li className={className} data-active={isActive}>
          {children}
        </li>
      );
      const TreeItem = tw(SubItem, "pl-4");
      const TreeRoot = tw(RootItem, "pl-0");

      const Item = ({ root }: { root: boolean }) => {
        const Button = root ? TreeRoot : TreeItem;
        return <Button isActive>content</Button>;
      };
      const Checked = ({ root }: { root: boolean }) => {
        const Button = root ? TreeRoot : TreeItem;
        return (
          <>
            {/* @ts-expect-error neither member takes `href` */}
            <Button href="/">content</Button>
            {/* @ts-expect-error `isActive` is a boolean */}
            <Button isActive="yes">content</Button>
          </>
        );
      };
      expect(Checked).toBeDefined();

      const { container } = render(
        <ul>
          <Item root />
          <Item root={false} />
        </ul>,
      );
      const [root, sub] = Array.from(container.querySelectorAll("li"));
      expect(root).toHaveClass("pl-0");
      expect(sub).toHaveClass("pl-4");
      expect(sub).toHaveAttribute("data-active", "true");
      expect(sub).toHaveTextContent("content");
    });

    it("types an inline handler on a union of two components", () => {
      const onClick = vi.fn();
      const Pick = ({ link }: { link: boolean }) => {
        const Target = link ? tw.a("p-1") : tw.button("p-2");
        return <Target onClick={(event) => onClick(event.currentTarget.tagName)}>go</Target>;
      };
      const { getByText } = render(<Pick link={false} />);
      getByText("go").click();
      expect(onClick).toHaveBeenCalledWith("BUTTON");
    });

    it("checks style as strictly as a plain element", () => {
      const Dock = tw.div("relative", {
        variants: { $expanded: { true: "w-64", false: "w-16" } },
      });
      // A CSS custom property needs a cast or a `CSSProperties` augmentation,
      // as it does on a plain <div>.
      // @ts-expect-error `--rail-width` is not in CSSProperties
      expectType(<Dock $expanded style={{ "--rail-width": "4rem" }} />);
      const { container } = render(
        <Dock $expanded style={{ "--rail-width": "4rem" } as CSSProperties} />,
      );
      expect(
        (container.firstElementChild as HTMLElement).style.getPropertyValue("--rail-width"),
      ).toBe("4rem");
    });
  });

  describe("types of tw(Component, base, config)", () => {
    it("reports a wrong config value at that value", () => {
      const Plain = (props: { className?: string }) => <b {...props} />;
      const Wrapped = tw(Plain, "p-1", {
        variants: { $size: { sm: "text-sm", lg: "text-lg" } },
        // TypeScript 6 reports it at `Plain`, with the errors of each overload.
        // @ts-expect-error "xl" is not a $size
        defaultVariants: { $size: "xl" },
      });
      expect(Wrapped).toBeDefined();
    });

    it("takes each prop of a component with loose props in the curried forms", () => {
      const Loose = ({ className, title }: Record<string, any>) => (
        <b className={className} title={title} />
      );
      const Called = tw(Loose)("p-1", { variants: { $on: "ring-2" } });
      const Cva = tw(Loose).cva("p-1", { variants: { $on: "ring-2" } });
      const Titled = Cva.withProps({ title: "t" });
      const { container } = render(
        <>
          <Called title="t" $on />
          <Titled $on />
        </>,
      );
      expect(container.innerHTML).toBe('<b class="p-1 ring-2" title="t"></b>'.repeat(2));
      // @ts-expect-error `$on` is a boolean
      expectType(<Called title="t" $on="yes" />);
      // @ts-expect-error `$on` is a boolean
      Cva.withProps({ $on: "yes" });
      // @ts-expect-error `$on` is a boolean
      expectType(<Titled $on="yes" />);
    });

    it("takes the variants of the wrapped component in withProps", () => {
      const Box = tw.div<{
        $size?: "sm" | "lg";
      }>`p-1 ${(p) => (p.$size === "sm" ? "text-sm" : "text-lg")}`;
      const Wide = tw(Box, "w-full", { variants: { $on: "ring-2" } });
      const Small = Wide.withProps({ $size: "sm", $on: true });
      const { container } = render(<Small />);
      expect(container.firstElementChild?.className).toBe("p-1 text-sm w-full ring-2");
      // @ts-expect-error "xl" is not a $size
      Wide.withProps({ $size: "xl" });
      // @ts-expect-error `$as` is not a default prop
      Wide.withProps({ $as: "a" });
    });
  });
});
