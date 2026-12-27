import {
  type ClassValue,
  capitalize,
  cn,
  createTemplateClassResolver,
  cva,
  isTaggedTemplateArg,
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
  type Component,
  createMemo,
  type JSX,
  mergeProps,
  splitProps,
  type ValidComponent,
} from "solid-js";
import { Dynamic } from "solid-js/web";

import domElements from "../../domElements";
import { createVariantsContext, withRoot } from "./root";
import {
  type AnyTailwindComponent,
  type ElementKey,
  type IsTwElement,
  isTwElement,
  type TailwindComponentAllInnerProps,
  type TailwindComponentInnerOtherProps,
  type TailwindComponentInnerProps,
  type TailwindInterface,
  type TemplateFunction,
  type WithProps,
  type WithStyle,
} from "./types";

const isTw = (c: any): c is AnyTailwindComponent => c[isTwElement] === true;

/**
 * Drops transient props (e.g. $variant) and keeps the rest as getters. A copy
 * of the values would read `children`, which creates the children again.
 */
const omitTransientGetters = (props: Record<string, unknown>): any => {
  const result = {};
  for (const key of Object.keys(props)) {
    if (key.charAt(0) === "$") continue;
    Object.defineProperty(result, key, {
      get: () => props[key],
      enumerable: true,
      configurable: true,
    });
  }
  return result;
};

/**
 * Wraps a template component so `defaultProps` apply unless the call site
 * passes the same prop. The result keeps `withStyle` and `withProps`.
 */
const withDefaultProps = (Component: any, defaultProps: Record<string, unknown>): any => {
  const WithDefaults: any = (userProps: any) => {
    const merged = mergeProps(defaultProps, userProps);
    return <Component {...merged} />;
  };
  WithDefaults.displayName = `${Component.displayName}.withProps`;
  WithDefaults[isTwElement] = true;
  WithDefaults[scopeKey] = scopeWithProps(Component, defaultProps);
  WithDefaults.withStyle = (styles: any) =>
    withDefaultProps(Component.withStyle(styles), defaultProps);
  WithDefaults.withProps = (more: Record<string, unknown>) =>
    withDefaultProps(Component, { ...defaultProps, ...more });
  return WithDefaults;
};

const templateFunctionFactory: TailwindInterface = (<C extends ValidComponent>(Element: C) =>
  (
    template: TemplateStringsArray,
    ...templateElements: ((props: any) => string | undefined | null)[]
  ) => {
    const resolveClassName = createTemplateClassResolver(template, templateElements);
    const TwComponentConstructor = (
      styleArray: (JSX.CSSProperties | ((p: any) => JSX.CSSProperties))[] = [],
    ) => {
      const TwComponent = (baseProps: any): JSX.Element => {
        // Split out our special props from the rest
        const [local, props] = splitProps(baseProps, ["$as", "style", "class", "ref"]);

        // Determine the final element to render - reactive
        const FinalElement = createMemo(() => (isTw(Element) ? Element : (local.$as ?? Element)));

        // Compute accumulated styles - reactive
        const withStyles = createMemo<JSX.CSSProperties>(() =>
          styleArray
            ? styleArray.reduce<JSX.CSSProperties>(
                (acc, intStyle) =>
                  Object.assign(
                    acc,
                    typeof intStyle === "function" ? intStyle(baseProps) : intStyle,
                  ),
                {} as JSX.CSSProperties,
              )
            : {},
        );

        // Filter out transient props (starting with "$") unless styling another Tw component
        // This needs to be reactive to respond to prop changes
        const filteredProps = createMemo(() =>
          isTw(FinalElement()) ? props : omitTransientGetters(props),
        );

        // Compute class names - reactive
        const computedClass = createMemo(() =>
          resolveClassName(
            // called synchronously inside this memo, so reads are tracked;
            // a static template never calls it and does not track props
            () => baseProps,
            local.class ?? "",
          ),
        );

        // Merge styles - reactive
        const mergedStyle = createMemo(() => {
          if (typeof local.style !== "string") return { ...withStyles(), ...local.style };
          // Solid's style objects have the names of CSS, so they join a style string as they are.
          const base = Object.entries(withStyles())
            .filter(([, value]) => value != null)
            .map(([name, value]) => `${name}:${value}`);
          return [...base, local.style].join(";");
        });

        return (
          <Dynamic
            component={FinalElement()}
            {...filteredProps()}
            style={mergedStyle()}
            ref={local.ref}
            class={computedClass()}
            {...(isTw(Element) && local.$as ? { $as: local.$as } : {})}
          />
        );
      };

      // Symbol identifier for detecting tailwind-styled-components
      (TwComponent as any)[isTwElement] = true;
      (TwComponent as any)[scopeKey] = (Element as any)[scopeKey];

      // Display name for debugging
      if (typeof Element !== "string") {
        (TwComponent as any).displayName =
          (Element as any).displayName || (Element as any).name || "tw.Component";
      } else {
        (TwComponent as any).displayName = `tw.${Element}`;
      }

      // withStyle method for chaining
      (TwComponent as any).withStyle = (
        styles: ((p: any) => JSX.CSSProperties) | JSX.CSSProperties,
      ) => TwComponentConstructor(styleArray.concat(styles)) as any;

      (TwComponent as any).withProps = (defaultProps: Record<string, unknown>) =>
        withDefaultProps(TwComponent, defaultProps);

      return TwComponent;
    };

    return TwComponentConstructor();
  }) as any;

type CVA<T = unknown> = typeof cva<T>;

type StyledExtension = {
  $as?: ElementKey | Component<any>;
};

// Type for valid withProps input: element props + data-* attributes + variant props
type ValidElementProps<P> = {
  [K in keyof P as K extends `$${string}` ? never : K]?: P[K];
};

// ValidWithProps includes element props, data attributes, and variant props
type ValidWithProps<P, T> = ValidElementProps<P> & {
  [key: `data-${string}`]: string;
} & Partial<VariantProps<ReturnType<CVA<T>>>>;

type ComponentCVAProps<P, T> = P & VariantProps<ReturnType<CVA<T>>> & StyledExtension;

type CVAAs = ValidComponent | undefined;

// True when the call renders the component's own element. The checks are not
// on a naked `$As`, so they do not distribute.
// - No `$as`: `$As` is its default, `undefined`.
// - `ComponentProps` and `Parameters` read `$As` at its constraint. The same
//   is true of an `$as` with the type `ValidComponent`. Both have every tag.
type IsOwnAs<$As> = undefined extends $As ? true : ElementKey extends $As ? true : false;

// A styled component has its own `$as` in its props; drop it, ours wins. Not
// `Omit`: it keeps only the index signature of a component that takes each prop.
type WithoutAs<P> = P extends { $as?: unknown }
  ? { [K in keyof P as K extends "$as" ? never : K]: P[K] }
  : P;

// The element's own props, for an own-element call.
type CVAOwnProps<P, $As> = IsOwnAs<$As> extends true ? WithoutAs<P> : unknown;

// The props of the `$as` target. An untyped target, or one with `any` props,
// takes each prop. It must not make the variants `any`, so its props are an
// index signature.
type CVAAsProps<$As> = 0 extends 1 & $As
  ? Record<string, any>
  : IsOwnAs<$As> extends true
    ? unknown
    : $As extends ElementKey
      ? JSX.IntrinsicElements[$As]
      : $As extends Component<infer AP>
        ? 0 extends 1 & AP
          ? Record<string, any>
          : WithoutAs<AP>
        : never;

// One generic call signature, not overloads. With overloads, TS falls back to
// the one for a custom `$as`, whose props are `any`, and gives no error.
// - `$As` comes only from `$as`. `NoInfer` keeps inference out of the props of
//   the target. It is not on the own props: an interface cannot extend it.
// - `WithStyle` and `WithProps` are the parts of `TailwindComponent` that are
//   not call signatures: `TailwindComponent` has overloads.
export type ComponentCVAWithPropsReturn<P extends object, T> = IsTwElement &
  WithStyle<ComponentCVAProps<P, T>, object> &
  WithProps<ComponentCVAProps<P, T>, object> & {
    <$As extends CVAAs = undefined>(
      props: { $as?: $As } & CVAOwnProps<P, $As> &
        NoInfer<CVAAsProps<$As>> &
        VariantProps<ReturnType<CVA<T>>>,
    ): JSX.Element;
    /**
     * Sets default props for the component. User-provided props will override these defaults.
     *
     * @param defaultProps - An object containing default props to apply to the component.
     *                       Accepts known element props, data-* attributes, and variant props.
     *                       Variant prop values are validated against the variant definitions.
     * @returns A component with the default props applied
     */
    withProps: <DefaultProps extends ValidWithProps<P, T>>(
      defaultProps: DefaultProps & {
        [K in Exclude<keyof DefaultProps, keyof ValidWithProps<P, T>>]?: never;
      },
    ) => Component<ComponentCVAProps<P, T>>;
  };

export type CVAWithPropsReturn<K extends ElementKey, T> = ComponentCVAWithPropsReturn<
  JSX.IntrinsicElements[K],
  T
>;

// Template and CVA components are both `TailwindComponent`s. The last branch
// is for the plain component that `.withProps()` returns.
type StyledPropsOf<C> = C extends AnyTailwindComponent
  ? TailwindComponentAllInnerProps<C>
  : C extends Component<infer P>
    ? P
    : never;

/**
 * The variant props of a styled component: its `$`-prefixed props, without `$as` and `$ServerOnly`.
 *
 * @example
 * ```ts
 * const Callout = tw.div("p-2", { variants: { $tone: { info: "…", tip: "…" } } });
 * type CalloutVariants = VariantsOf<typeof Callout>; // { $tone?: "info" | "tip" | null }
 * ```
 */
export type VariantsOf<C, P = StyledPropsOf<C>> = {
  // `$ServerOnly` is a Solid DOM attribute, not a variant.
  [K in keyof P as K extends "$as" | "$ServerOnly"
    ? never
    : K extends `$${string}`
      ? K
      : never]?: P[K];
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
type RootOption = true | Component<any>;

type StyledCVAArgs<P, T, R> = [base?: ClassValue, config?: StyledConfig<P, T, R, VariantsOf<R>>];

type StyledSchema<T, R> = PartSchema<T, R, VariantsOf<R>>;

// The CVA forms of `tw(C)`: `(base, config)` and `.cva(base, config)`.
export interface ComponentCVAFunction<in out P extends object, in out O extends object = object> {
  <T, R extends RootOption = true>(
    ...args: StyledCVAArgs<P & O, T, R>
  ): ComponentCVAWithPropsReturn<P & O, StyledSchema<T, R>>;
  cva: <T, R extends RootOption = true>(
    ...args: StyledCVAArgs<P & O, T, R>
  ) => ComponentCVAWithPropsReturn<P & O, StyledSchema<T, R>>;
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

// The props of a wrapped component, with a string `class`. A component with
// `any` props takes each prop. A component without props takes none.
type WrappedComponentProps<C> =
  C extends Component<infer P>
    ? 0 extends 1 & P
      ? Record<string, any>
      : C extends (props?: never) => any
        ? object
        : P extends { class?: unknown }
          ? Omit<P, "class"> & { class?: string }
          : P
    : never;

// These overloads must come before any that return a plain `TemplateFunction`:
// the first match wins, and `tw(C)` needs `.cva` and the `(base, config)`
// call form (issue #27). `ComponentTemplateFunction` covers the template form.
export type StyledCVA = StyledCVAElements & {
  <C extends AnyTailwindComponent>(
    component: C,
  ): ComponentTemplateFunction<TailwindComponentInnerProps<C>, TailwindComponentInnerOtherProps<C>>;

  <C extends AnyTailwindComponent, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<TailwindComponentAllInnerProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<TailwindComponentAllInnerProps<C>, StyledSchema<T, R>>;

  <C extends Component<any>>(component: C): ComponentTemplateFunction<WrappedComponentProps<C>>;

  <C extends keyof JSX.IntrinsicElements>(
    component: C,
  ): ComponentTemplateFunction<JSX.IntrinsicElements[C]>;

  <C extends keyof JSX.IntrinsicElements, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<unknown, T, R>
  ): ComponentCVAWithPropsReturn<JSX.IntrinsicElements[C], StyledSchema<T, R>>;

  // Last, because TypeScript 7 reports only the errors of the last overload.
  <C extends Component<any>, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<WrappedComponentProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<WrappedComponentProps<C>, StyledSchema<T, R>>;
};

const createCvaImpl =
  (styledFn: any, Element: any, key?: string) =>
  (base?: ClassValue, { root, ...config }: any = {}) => {
    const variance = cva(base, config);
    const scope = createScope(Element, root, config, createVariantsContext);

    type Props = VariantProps<typeof variance> & {
      class?: string;
      ref?: any;
    } & StyledExtension;

    const StyledComponent = styledFn`` as Component<Props>;

    const Styled: Component<Props> = (rawProps) => {
      const [local, props] = splitProps(rawProps as any, ["class", "$as"]);
      const computedClass = createMemo(() => cn(variance(props as any), local.class));
      const forwardedProps = createMemo(() =>
        isTw(Element) ? props : omitTransientGetters(props),
      );

      return (
        <StyledComponent
          {...forwardedProps()}
          {...(local.$as !== undefined ? { $as: local.$as } : {})}
          class={computedClass()}
        />
      );
    };

    const displayName =
      key != null
        ? `Styled${capitalize(key)}`
        : typeof Element === "string"
          ? `Styled${capitalize(Element)}`
          : `Styled${(Element as any).displayName || (Element as any).name || "Component"}`;

    const WithVariants: Component<Props> =
      root === undefined ? Styled : withRoot(Styled, root, scope);

    (WithVariants as any).displayName = displayName;
    (WithVariants as any)[isTwElement] = true;
    (WithVariants as any)[scopeKey] = scope;

    // Add withProps method to the component
    type ValidPropsForImplementation = ValidWithProps<any, any>;

    const ComponentWithProps = WithVariants as typeof WithVariants & {
      withProps: <DefaultProps extends ValidPropsForImplementation>(
        defaultProps: DefaultProps,
      ) => Component<Props>;
    };

    ComponentWithProps.withProps = ((defaultProps: any) => {
      const ComponentWithDefaultProps: Component<Props> = (userProps) => {
        // Merge default props with user props (user props take precedence)
        const merged = mergeProps(defaultProps, userProps) as Props;
        return <WithVariants {...merged} />;
      };

      (ComponentWithDefaultProps as any).displayName =
        `${(WithVariants as any).displayName}.withProps`;
      (ComponentWithDefaultProps as any)[isTwElement] = true;
      (ComponentWithDefaultProps as any)[scopeKey] = scopeWithProps(WithVariants, defaultProps);

      return ComponentWithDefaultProps;
    }) as typeof ComponentWithProps.withProps;

    return ComponentWithProps;
  };

const wrapTemplateFunction = (styledFn: any, Element: any, key?: string) => {
  const cvaImpl = createCvaImpl(styledFn, Element, key);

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
