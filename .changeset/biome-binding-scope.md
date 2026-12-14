---
"@styled-cva/biome-plugin": patch
---

Match only calls and tagged templates whose root is the styled-cva binding. Before, any `obj.method(a, b)` or `String.raw` tag matched, and the safe fixes rewrote ordinary strings: `s.replace(" ", "T")` became `s.replace("", "T")`.
