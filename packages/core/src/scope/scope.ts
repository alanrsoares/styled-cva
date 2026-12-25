/* eslint-disable @typescript-eslint/no-explicit-any */

export type Variants = Record<string, unknown>;

/** What a styled component tells the components that build on it. */
export interface Scope<Context> {
  /** Each variant that the component takes. */
  readonly names: readonly string[];
  readonly defaults: Variants;
  /** Only with a `root` option: the parts read the variants from here. */
  readonly context?: Context;
}

export const scopeKey = Symbol("scope");

export const scopeOf = (component: any): Scope<any> =>
  component[scopeKey] ?? { names: [], defaults: {} };

/** The variants that `props` sets. `undefined` counts as not set. */
export const setVariants = (
  names: readonly string[],
  props: Variants,
): Variants => {
  const result: Variants = {};
  for (const name of names) {
    // One read for each name: in Solid and Vue a read is tracked.
    const value = props[name];
    if (value !== undefined) result[name] = value;
  }
  return result;
};

/** The scope of `tw(element, base, { root, ...config })`. */
export const createScope = <Context>(
  element: any,
  root: any,
  config: { variants?: object; defaultVariants?: object },
  createContext: (defaults: Variants) => Context,
): Scope<Context> => {
  const inner = scopeOf(element);
  const outer = scopeOf(root ?? true);
  const names = [
    ...new Set([
      ...inner.names,
      ...outer.names,
      ...Object.keys(config.variants ?? {}),
    ]),
  ];
  const defaults = {
    ...inner.defaults,
    ...config.defaultVariants,
    ...outer.defaults,
  };
  if (root === undefined) return { names, defaults };

  // Before the check below: in a server file the root has no context either, and
  // the error of `createContext` gives the cause.
  const context = createContext(defaults);
  if (root !== true && outer.context == null) {
    throw new Error(
      `styled-cva: ${root.displayName ?? root.name} is not a root. Add \`root: true\` to its config.`,
    );
  }
  return { names, defaults, context };
};

/** The scope of `component.withProps(props)`. */
export const scopeWithProps = (component: any, props: Variants): Scope<any> => {
  const scope = scopeOf(component);
  return {
    ...scope,
    defaults: { ...scope.defaults, ...setVariants(scope.names, props) },
  };
};
