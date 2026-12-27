import type { ClassValue, cva, VariantProps } from "@styled-cva/core";
import type { PartSchema, StyledConfig } from "@styled-cva/core/scope";
import type { ComponentPropsWithRef, ComponentType, ForwardRefExoticComponent } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { createStyledCVA, type VariantsOf } from "./lib/styled-cva/styled-cva";
import type { Interpolation } from "./lib/styled-cva/types";

export { cn, cva, type VariantProps } from "@styled-cva/core";
export type { VariantOf, VariantsOf } from "./lib/styled-cva/styled-cva";

// React Native has no tags: these are the components that Uniwind gives a `className`. Any other
// one goes through `tw(Component)`.
const elements: NativeElements = {
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
};

// By name: a declaration file cannot spell the types that React Native keeps to itself.
type NativeElements = {
  Image: typeof Image;
  KeyboardAvoidingView: typeof KeyboardAvoidingView;
  Pressable: typeof Pressable;
  ScrollView: typeof ScrollView;
  Text: typeof Text;
  TextInput: typeof TextInput;
  View: typeof View;
};

// `P extends unknown` goes through a union branch by branch; `Omit` alone keeps only common props.
type WithClassName<P> = P extends unknown ? Omit<P, "className"> & { className?: string } : never;

/** A component's props with its own `ref`, and a `className` whether or not its types name one. */
type NativeProps<C extends ComponentType<any>> = WithClassName<ComponentPropsWithRef<C>>;

type NativeComponent<P> = ForwardRefExoticComponent<P & { $as?: ComponentType<any> }>;

/** A styled component of React Native: `withProps` sets defaults that the call can override. */
export type NativeStyled<P> = NativeComponent<P> & {
  withProps: (defaults: Partial<P>) => NativeStyled<P>;
};

/** The same from a variant config, where `withProps` ends the chain, as on the web. */
export type NativeVariantStyled<P> = NativeComponent<P> & {
  withProps: (defaults: Partial<P>) => NativeComponent<P>;
};

type RootOption = true | ComponentType<any>;

type NativeVariants<P, T, R extends RootOption> = NativeVariantStyled<
  P & VariantProps<ReturnType<typeof cva<PartSchema<T, R, VariantsOf<R>>>>>
>;

/**
 * What `tw.View` and `tw(C)` take: a template, or base classes and a variant config. The template
 * is first: the second signature takes a `TemplateStringsArray` as its base too.
 */
export interface NativeFactory<P extends object> {
  <O extends object = object>(
    template: TemplateStringsArray,
    ...rest: Interpolation<P & O>[]
  ): NativeStyled<P & O>;
  <T, R extends RootOption = true>(
    base?: ClassValue,
    config?: StyledConfig<P, T, R, VariantsOf<R>>,
  ): NativeVariants<P, T, R>;
}

/** The forms are those of the web's `tw`, on React Native's components in place of HTML tags. */
export type NativeCVA = {
  [K in keyof NativeElements]: NativeFactory<NativeProps<NativeElements[K]>>;
} & {
  <C extends ComponentType<any>>(component: C): NativeFactory<NativeProps<C>>;
  <C extends ComponentType<any>, T, R extends RootOption = true>(
    component: C,
    base?: ClassValue,
    config?: StyledConfig<NativeProps<C>, T, R, VariantsOf<R>>,
  ): NativeVariants<NativeProps<C>, T, R>;
};

const factory = createStyledCVA();

// The factory also holds the HTML tags; its type here leaves them out.
const tw = Object.assign(
  factory,
  Object.fromEntries(Object.entries(elements).map(([name, element]) => [name, factory(element)])),
) as unknown as NativeCVA;

export default tw;
