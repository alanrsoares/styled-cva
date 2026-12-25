/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  scopeOf,
  setVariants,
  type Scope,
  type Variants,
} from "@styled-cva/core/scope";
// Not a named import of `createContext`: the react-server build of React has
// none, and a server component can import this module.
import * as React from "react";

export type VariantsContext = React.Context<Variants>;

export const createVariantsContext = (defaults: Variants): VariantsContext => {
  if (React.createContext == null)
    throw new Error(
      'styled-cva: `root` uses React context. Add "use client" to this file.',
    );
  return React.createContext(defaults);
};

/** Gives `Styled` the variants of its root, and gives its own to its parts. */
export const withRoot = (
  Styled: any,
  root: any,
  { names, defaults, context }: Scope<VariantsContext>,
): any => {
  const Own = context!;
  const Outer: VariantsContext | undefined = scopeOf(root).context;

  const WithRoot = React.forwardRef((props: any, ref) => {
    // `Outer` is fixed for each component, so the hook order is too.
    const variants: Variants = {
      ...(Outer && React.useContext(Outer)),
      ...setVariants(names, props),
    };
    const shared: Variants = { ...defaults, ...variants };
    // The same object for the same values: the parts do not render again.
    const value = React.useMemo(
      () => shared,
      names.map((name) => shared[name]),
    );
    return (
      <Own.Provider value={value}>
        <Styled {...props} {...variants} ref={ref} />
      </Own.Provider>
    );
  });
  WithRoot.displayName = Styled.displayName;
  return WithRoot;
};
