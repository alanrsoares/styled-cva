import defaultComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { getMDXComponents } from "@/components/mdx";

export const useMDXComponents = (components: MDXComponents): MDXComponents =>
  getMDXComponents({
    ...defaultComponents,
    ...components,
  });
