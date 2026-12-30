#!/usr/bin/env bash
# Step 13: prove the second runtime stayed inside its adapter folder.
# Compares this step with step 12 and fails if any file changed outside the
# declared list. The port change (if any) must be its own earlier commit.
set -eu
BASE="${1:-../step-12-the-runtime-and-model-ports}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
ALLOW_RE='^(src/runtime/openai-agents/|manifests/.*openai-agents.*\.yaml$|scripts/check-adapter-diff\.sh$|package\.json$|package-lock\.json$|cloudflare\.config\.ts$|src/runtime/index\.ts$|NOTES\.md$|PROMPTS\.md$|README\.md$|tests/runtime/|test/|evals/|docs/|scripts/)'
# collect changed files (ignore node_modules, .wrangler, dist)
CHANGED=$(diff -rq --exclude=node_modules --exclude=.wrangler --exclude=dist --exclude=.git --exclude=.cloudflare --exclude=.mf "$BASE" "$HERE" 2>/dev/null | sed "s|.* $BASE/||;s|.* $HERE/||;s|: .*||" | sed "s|Only in $BASE.*: ||;s|Only in $HERE/||" || true)
# simpler: use python for reliable relative paths
PYTHON=$(command -v python3 || command -v python || echo python)
"$PYTHON" - "$BASE" "$HERE" "$ALLOW_RE" <<'PY'
import os, sys, filecmp
base, here, allow_re = sys.argv[1], sys.argv[2], sys.argv[3]
import re
allow = re.compile(allow_re)
changed = []
def walk(d, rel=''):
    for name in sorted(os.listdir(d)):
        if name in {'node_modules','.wrangler','dist','.git','.cloudflare','.mf'}: continue
        p=os.path.join(d,name); r=(rel+'/'+name).lstrip('/')
        if os.path.isdir(p): walk(p,r)
        else: yield r
base_files = set(walk(base))
here_files = set(walk(here))
for r in sorted(base_files | here_files):
    b=os.path.join(base,r); h=os.path.join(here,r)
    if os.path.isdir(b) or os.path.isdir(h): continue
    if not os.path.exists(b) or not os.path.exists(h) or open(b,'rb').read()!=open(h,'rb').read():
        changed.append(r)
bad = [r for r in changed if not allow.search(r)]
print(f'adapter diff: {len(changed)} changed, {len(bad)} outside declared list')
for r in bad: print('  BAD:', r)
for r in changed:
    if not r in bad: print('  ok:', r)
sys.exit(1 if bad else 0)
PY
