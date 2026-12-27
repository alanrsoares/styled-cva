import {
  type ClassValue,
  capitalize,
  cn,
  createTemplateClassResolver,
  cva,
  isTaggedTemplateArg,
  omitTransientProps,
  type VariantProps,
} from "@styled-cva/core";
import {
  createScope,
  type PartSchema,
  type StyledConfig,
  scopeKey,
  scopeWithProps,
} from "@styled-cva/core/scope";
import {
  type ComponentType,
  type CSSProperties,
  type ElementType,
  type ForwardRefExoticComponent,
  forwardRef,
  type JSX,
  type PropsWithoutRef,
  type ReactElement,
  type Ref,
  type RefAttributes,
} from "react";

import domElements from "../../domElements";
import { createVariantsContext, withRoot } from "./root";
import {
  type AnyTailwindComponent,
  type ElementKey,
  isTwElement,
  type TailwindComponent,
  type TailwindComponentAllInnerProps,
  type TailwindComponentInnerOtherProps,
  type TailwindComponentInnerProps,
  type TailwindInterface,
  type TailwindPropHelper,
  type TemplateFunction,
  type WrappedComponentProps,
} from "./types";

const isTw = (c: any): c is AnyTailwindComponent => c[isTwElement] === true;

/**
 * The `style` to hand on. With nothing to add it is the caller's own value: a function of the
 * state (Base UI, a React Native `Pressable`), an array, or an animated style, which React
 * Native knows by its identity.
 */
const mergeStyle = (base: CSSProperties, style: any): any => {
  if (Object.keys(base).length === 0) return style;
  if (typeof style === "function") return (...args: unknown[]) => mergeStyle(base, style(...args));
  return Array.isArray(style) ? [base, ...style] : { ...base, ...style };
};

/**
 * Wraps a template component so `defaultProps` apply unless the call site
 * passes the same prop. The result keeps `withStyle` and `withProps`.
 */
const withDefaultProps = (Component: any, defaultProps: Record<string, unknown>): any => {
  const WithDefaults: any = forwardRef((userProps: any, ref: any) => (
    <Component {...defaultProps} {...userProps} ref={ref} />
  ));
  WithDefaults.displayName = `${Component.displayName}.withProps`;
  WithDefaults[isTwElement] = true;
  WithDefaults[scopeKey] = scopeWithProps(Component, defaultProps);
  WithDefaults.withStyle = (styles: any) =>
    withDefaultProps(Component.withStyle(styles), defaultProps);
  WithDefaults.withProps = (more: Record<string, unknown>) =>
    withDefaultProps(Component, { ...defaultProps, ...more });
  return WithDefaults;
};

const templateFunctionFactory: TailwindInterface = (<C extends ElementType>(Element: C) =>
  (
    template: TemplateStringsArray,
    ...templateElements: ((props: any) => string | undefined | null)[]
  ) => {
    const resolveClassName = createTemplateClassResolver(template, templateElements);
    const TwComponentConstructor = (
      styleArray: (CSSProperties | ((p: any) => CSSProperties))[] = [],
    ) => {
      const TwComponent = forwardRef((baseProps: any, ref: any): JSX.Element => {
        const { $as, style, ...props } = baseProps;

        // set FinalElement based on if Element is a TailwindComponent, $as defaults to Element if undefined
        const FinalElement = isTw(Element) ? Element : ($as ?? Element);

        const withStyles: CSSProperties = styleArray
          ? styleArray.reduce<CSSProperties>(
              (acc, intStyle) =>
                Object.assign(acc, typeof intStyle === "function" ? intStyle(baseProps) : intStyle),
              {} as CSSProperties,
            )
          : {};

        // filter out props that starts with "$" props except when styling a tailwind-styled-component
        const filteredProps = isTw(FinalElement) ? props : omitTransientProps(props);

        const getProps = () => ({ ...props, $as });
        const { className } = props;

        return (
          <FinalElement
            // forward props
            {...filteredProps}
            style={mergeStyle(withStyles, style)}
            // forward ref
            ref={ref}
            // set class names; a function `className` (Base UI) gets the
            // state and any other arguments from the wrapped component, so wrap
            // it, do not call it
            className={
              typeof className === "function"
                ? (...args: unknown[]) => resolveClassName(getProps, className(...args))
                : resolveClassName(getProps, className)
            }
            // forward $as prop when styling a tailwind-styled-component
            {...(isTw(Element) && $as ? { $as } : {})}
          />
        );
      }) as any;
      // symbol identifier for detecting tailwind-styled-components
      TwComponent[isTwElement] = true;
      TwComponent[scopeKey] = (Element as any)[scopeKey];
      // This enables the react tree to show a name in devtools, much better debugging experience Note: Far from perfect, better implementations welcome
      if (typeof Element !== "string") {
        TwComponent.displayName =
          (Element as any).displayName || (Element as any).name || "tw.Component";
      } else {
        TwComponent.displayName = `tw.${Element}`;
      }
      TwComponent.withStyle = (styles: ((p: any) => CSSProperties) | CSSProperties) =>
        TwComponentConstructor(styleArray.concat(styles)) as any;

      TwComponent.withProps = (defaultProps: Record<string, unknown>) =>
        withDefaultProps(TwComponent, defaultProps);

      return TwComponent;
    };
    return TwComponentConstructor();
  }) as any;

type CVA<T = unknown> = typeof cva<T>;

type StyledExtension = {
  $as?: ElementKey | ComponentType<any>;
};

// Type for valid withProps input: element props + data-* attributes + variant props
// This type uses a mapped type to only allow valid keys. A wrapped component
// has its variants in `P`, so drop only `$as`.
type ValidElementProps<P> = {
  [K in keyof P as K extends "$as" ? never : K]?: P[K];
};

// ValidWithProps includes element props, data attributes, and variant props
type ValidWithProps<P, T> = ValidElementProps<P> & {
  [key: `data-${string}`]: string;
} & Partial<VariantProps<ReturnType<CVA<T>>>>;

// Shared CVA component prop shape (element + variants + $as)
type CVAComponentProps<P, T> = P & VariantProps<ReturnType<CVA<T>>> & StyledExtension;

// Cached forward-ref shape so base + withProps return type share one instantiation
type CVAComponent<P, T> = ForwardRefExoticComponent<
  PropsWithoutRef<CVAComponentProps<P, T>> & RefAttributes<HTMLElement>
>;

// Capture all transient ($-prefixed) props from the source component, regardless
// of the variant key name ($variant, $size, $tone, …). This preserves variant
// typing when rendering polymorphically as a custom React component.
type ExtractTransientProps<P> = {
  [K in keyof P as K extends `$${string}` ? K : never]?: P[K];
};

// The CVA component type has a generic call signature, so `infer` on it does
// not give its props. `.withProps()` returns the plain forwardRef type, so infer the
// props from that return type. The last branch is for that `.withProps()` result.
type StyledPropsOf<C> = C extends AnyTailwindComponent
  ? TailwindComponentAllInnerProps<C>
  : C extends {
        withProps: (...args: any[]) => ForwardRefExoticComponent<infer P>;
      }
    ? P
    : C extends ForwardRefExoticComponent<infer P>
      ? P
      : never;

/**
 * The variant props of a styled component: its `$`-prefixed props, without `$as`.
 *
 * @example
 * ```ts
 * const Callout = tw.div("p-2", { variants: { $tone: { info: "…", tip: "…" } } });
 * type CalloutVariants = VariantsOf<typeof Callout>; // { $tone?: "info" | "tip" | null }
 * ```
 */
export type VariantsOf<C, P = StyledPropsOf<C>> = {
  [K in keyof P as K extends "$as" ? never : K extends `$${string}` ? K : never]?: P[K];
};

/**
 * The values of one variant prop, without `null` and `undefined`.
 * A boolean variant (`{ true, false }`) gives `boolean`.
 *
 * @example
 * ```ts
 * type Tone = VariantOf<typeof Callout, "$tone">; // "info" | "tip"
 * ```
 */
export type VariantOf<C, K extends keyof VariantsOf<C>> = NonNullable<VariantsOf<C>[K]>;

// `true` for a root, or the root of a part.
type RootOption = true | ComponentType<any>;

type StyledCVAArgs<P, T, R> = [base?: ClassValue, config?: StyledConfig<P, T, R, VariantsOf<R>>];

type StyledSchema<T, R> = PartSchema<T, R, VariantsOf<R>>;

/**
 * Utility type to create polymorphic props for custom React components.
 * Use this when you need to render a CVA component as a custom React component
 * (e.g., TanStack Router's Link, Next.js Link, etc.)
 *
 * Note: The component will accept custom React components at runtime, but TypeScript
 * requires using this utility type for full type safety with custom component props.
 *
 * @example
 * ```tsx
 * import { Link, type LinkProps } from '@tanstack/react-router';
 * import type { PolymorphicComponentProps } from '@styled-cva/react';
 *
 * const StyledButton = tw.button.cva("btn-base", {
 *   variants: {
 *     $variant: { primary: "btn-primary", secondary: "btn-secondary" }
 *   }
 * });
 *
 * // Option 1: Simple usage (works at runtime, TypeScript may show warnings)
 * <StyledButton $as={Link} to="/about" $variant="primary">Link</StyledButton>
 *
 * // Option 2: Type-safe with explicit typing
 * type StyledLinkProps = PolymorphicComponentProps<
 *   typeof StyledButton,
 *   typeof Link
 * > & LinkProps;
 *
 * const StyledLink = (props: StyledLinkProps) => <StyledButton {...props} />;
 * ```
 */
export type PolymorphicComponentProps<
  Component extends ForwardRefExoticComponent<any>,
  $As extends ComponentType<any>,
> = PropsWithoutRef<
  ($As extends ComponentType<infer P> ? P : never) &
    (Component extends ForwardRefExoticComponent<infer P> ? ExtractTransientProps<P> : object) & {
      $as?: $As;
    }
> &
  RefAttributes<HTMLElement>;

type CVAAs = ElementKey | ComponentType<any> | undefined;

// True when the call renders the component's own element. The checks are not
// on a naked `$As`, so they do not distribute.
// - No `$as`: `$As` is its default, `undefined`.
// - `ComponentProps` and `Parameters` read `$As` at its constraint. To check
//   that result, TS infers `$As` again from it, and drops `undefined` from
//   the optional `$as`. That leaves every tag.
type IsOwnAs<$As> = undefined extends $As ? true : ElementKey extends $As ? true : false;

// The element's own props, for an own-element call.
type CVAOwnProps<P, $As> = IsOwnAs<$As> extends true ? PropsWithoutRef<P> : unknown;

// The props of the `$as` target. This part does not depend on `P` or `T`, so
// two components in a union share one copy of it.
// - Own element: `$as` takes only a tag.
// - A custom component: with no `$as` to infer from, its props are `any`;
//   `never` fails the call instead. A styled target has its own `$as`; drop
//   it, ours wins.
type CVAAsProps<$As> =
  IsOwnAs<$As> extends true
    ? { $as?: Extract<$As, ElementKey> | undefined }
    : $As extends ElementKey
      ? PropsWithoutRef<JSX.IntrinsicElements[$As]> & { $as: $As }
      : $As extends ComponentType<infer AP>
        ? 0 extends 1 & AP
          ? never
          : PropsWithoutRef<AP extends { $as?: unknown } ? Omit<AP, "$as"> : AP> & { $as: $As }
        : never;

// One generic call signature, not overloads (issue #33). TS calls a union of
// components through one signature that takes the props of both. It does
// that only when each member has one signature: with overloads it keeps only
// the signatures that are the same in each member.
// - `$As` comes only from `$as`. `NoInfer` keeps inference out of the rest.
// - Inline handlers (issue #29): TS types the arrow with `$As` at its
//   inferred value, or at its default when there is no `$as`.
// - The tag props hang off one shared, `P`-free type. Two copies of it in a
//   union would make TS cross every tag of one with every tag of the other.
// `Pick` drops forwardRef's own call signature, which accepts any `$as`.
// `D` is the props that the call and `withProps` take. It is `P`, except for a
// component that takes each prop: `PropsWithoutRef` cannot keep both that index
// signature and the values of the variants, so `P` does not have it.
export type ComponentCVAWithPropsReturn<P, T, D = P> = Pick<
  CVAComponent<P, T>,
  keyof CVAComponent<P, T>
> & {
  <$As extends CVAAs = undefined>(
    props: { $as?: $As } & NoInfer<CVAOwnProps<D, $As> & CVAAsProps<$As>> &
      VariantProps<ReturnType<CVA<T>>> &
      RefAttributes<HTMLElement>,
  ): ReactElement;
  /**
   * Sets default props for the component. User-provided props will override these defaults.
   *
   * @param defaultProps - An object containing default props to apply to the component.
   *                       Accepts known element props, data-* attributes, and variant props.
   *                       Variant prop values are validated against the variant definitions.
   * @returns A component with the default props applied
   *
   * @example
   * ```tsx
   * const StyledButton = tw.button.cva("btn-base", {
   *   variants: {
   *     $variant: {
   *       primary: "btn-primary",
   *       secondary: "btn-secondary",
   *     },
   *   },
   * }).withProps({
   *   'data-some-prop': 'some-value',
   *   type: 'button',
   *   $variant: 'primary' // Valid variant value
   * });
   *
   * // The component will have data-some-prop="some-value", type="button", and $variant="primary" by default
   * <StyledButton>Click me</StyledButton>
   * ```
   */
  withProps: <DefaultProps extends ValidWithProps<D, T>>(
    defaultProps: DefaultProps & {
      [K in Exclude<keyof DefaultProps, keyof ValidWithProps<D, T>>]?: never;
    },
  ) => CVAComponent<P, T>;
};

export type CVAWithPropsReturn<K extends ElementKey, T> = ComponentCVAWithPropsReturn<
  JSX.IntrinsicElements[K],
  T
>;

// The CVA forms of `tw(C)`: `(base, config)` and `.cva(base, config)`.
export interface ComponentCVAFunction<in out P extends object, in out O extends object = object> {
  <T, R extends RootOption = true>(
    ...args: StyledCVAArgs<P & O, T, R>
  ): ComponentCVAWithPropsReturn<TailwindPropHelper<P, O>, StyledSchema<T, R>, P & O>;
  cva: <T, R extends RootOption = true>(
    ...args: StyledCVAArgs<P & O, T, R>
  ) => ComponentCVAWithPropsReturn<TailwindPropHelper<P, O>, StyledSchema<T, R>, P & O>;
}

// Template signatures first: a tagged template must not match the CVA call,
// which also accepts a `TemplateStringsArray` as its base. An interface's own
// signatures come before inherited ones, so this is an intersection.
export type ComponentTemplateFunction<
  P extends object,
  O extends object = object,
> = TemplateFunction<P, O> & ComponentCVAFunction<P, O>;

/** Intrinsic CVA: `tw.button(base, config)` — preferred over `.cva(base, config)`. */
type IntrinsicCVAShorthand<K extends ElementKey> = <T, R extends RootOption = true>(
  ...args: StyledCVAArgs<unknown, T, R>
) => CVAWithPropsReturn<K, StyledSchema<T, R>>;

type StyledCVAElements = {
  [K in ElementKey]: TailwindInterface[K] & {
    /**
     * @deprecated Prefer intrinsic CVA shorthand — call `tw.button(base, config)` instead of
     * `tw.button.cva(base, config)` (same types and runtime).
     *
     * @param args - `cva` arguments (`base` classes + config)
     * @returns A styled component with variant props and `.withProps()`
     *
     * @example Shorthand (preferred)
     * ```tsx
     * const StyledButton = tw.button("btn-base", {
     *   variants: {
     *     $variant: { primary: "btn-primary", secondary: "btn-secondary" },
     *   },
     * });
     * ```
     */
    cva: IntrinsicCVAShorthand<K>;
  } & IntrinsicCVAShorthand<K>;
};

export type StyledCVA = StyledCVAElements & {
  <C extends TailwindComponent<any, any>>(
    component: C,
  ): ComponentTemplateFunction<TailwindComponentInnerProps<C>, TailwindComponentInnerOtherProps<C>>;

  <C extends TailwindComponent<any, any>, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<TailwindComponentAllInnerProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<TailwindComponentAllInnerProps<C>, StyledSchema<T, R>>;

  <C extends React.ComponentType<any>>(
    component: C,
  ): ComponentTemplateFunction<WrappedComponentProps<C>>;

  <C extends keyof JSX.IntrinsicElements>(
    component: C,
  ): ComponentTemplateFunction<JSX.IntrinsicElements[C]>;

  <C extends keyof JSX.IntrinsicElements, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<unknown, T, R>
  ): ComponentCVAWithPropsReturn<JSX.IntrinsicElements[C], StyledSchema<T, R>>;

  // Last, because TypeScript 7 reports only the errors of the last overload.
  <C extends React.ComponentType<any>, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<WrappedComponentProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<WrappedComponentProps<C>, StyledSchema<T, R>>;
};

const createCvaImpl =
  (Element: any, key?: string) =>
  (base?: ClassValue, { root, ...config }: any = {}) => {
    const variance = cva(base, config);
    const scope = createScope(Element, root, config, createVariantsContext);

    type Props = VariantProps<typeof variance> & {
      className?: string;
      ref?: Ref<HTMLElement>;
    } & StyledExtension;

    const Styled = forwardRef<HTMLElement, Props>(
      ({ className, $as, style, ...props }: any, ref) => {
        const variantClasses = variance(props);
        const classNames =
          typeof className === "function"
            ? (...args: unknown[]) => cn(variantClasses, className(...args))
            : cn(variantClasses, className);
        const FinalElement = isTw(Element) ? Element : ($as ?? Element);

        return (
          <FinalElement
            {...(isTw(Element) ? props : omitTransientProps(props))}
            style={style}
            ref={ref}
            className={classNames}
            {...(isTw(Element) && $as ? { $as } : {})}
          />
        );
      },
    );

    const displayName =
      key != null
        ? `Styled${capitalize(key)}`
        : typeof Element === "string"
          ? `Styled${capitalize(Element)}`
          : `Styled${(Element as any).displayName || (Element as any).name || "Component"}`;

    Styled.displayName = displayName;
    const WithRef: typeof Styled = root === undefined ? Styled : withRoot(Styled, root, scope);
    (WithRef as any)[isTwElement] = true;
    (WithRef as any)[scopeKey] = scope;

    // Add withProps method to the component
    const ComponentWithProps = WithRef as typeof WithRef & {
      withProps: (defaultProps: any) => any;
    };

    ComponentWithProps.withProps = ((defaultProps: any) => {
      const ComponentWithDefaultProps = forwardRef<HTMLElement, Props>((userProps, ref) => {
        // Merge default props with user props (user props take precedence)
        const mergedProps = { ...defaultProps, ...userProps } as Props;
        return <WithRef {...mergedProps} ref={ref} />;
      });

      ComponentWithDefaultProps.displayName = `${displayName}.withProps`;
      (ComponentWithDefaultProps as any)[isTwElement] = true;
      (ComponentWithDefaultProps as any)[scopeKey] = scopeWithProps(WithRef, defaultProps);

      return ComponentWithDefaultProps;
    }) as typeof ComponentWithProps.withProps;

    return ComponentWithProps;
  };

const wrapTemplateFunction = (styledFn: any, Element: any, key?: string) => {
  const cvaImpl = createCvaImpl(Element, key);

  const wrapped = function (this: unknown, ...args: unknown[]) {
    return isTaggedTemplateArg(args[0])
      ? (styledFn as (...a: unknown[]) => unknown).apply(this, args)
      : cvaImpl(...(args as Parameters<CVA>));
  };

  Object.assign(wrapped, styledFn, { cva: cvaImpl });

  return wrapped;
};

export function createStyledCVA(): StyledCVA {
  const styledFnFactory = ((element: any, ...callArgs: any[]) => {
    const styledFn = templateFunctionFactory(element);
    const wrapped = wrapTemplateFunction(
      styledFn,
      element,
      typeof element === "string" ? element : undefined,
    );
    return callArgs.length > 0 ? (wrapped as any)(...callArgs) : wrapped;
  }) as any;

  const twCVA = Object.fromEntries(domElements.map((key) => [key, styledFnFactory(key)]));

  return Object.assign(styledFnFactory, twCVA) as unknown as StyledCVA;
}
