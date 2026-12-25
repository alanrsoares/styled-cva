import {
  scopeOf,
  setVariants,
  type Scope,
  type Variants,
} from "@styled-cva/core/scope";
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  type InjectionKey,
} from "vue";

export type VariantsContext = InjectionKey<{ readonly value: Variants }>;

// No defaults here: `.withProps()` on a root changes them and keeps the context.
export const createVariantsContext = (): VariantsContext => Symbol("variants");

/** Gives `Styled` the variants of its root, and gives its own to its parts. */
export const withRoot = (
  Styled: any,
  root: any,
  { names, defaults, context }: Scope<VariantsContext>,
): any => {
  const outer: VariantsContext | undefined = scopeOf(root).context;

  return defineComponent({
    name: Styled.name,
    inheritAttrs: false,
    setup(_, { slots, attrs }) {
      const inherited = outer && inject(outer, { value: {} });
      // `setVariants` reads each name from `attrs`, so Vue tracks a variant that
      // the caller adds later.
      const variants = computed(() => ({
        ...defaults,
        ...inherited?.value,
        ...setVariants(names, attrs),
      }));
      provide(context!, variants);
      return () => h(Styled, { ...attrs, ...variants.value }, slots);
    },
  });
};
