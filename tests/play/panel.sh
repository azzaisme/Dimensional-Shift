#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
out=$(mktemp -d)
export out
printf '%s\n' rookie casual regular adept veteran expert | xargs -n1 -P 4 bash -ec 'node tests/play/run.mjs "$0" ${MISSIONS:-0 11 23} > "$out/$0"'
cat "$out"/{rookie,casual,regular,adept,veteran,expert}
