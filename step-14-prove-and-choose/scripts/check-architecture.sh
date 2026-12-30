#!/usr/bin/env bash
# Step 12: fail CI on any runtime import outside src/runtime/ (and model calls outside src/models/).
set -u
exec node --experimental-strip-types "$(dirname "$0")/check-architecture.ts" --fail "$@"
