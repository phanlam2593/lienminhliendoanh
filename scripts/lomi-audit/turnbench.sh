#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
D=scripts/lomi-audit
mkdir -p src/test/tmp
runner=src/test/tmp/turnbench.test.tsx
cp "$D/turnbench.test.tsx" "$runner"
trap 'unlink "$runner"' EXIT
OUT="${1:?output json}" node_modules/.bin/vitest run "$runner"
python3 -I "$D/turnbench.py" "$1"
