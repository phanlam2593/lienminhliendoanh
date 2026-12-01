#!/bin/bash
# B0 (02/12/2026): đo Lomi KHÔNG có AI trên bộ độc lập (doclap.json) — công tắc AI (lib/lomiAi) mặc định tắt.
# Chạy từ gốc repo: bash scripts/lomi-audit/b0/run_b0.sh   (~3–5 phút)
set -e
cd "$(dirname "$0")/../../.."
D=scripts/lomi-audit/b0
mkdir -p src/test/tmp $D/out
python3 -I $D/gen_doclap.py
cp scripts/lomi-audit/auditrun.test.tsx src/test/tmp/
CASES=$D/doclap.json OUT=$D/out/doclap_run.json npx vitest run src/test/tmp/auditrun.test.tsx > $D/out/log.txt 2>&1
python3 -I $D/score_b0.py "$D/out/doclap_run.json" "$@"
