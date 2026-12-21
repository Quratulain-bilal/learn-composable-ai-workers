#!/usr/bin/env bash
# Step 1: report every crossing of the two rails (runtime imports outside
# src/runtime/, model calls outside src/models/). Reports and exits 0 here;
# from step 12 pass --fail and it fails CI. The logic lives in
# check-architecture.ts, which the tests call directly (a test cannot spawn
# a shell); this wrapper is what CI and you run.
set -u
exec node --experimental-strip-types "$(dirname "$0")/check-architecture.ts" "$@"
