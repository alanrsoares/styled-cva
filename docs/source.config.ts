import { rehypeCodeDefaultOptions } from "fumadocs-core/mdx-plugins";
import { defineConfig } from "fumadocs-mdx/config";
import { transformerTwoslash } from "fumadocs-twoslash";
import { processHoverDocs, twoslashCompilerOptions } from "./lib/twoslash";

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      transformers: [
        ...(rehypeCodeDefaultOptions.transformers ?? []),
        transformerTwoslash({
          twoslashOptions: { compilerOptions: twoslashCompilerOptions },
          rendererRich: { processHoverDocs },
        }),
      ],
    },
  },
});
