import type { ClassValue, cva } from "../cva";

type Config<T> = NonNullable<Parameters<typeof cva<T>>[1]>;

// The variants of a root, as a `cva` schema: its values are the keys.
type RootSchema<V> = {
  [K in keyof V]-?: {
    [
      Value in V[K] as Value extends boolean
        ? `${Value}`
        : Extract<Value, PropertyKey>
    ]: string;
  };
};

/**
 * The `cva` schema of a component. `R` is its `root` option and `V` is the
 * variants of that root. A part takes each variant and each value of its root,
 * and its own variants.
 */
export type PartSchema<T, R, V, S = RootSchema<V>> = R extends true
  ? T
  : {
      [K in keyof S | keyof T]: K extends keyof S
        ? S[K]
        : K extends keyof T
          ? T[K]
          : never;
    };

// The classes of a part for one root variant. A value with no classes can stay
// out.
type PartArms<Arms> =
  | { [Value in keyof Arms]?: ClassValue }
  | ("true" extends keyof Arms ? string | readonly ClassValue[] : never);

// `T` is `unknown` when the config has no `variants`. That is correct for a root
// that wraps a component with variants, but `Config<unknown>` is `never`.
type RootConfig<T> = T extends object ? Config<T> : unknown;

type PartConfig<T, R, V, S = RootSchema<V>> = Pick<
  Config<PartSchema<T, R, V>>,
  "defaultVariants" | "compoundVariants"
> & {
  variants?: { [K in keyof T]: K extends keyof S ? PartArms<S[K]> : T[K] } & {
    // For the editor: it offers the names of the root's variants.
    [K in keyof S]?: PartArms<S[K]>;
  };
};

// A part gives the values of its root to the component that it wraps. This is
// the name of a variant that both have, when that component does not take each
// value.
type Clash<P, V> = {
  [K in keyof V & keyof P]: NonNullable<V[K]> extends P[K] ? never : K;
}[keyof V & keyof P];

/**
 * The config of `tw.tag(base, config)` and `tw(Component, base, config)`. `P` is
 * the props of the wrapped component. `root` is a key here and not an overload,
 * so the errors of a config with no `root` do not change.
 */
export type StyledConfig<P, T, R, V> = {
  /**
   * `true`: this component gives its variants to its parts.
   *
   * A component: this component is a part of it. A variant that the caller does
   * not set has the value of the nearest root.
   */
  root?: [Clash<P, V>] extends [never]
    ? R
    : `The wrapped component has other values for ${Clash<P, V> & string}`;
} & (R extends true ? RootConfig<T> : PartConfig<T, R, V>);
