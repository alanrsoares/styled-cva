#!/usr/bin/env bash
# Create a GitHub Release for each `@styled-cva/<pkg>@<version>` tag given,
# or for every tag on HEAD when none is given. Notes come from the
# package's CHANGELOG section for that version. Skips existing Releases.
set -euo pipefail

tags="$*"
[ -n "$tags" ] || tags=$(git tag --points-at HEAD | grep '^@styled-cva/' || true)

for tag in $tags; do
  pkg=${tag#@styled-cva/}; pkg=${pkg%@*}
  version=${tag##*@}
  if gh release view "$tag" >/dev/null 2>&1; then
    echo "skip: $tag (release exists)"; continue
  fi
  notes=$(awk -v v="## $version" '$0==v{f=1;next} /^## /{f=0} f' "packages/$pkg/CHANGELOG.md")
  gh release create "$tag" --title "$tag" --notes "${notes:-See CHANGELOG.}" --verify-tag
done
