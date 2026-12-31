#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
fail=0
while IFS= read -r f; do
  # check markdown links to local files
  grep -oE '\[[^]]+\]\(([^)]+)\)' "$f" | sed -E 's/.*\(([^)]+)\)/\1/' | while read -r link; do
    [[ "$link" =~ ^https?:// ]] && continue
    [[ "$link" =~ ^# ]] && continue
    link=${link%%#*}
    target="$root/handover/$link"
    if [[ ! -e "$target" && ! -e "$root/$link" ]]; then
      echo "BROKEN LINK: $f -> $link"
      fail=1
    fi
  done
done < <(find "$root/handover" -name '*.md' -type f)
exit $fail
