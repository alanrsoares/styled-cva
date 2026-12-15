---
"@styled-cva/biome-plugin": patch
---

Fix lint time that grew quadratically with file size (#35). The styled-cva root check ran a full-file scan for every candidate call or tag. It now reads the import name from the file text, scans only top-level imports, and skips calls with no class string argument.
