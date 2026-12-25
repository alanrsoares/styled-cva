import { scopeOf, type Scope, type Variants } from "@styled-cva/core/scope";
import {
  createContext,
  mergeProps,
  splitProps,
  useContext,
  type Context,
} from "solid-js";

export type VariantsContext = Context<Variants>;

export const createVariantsContext = (defaults: Variants): VariantsContext =>
  createContext(defaults);

/** Gives `Styled` the variants of its root, and gives its own to its parts. */
export const withRoot = (
  Styled: any,
  root: any,
  { names, defaults, context }: Scope<VariantsContext>,
): any => {
  const Own = context!;
  const Outer: VariantsContext | undefined = scopeOf(root).context;

  return (props: any) => {
    // `mergeProps` keeps the getters, and `undefined` does not hide a value.
    const all = mergeProps(Outer && useContext(Outer), props);
    const shared = mergeProps(defaults, all);
    const [variants] = splitProps(shared, names as any);
    return (
      <Own.Provider value={variants}>
        <Styled {...all} />
      </Own.Provider>
    );
  };
};
