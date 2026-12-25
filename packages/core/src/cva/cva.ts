/* eslint-disable @typescript-eslint/no-explicit-any */

import { clsx } from "cn";

import type {
  ClassProp,
  ClassValue,
  OmitUndefined,
  StringToBoolean,
} from "./types";

export type VariantProps<Component extends (...args: any) => any> = Omit<
  OmitUndefined<Parameters<Component>[0]>,
  "class" | "className"
>;

const falsyToString = <T>(value: T) =>
  typeof value === "boolean" ? `${value}` : value === 0 ? "0" : value;

/* cx
  ============================================ */

export type CxOptions = Parameters<typeof clsx>;
export type CxReturn = ReturnType<typeof clsx>;

export const cx = clsx;

/* cva
  ============================================ */

/**
 * A variant is an object that maps each value to its classes, or a boolean
 * shorthand: a string or an array of class values is its `true` arm.
 * `"ring-2"` is `{ true: "ring-2", false: "" }`; `["a", b]` is
 * `{ true: ["a", b], false: "" }`.
 */
type BooleanShorthand = string | readonly ClassValue[];

type VariantShape = Record<string, ClassValue> | BooleanShorthand;

type ConfigSchema = Record<string, VariantShape>;

type VariantValue<V> = V extends BooleanShorthand
  ? boolean
  : StringToBoolean<keyof V>;

type ConfigVariants<T extends ConfigSchema> = {
  [Variant in keyof T]?: VariantValue<T[Variant]> | null | undefined;
};
type ConfigVariantsMulti<T extends ConfigSchema> = {
  [Variant in keyof T]?:
    VariantValue<T[Variant]> | VariantValue<T[Variant]>[] | undefined;
};

type NormalizedVariants = Record<string, Record<string, ClassValue>>;

// `Array.isArray` does not narrow a readonly array, so this guard does.
const isBooleanShorthand = (shape: VariantShape): shape is BooleanShorthand =>
  typeof shape === "string" || Array.isArray(shape);

const normalizeVariants = (variants: ConfigSchema): NormalizedVariants =>
  Object.fromEntries(
    Object.entries(variants).map(([name, shape]) => [
      name,
      isBooleanShorthand(shape) ? { true: shape, false: "" } : shape,
    ]),
  );

type Config<T> = T extends ConfigSchema
  ? {
      variants?: T;
      defaultVariants?: ConfigVariants<T>;
      compoundVariants?: (T extends ConfigSchema
        ? (ConfigVariants<T> | ConfigVariantsMulti<T>) & ClassProp
        : ClassProp)[];
    }
  : never;

type Props<T> = T extends ConfigSchema
  ? ConfigVariants<T> & ClassProp
  : ClassProp;

export const cva = <T>(base?: ClassValue, config?: Config<T>) => {
  const variants =
    config?.variants == null
      ? undefined
      : normalizeVariants(config.variants as ConfigSchema);
  const variantNames = variants ? Object.keys(variants) : [];
  const defaults = config?.defaultVariants as
    Record<string, unknown> | undefined;
  const compounds = config?.compoundVariants?.map(
    ({ class: cvClass, className: cvClassName, ...conditions }) => ({
      conditions: Object.entries(conditions),
      classes: [cvClass, cvClassName] as ClassValue[],
    }),
  );

  return (props?: Props<T>) => {
    if (variants == null && compounds == null) {
      return cx(base, props?.class, props?.className);
    }

    // Read only the keys that the config names. In Solid a prop is a getter,
    // and a read of `children` creates the children again.
    const values = props as Record<string, unknown> | undefined;

    const variantClasses = variantNames.map((name) => {
      const value = values?.[name];
      if (value === null) return null;
      const key = falsyToString(value) || falsyToString(defaults?.[name]);
      return variants?.[name]?.[key as string];
    });

    const compoundClasses = compounds?.map(({ conditions, classes }) =>
      conditions.every(([name, expected]) => {
        const value = values?.[name];
        const actual = value === undefined ? defaults?.[name] : value;
        return Array.isArray(expected)
          ? expected.includes(actual)
          : actual === expected;
      })
        ? classes
        : null,
    );

    return cx(
      base,
      variantClasses,
      compoundClasses,
      props?.class,
      props?.className,
    );
  };
};
