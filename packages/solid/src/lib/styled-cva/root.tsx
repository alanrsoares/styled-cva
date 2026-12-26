import { type Scope, scopeOf, type Variants } from "@styled-cva/core/scope";
import { type Context, createContext, mergeProps, splitProps, useContext } from "solid-js";

export type VariantsContext = Context<Variants>;

// No defaults here: `.withProps()` on a root changes them and keeps the context.
export const createVariantsContext = (): VariantsContext => createContext<Variants>({});

/** Gives `Styled` the variants of its root, and gives its own to its parts. */
export const withRoot = (
  Styled: any,
  root: any,
  { names, defaults, context }: Scope<VariantsContext>,
): any => {
  // biome-ignore lint/style/noNonNullAssertion: only a component with a `root` option gets here, and its scope has a context
  const Own = context!;
  const Outer: VariantsContext | undefined = scopeOf(root).context;

  return (props: any) => {
    // `mergeProps` keeps the getters, and `undefined` does not hide a value.
    const all = mergeProps(defaults, Outer && useContext(Outer), props);
    const [variants] = splitProps(all, names as any);
    return (
      <Own.Provider value={variants}>
        <Styled {...all} />
      </Own.Provider>
    );
  };
};
