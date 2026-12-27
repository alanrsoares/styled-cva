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
  type Component,
  type DefineComponent,
  defineComponent,
  h,
  mergeProps,
  type SetupContext,
} from "vue";

import domElements from "../../domElements";
import { createVariantsContext, withRoot } from "./root";
import {
  type AnyTailwindComponent,
  type ElementKey,
  type IsTwElement,
  isTwElement,
  type JSX,
  type TailwindComponent,
  type TailwindComponentAllInnerProps,
  type TailwindComponentInnerOtherProps,
  type TailwindComponentInnerProps,
  type TailwindInterface,
  type TailwindPropHelper,
  type TemplateFunction,
} from "./types";

const isTw = (c: any): c is AnyTailwindComponent => c?.[isTwElement] === true;

/**
 * Wraps a template component so `defaultProps` apply unless the call site
 * passes the same prop. The result keeps `withStyle` and `withProps`.
 */
const withDefaultProps = (Component: any, defaultProps: Record<string, unknown>): any => {
  const WithDefaults: any = defineComponent({
    name: `${Component.name}.withProps`,
    inheritAttrs: false,
    setup(_, { slots, attrs }) {
      return () =>
        h(
          Component,
          mergeProps(defaultProps, attrs),
          slots.default ? { default: slots.default } : undefined,
        );
    },
  });
  WithDefaults[isTwElement] = true;
  WithDefaults[scopeKey] = scopeWithProps(Component, defaultProps);
  WithDefaults.withStyle = (styles: any) =>
    withDefaultProps(Component.withStyle(styles), defaultProps);
  WithDefaults.withProps = (more: Record<string, unknown>) =>
    withDefaultProps(Component, { ...defaultProps, ...more });
  return WithDefaults;
};

const templateFunctionFactory: TailwindInterface = (<C extends string | Component>(Element: C) =>
  (
    template: TemplateStringsArray,
    ...templateElements: ((props: any) => string | undefined | null)[]
  ) => {
    const resolveClassName = createTemplateClassResolver(template, templateElements);
    const TwComponentConstructor = (
      styleArray: (Record<string, any> | ((p: any) => Record<string, any>))[] = [],
    ) => {
      const TwComponent = defineComponent({
        name: typeof Element === "string" ? `Tw${capitalize(Element)}` : "TwComponent",
        inheritAttrs: false,
        setup(_, { slots, attrs }: SetupContext) {
          // `attrs` has one dependency for all keys, so a computed per value
          // would never skip work. Compute in the render function instead.
          return () => {
            const { $as, class: classAttr, style, ...rest } = attrs as any;
            const el = isTw(Element) ? Element : ($as ?? Element);
            const styles: Record<string, any> = {};
            for (const s of styleArray) {
              Object.assign(styles, typeof s === "function" ? s(attrs) : s);
            }

            const children = slots.default
              ? typeof el === "string"
                ? slots.default()
                : { default: slots.default }
              : undefined;
            return h(
              el as any,
              {
                ...(isTw(el) ? rest : omitTransientProps(rest)),
                // Vue merges a list, but its parser cuts a string at a quoted semicolon: no list
                // when there is nothing to merge.
                style: Object.keys(styles).length > 0 ? [styles, style] : style,
                class: resolveClassName(() => attrs as any, classAttr ?? ""),
                ...(isTw(Element) && $as ? { $as } : {}),
              },
              children,
            );
          };
        },
      });

      // Symbol identifier for detecting tailwind-styled-components
      (TwComponent as any)[isTwElement] = true;
      (TwComponent as any)[scopeKey] = (Element as any)[scopeKey];

      // withStyle method for chaining
      (TwComponent as any).withStyle = (
        styles: ((p: any) => Record<string, any>) | Record<string, any>,
      ) => TwComponentConstructor(styleArray.concat(styles)) as any;

      (TwComponent as any).withProps = (defaultProps: Record<string, unknown>) =>
        withDefaultProps(TwComponent, defaultProps);

      return TwComponent;
    };

    return TwComponentConstructor();
  }) as any;

type CVA<T = unknown> = typeof cva<T>;

type StyledExtension = {
  $as?: ElementKey | Component;
};

// Type for valid withProps input: element props + data-* attributes + variant props
// A wrapped component has its variants in `P`, so drop only `$as`.
type ValidElementProps<P> = {
  [K in keyof P as K extends "$as" ? never : K]?: P[K];
};

// ValidWithProps includes element props, data-* attributes, and variant props
type ValidWithProps<P, T> = ValidElementProps<P> & {
  [key: `data-${string}`]: string;
} & Partial<VariantProps<ReturnType<CVA<T>>>>;

// The brand separates a styled component from other components in `tw(C)`.
type CVAComponent<P, T> = DefineComponent<P & VariantProps<ReturnType<CVA<T>>> & StyledExtension> &
  IsTwElement;

// `D` is the props that `withProps` takes. It is `P`, except for a component that
// takes each prop: the props of a `DefineComponent` cannot have both that index
// signature and the values of the variants, so `P` does not have it.
export type ComponentCVAWithPropsReturn<P, T, D = P> = CVAComponent<P, T> & {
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

// Template components are `TailwindComponent`s. CVA components and their
// `.withProps()` results are `DefineComponent`s.
type StyledPropsOf<C> = C extends AnyTailwindComponent
  ? TailwindComponentAllInnerProps<C>
  : C extends DefineComponent<infer P>
    ? P
    : never;

// Vue passes unknown attributes on, so other components take each prop.
type WrappedComponentProps<C> = C extends IsTwElement ? StyledPropsOf<C> : Record<string, any>;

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
type RootOption = true | Component;

type StyledCVAArgs<P, T, R> = [base?: ClassValue, config?: StyledConfig<P, T, R, VariantsOf<R>>];

type StyledSchema<T, R> = PartSchema<T, R, VariantsOf<R>>;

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

// These overloads must come before any that return a plain `TemplateFunction`:
// the first match wins, and `tw(C)` needs `.cva` and the `(base, config)`
// call form (issue #27). `ComponentTemplateFunction` covers the template form.
export type StyledCVA = StyledCVAElements & {
  <C extends TailwindComponent<any, any>>(
    component: C,
  ): ComponentTemplateFunction<TailwindComponentInnerProps<C>, TailwindComponentInnerOtherProps<C>>;

  <C extends TailwindComponent<any, any>, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<TailwindComponentAllInnerProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<TailwindComponentAllInnerProps<C>, StyledSchema<T, R>>;

  <C extends Component>(component: C): ComponentTemplateFunction<WrappedComponentProps<C>>;

  <C extends Component, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<WrappedComponentProps<C>, T, R>
  ): ComponentCVAWithPropsReturn<WrappedComponentProps<C>, StyledSchema<T, R>>;

  <C extends keyof JSX.IntrinsicElements>(
    component: C,
  ): ComponentTemplateFunction<JSX.IntrinsicElements[C]>;

  <C extends keyof JSX.IntrinsicElements, T, R extends RootOption = true>(
    component: C,
    ...args: StyledCVAArgs<unknown, T, R>
  ): ComponentCVAWithPropsReturn<JSX.IntrinsicElements[C], StyledSchema<T, R>>;
};

const createCvaImpl =
  (styledFn: any, Element: any, key?: string) =>
  (base?: ClassValue, { root, ...config }: any = {}) => {
    const variance = cva(base, config);
    const scope = createScope(Element, root, config, createVariantsContext);

    type Props = VariantProps<typeof variance> & {
      class?: string;
    } & StyledExtension;

    const StyledComponent = styledFn``;

    const displayName =
      key != null
        ? `Styled${capitalize(key)}`
        : typeof Element === "string"
          ? `Styled${capitalize(Element)}`
          : `Styled${(Element as any).displayName || (Element as any).name || "Component"}`;

    const Styled = defineComponent({
      name: displayName,
      inheritAttrs: false,
      setup(_, { slots, attrs }) {
        return () => {
          const { $as, class: classAttr, ...rest } = attrs as any;
          return h(
            StyledComponent,
            {
              ...(isTw(Element) ? rest : omitTransientProps(rest)),
              class: cn(variance(rest), classAttr),
              ...($as !== undefined ? { $as } : {}),
            },
            slots.default ? { default: slots.default } : undefined,
          );
        };
      },
    });

    const WithVariants: typeof Styled = root === undefined ? Styled : withRoot(Styled, root, scope);

    (WithVariants as any)[isTwElement] = true;
    (WithVariants as any)[scopeKey] = scope;

    // Add withProps method to the component
    type ValidPropsForImplementation = ValidWithProps<any, any>;

    const ComponentWithProps = WithVariants as typeof WithVariants & {
      withProps: <DefaultProps extends ValidPropsForImplementation>(
        defaultProps: DefaultProps,
      ) => DefineComponent<Props>;
    };

    // `unknown`: TypeScript cannot relate the inner component to `DefineComponent<Props>`.
    ComponentWithProps.withProps = ((defaultProps: any) => {
      const ComponentWithDefaultProps = defineComponent({
        name: `${WithVariants.name}.withProps`,
        inheritAttrs: false,
        setup(_, { slots, attrs }) {
          // Merge default props with user attrs (user attrs take precedence)
          return () =>
            h(
              WithVariants,
              mergeProps(defaultProps, attrs),
              slots.default ? { default: slots.default } : undefined,
            );
        },
      });

      (ComponentWithDefaultProps as any)[isTwElement] = true;
      (ComponentWithDefaultProps as any)[scopeKey] = scopeWithProps(WithVariants, defaultProps);

      return ComponentWithDefaultProps;
    }) as unknown as typeof ComponentWithProps.withProps;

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
