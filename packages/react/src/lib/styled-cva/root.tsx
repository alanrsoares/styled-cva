import { type Scope, scopeOf, setVariants, type Variants } from "@styled-cva/core/scope";
// Not a named import of `createContext`: the react-server build of React has
// none, and a server component can import this module.
import * as React from "react";

export type VariantsContext = React.Context<Variants>;

// No defaults here: `.withProps()` on a root changes them and keeps the context.
export const createVariantsContext = (): VariantsContext => {
  if (React.createContext == null)
    throw new Error('styled-cva: `root` uses React context. Add "use client" to this file.');
  return React.createContext<Variants>({});
};

/** Gives `Styled` the variants of its root, and gives its own to its parts. */
export const withRoot = (
  Styled: any,
  root: any,
  { names, defaults, context }: Scope<VariantsContext>,
): any => {
  // biome-ignore lint/style/noNonNullAssertion: only a component with a `root` option gets here, and its scope has a context
  const Own = context!;
  const Outer: VariantsContext | undefined = scopeOf(root).context;

  const WithRoot = React.forwardRef((props: any, ref) => {
    const variants: Variants = {
      ...defaults,
      // biome-ignore lint/correctness/useHookAtTopLevel: `Outer` is fixed for each component, so the hook order is too
      ...(Outer && React.useContext(Outer)),
      ...setVariants(names, props),
    };
    // The same object for the same values: the parts do not render again.
    const value = React.useMemo(
      () => variants,
      // biome-ignore lint/correctness/useExhaustiveDependencies: `names` is fixed, so the length is too
      names.map((name) => variants[name]),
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
