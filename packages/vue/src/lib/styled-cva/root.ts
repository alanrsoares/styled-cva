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

export interface VariantsContext {
  key: InjectionKey<{ readonly value: Variants }>;
  defaults: Variants;
}

export const createVariantsContext = (defaults: Variants): VariantsContext => ({
  key: Symbol("variants"),
  defaults,
});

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
      const inherited = outer && inject(outer.key, { value: outer.defaults });
      // `setVariants` reads each name from `attrs`, so Vue tracks a variant that
      // the caller adds later.
      const variants = computed(() => ({
        ...inherited?.value,
        ...setVariants(names, attrs),
      }));
      provide(
        context!.key,
        computed(() => ({ ...defaults, ...variants.value })),
      );
      return () => h(Styled, { ...attrs, ...variants.value }, slots);
    },
  });
};
