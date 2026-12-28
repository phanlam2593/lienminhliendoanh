#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../../.."
out="${1:?Pass an output folder outside the project}"
mkdir -p "$out/runner"
out="$(realpath "$out")"
case "$out/" in "$(pwd)/"*) echo "Output must be outside the project" >&2; exit 1;; esac
runner="$out/runner/enginebench.test.tsx"
config="$out/runner/vitest.config.ts"
trap 'rm -f "$runner"' EXIT
python3 - "$config" "$runner" <<'CONFIG'
import json, sys
from pathlib import Path
root=Path.cwd()
Path(sys.argv[1]).write_text('import base from '+json.dumps(str(root/'vitest.config.ts'))+';\nexport default {...base, test:{...base.test, include:['+json.dumps(str(Path(sys.argv[2])))+']}};\n')
CONFIG
copy_runner() {
  python3 - "$1" "$runner" <<'COPY'
import sys
from pathlib import Path
root=Path.cwd()
text=Path(sys.argv[1]).read_text().replace('role:"user"', 'role:"user" as const').replace('role:"assistant"', 'role:"assistant" as const')
for old,new in [("../lomiChatHarness", "src/test/lomiChatHarness"), ("../vibench/vibench", "src/test/vibench/vibench"), ("../../../scripts/lomi-audit/engine-20261228/scoring", "scripts/lomi-audit/engine-20261228/scoring")]:
    text=text.replace('"'+old+'"', '"'+str(root/new)+'"')
Path(sys.argv[2]).write_text(text)
COPY
}
copy_runner scripts/lomi-audit/engine-20261228/bench.test.tsx
for split in dev holdout; do
  SPLIT="$split" OUT="$out/$split.json" bun run test -- --config "$config" "$runner" --maxWorkers=2
done
for name in turnbench turnscope supportbench speakerbench subsetbench; do
  # Type-only annotations and absolute imports; fixtures/scoring stay intact.
  copy_runner "scripts/lomi-audit/$name.test.tsx"
  OUT="$out/$name.json" bun run test -- --config "$config" "$runner" --maxWorkers=2
  if test "$name" = turnbench; then
    PYTHONDONTWRITEBYTECODE=1 python3 -I scripts/lomi-audit/turnbench.py "$out/$name.json"
  fi
done
