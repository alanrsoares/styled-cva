---
"@styled-cva/biome-plugin": patch
---

Match only calls and tagged templates whose root is the styled-cva binding. Before, any `obj.method(a, b)` or `String.raw` tag matched, and the safe fixes rewrote ordinary strings: `s.replace(" ", "T")` became `s.replace("", "T")`.

The binding now also resolves a single-quoted adapter import and a default import combined with named imports, and a `tw` from a named or namespace import of another library no longer counts as styled-cva. The cva rules also visit a call that omits the optional config, `tw.div("flex   gap-2")`.
