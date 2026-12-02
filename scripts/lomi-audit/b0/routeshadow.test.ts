// Đo bộ chấm điểm định tuyến (lib/viCore.routeVi) KHÔNG qua chuỗi send: câu cuối của mỗi ca → mảng điểm cao nhất.
// Chạy: CASES=… OUT=… npx vitest run src/test/tmp/routeshadow.test.ts (copy vào src/test/tmp)
import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { preFixVi, readVi, resetViDocs, routeVi } from "@/lib/viCore";
import { beginViTurn, typedWithAccents } from "@/lib/viMatch";
import { expandTeen } from "@/lib/lomiChat";
import { senseCanon } from "@/lib/lomiSense";
import { fixTypos } from "@/lib/lomiRescue";
import { viMixFix } from "@/lib/lomiEnglish";
import { isLooseVi, loadViModel, restoreVi } from "@/lib/lomiViRestore";

it("shadow", async () => {
  await loadViModel();
  const cases = JSON.parse(readFileSync(process.env.CASES!, "utf8"));
  const out = [];
  for (const c of cases) {
    const typed = c.turns[c.turns.length - 1];
    // (giống send(): đoán dấu + mở lượt của bộ so dấu — luật VN ở chế độ "câu gõ dấu" so đúng chữ người dùng gõ)
    const typedFix = viMixFix(fixTypos(preFixVi(typed)));
    let raw = typedFix;
    if (isLooseVi(raw)) raw = restoreVi(raw);
    const rv0 = restoreVi(typedFix);
    const strict = typedWithAccents(typedFix, rv0);
    const rv = strict ? restoreVi(typedFix, { keepBare: true }) : rv0;
    beginViTurn([rv, expandTeen(rv), senseCanon(expandTeen(rv))], strict);
    resetViDocs();
    const r = routeVi(readVi(raw));
    out.push({ id: c.id, top: r.top, margin: r.margin, score: r.score, why: r.why });
  }
  writeFileSync(process.env.OUT!, JSON.stringify(out, null, 0));
}, 600000);
