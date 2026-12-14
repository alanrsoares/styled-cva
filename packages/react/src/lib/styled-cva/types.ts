/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-explicit-any */

import type { JSX } from "react";

export const isTwElement = Symbol("isTwElement?");

export type FalseyValue = undefined | null | false;

export type IsTwElement = { [isTwElement]: true };

export type FlattenInterpolation<P> = ReadonlyArray<Interpolation<P>>;
export type InterpolationValue =
  string | number | FalseyValue | TailwindComponentInterpolation;

export type Interpolation<P> =
  InterpolationValue | InterpolationFunction<P> | FlattenInterpolation<P>;

export type InterpolationFunction<P> = (props: P) => Interpolation<P>;

type TailwindComponentInterpolation = Pick<
  TailwindComponentBase<any, any>,
  keyof TailwindComponentBase<any, any>
>;

export type IntrinsicElementsKeys = keyof JSX.IntrinsicElements;

type IsAny<T, True, False = never> = True | False extends (
  T extends never ? True : False
)
  ? True
  : False;

export type RemoveIndex<T> = {
  [
    K in keyof T as string extends K ? never : number extends K ? never : K
  ]: T[K];
};

/**
 * ForwardRef typings
 */
export type TailwindExoticComponent<P> = Pick<
  React.ForwardRefExoticComponent<P>,
  keyof React.ForwardRefExoticComponent<any>
>;

export type MergeProps<O extends object, P extends {} = {}> =
  // Distribute unions early to avoid quadratic expansion
  P extends any ? IsAny<P, RemoveIndex<P> & O, P & O> : never;
// RemoveIndex<P> is used to make React.ComponentPropsWithRef typesafe on Tailwind components, delete if causing issues

export type TailwindPropHelper<
  P extends {},
  O extends object = {},
  // M caches MergeProps<O, P> so the keyof and lookup share one instantiation.
  // Pick<M, keyof M> is the identity but flattens display + stabilizes $as typing.
  M = MergeProps<O, P>,
> = Pick<M, keyof M>;

type TailwindComponentPropsWith$As<
  P extends object,
  O extends object,
  $As extends string | React.ComponentType<any> = React.ComponentType<P>,
  P2 extends {} = $As extends AnyTailwindComponent
    ? TailwindComponentAllInnerProps<$As>
    : $As extends IntrinsicElementsKeys | React.ComponentType<any>
      ? React.ComponentPropsWithRef<$As>
      : never,
> = P & O & TailwindPropHelper<P2> & { $as?: $As };

/**
 * An interface represent a component styled by tailwind-styled-components
 *
 * @export
 * @interface TailwindComponent
 * @template P The base react props
 * @template O The props added with the template function.
 */
export type TailwindComponent<
  P extends object,
  O extends object = {},
> = IsTwElement &
  TailwindComponentBase<P, O> &
  WithStyle<P, O> &
  WithProps<P, O>;

/**
 * An interface represent a component styled by tailwind-styled-components
 *
 * @export
 * @interface TailwindComponentBase
 * @extends {TailwindExoticComponent<TailwindPropHelper<P, O>>}
 * @template P The base react props
 * @template O The props added with the template function.
 */
export interface TailwindComponentBase<
  in out P extends object,
  in out O extends object = {},
> extends TailwindExoticComponent<TailwindPropHelper<P, O>> {
  // add our own fake call signature to implement the polymorphic '$as' prop
  (
    props: TailwindPropHelper<P, O> & { $as?: never | undefined },
  ): React.ReactElement<TailwindPropHelper<P, O>>;

  <$As extends string | React.ComponentType<any> = React.ComponentType<P>>(
    props: TailwindComponentPropsWith$As<P, O, $As>,
  ): React.ReactElement<TailwindComponentPropsWith$As<P, O, $As>>;
}

/**
 *  An interface represent withStyle functionality
 *
 * @export
 * @interface WithStyle
 * @template P
 * @template O
 */
export interface WithStyle<
  in out P extends object,
  in out O extends object = {},
> {
  withStyle: <S extends object = {}>(
    styles: React.CSSProperties | ((p: P & O & S) => React.CSSProperties),
  ) => TailwindComponent<P, O & S>;
}
/**
 * An interface represent withProps functionality
 *
 * @export
 * @interface WithProps
 * @template P
 * @template O
 */
export interface WithProps<
  in out P extends object,
  in out O extends object = {},
> {
  /**
   * Sets default props. Props passed at the call site override them.
   */
  withProps: (
    defaultProps: Partial<TailwindPropHelper<P, O>>,
  ) => TailwindComponent<P, O>;
}

/**
 * Generice TailwindComponent
 */
export type AnyTailwindComponent = TailwindComponent<any, any>;

/**
 * A template function that accepts a template literal of tailwind classes and returns a tailwind-styled-component
 *
 * @export
 * @interface TemplateFunction
 * @template E
 */
export interface TemplateFunction<
  in out P extends object,
  in out O extends object = {},
> {
  (template: TemplateStringsArray): TailwindComponent<P, O>;
  (
    template: TemplateStringsArray | InterpolationFunction<P & O>,
    ...rest: Array<Interpolation<P & O>>
  ): TailwindComponent<P, O>;
  <K extends object>(
    template: TemplateStringsArray | InterpolationFunction<P & O & K>,
    ...rest: Array<Interpolation<P & O & K>>
  ): TailwindComponent<P, O & K>;
}

export type TailwindComponentInnerProps<C extends AnyTailwindComponent> =
  C extends TailwindComponent<infer P, any> ? P : never;

export type TailwindComponentInnerOtherProps<C extends AnyTailwindComponent> =
  C extends TailwindComponent<any, infer O> ? O : never;

export type TailwindComponentAllInnerProps<C extends AnyTailwindComponent> =
  TailwindComponentInnerProps<C> & TailwindComponentInnerOtherProps<C>;

/**
 * The props of a wrapped component, with `className` optional. A function
 * `className` (Base UI: `(state) => string | undefined`) is kept: the styled
 * component calls it with the state and adds its own classes.
 */
export type WrappedComponentProps<C extends React.ComponentType<any>> =
  // Prevent functional components without props infering props as `unknown`
  C extends (P?: never) => any
    ? {}
    : React.ComponentPropsWithoutRef<C> extends { className?: infer CN }
      ? Omit<React.ComponentPropsWithoutRef<C>, "className"> & {
          className?: string | Extract<CN, (...args: any[]) => unknown>;
        }
      : React.ComponentPropsWithoutRef<C>;

export type IntrinsicElementsTemplateFunctionsMap = {
  [RTag in keyof JSX.IntrinsicElements]: TemplateFunction<
    JSX.IntrinsicElements[RTag]
  >;
};

export interface TailwindInterface extends IntrinsicElementsTemplateFunctionsMap {
  /**
   * A factory function that creates a styled component from a wrapped component
   * @example
   * ```tsx
   * const StyledButton = tw.button`bg-blue-500`;
   *
   * const ExtendedStyledButton = tw(StyledButton)`bg-green-500`;
   *
   * // the resultin component will have both classes, with the last one taking precedence
   * ```
   */
  <C extends TailwindComponent<any, any>>(
    component: C,
  ): TemplateFunction<
    TailwindComponentInnerProps<C>,
    TailwindComponentInnerOtherProps<C>
  >;
  /**
   * A factory function that creates a styled component from a wrapped component
   *
   * @example
   * ```tsx
   * const StyledButton = tw.button`bg-blue-500`;
   *
   * const ExtendedStyledButton = tw(StyledButton)`bg-green-500`;
   *
   * // the resultin component will have both classes, with the last one taking precedence
   * ```
   */
  <C extends React.ComponentType<any>>(
    component: C,
  ): TemplateFunction<WrappedComponentProps<C>>;
  /**
   * @example
   * ```tsx
   * const StyledButton = tw.button("btn-base", { variants: { $variant: { primary: "…" } } });
   * ```
   */
  <C extends keyof JSX.IntrinsicElements>(
    component: C,
  ): TemplateFunction<JSX.IntrinsicElements[C]>;
}

export type ElementKey = keyof TailwindInterface;
