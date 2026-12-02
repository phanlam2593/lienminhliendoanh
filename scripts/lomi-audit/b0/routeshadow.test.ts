// Đo bộ chấm điểm định tuyến (lib/viCore.routeVi) KHÔNG qua chuỗi send: câu cuối của mỗi ca → mảng điểm cao nhất.
// Chạy: CASES=… OUT=… npx vitest run src/test/tmp/routeshadow.test.ts (copy vào src/test/tmp)
import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { preFixVi, readVi, routeVi } from "@/lib/viCore";
import { fixTypos } from "@/lib/lomiRescue";
import { viMixFix } from "@/lib/lomiEnglish";
import { isLooseVi, loadViModel, restoreVi } from "@/lib/lomiViRestore";

it("shadow", async () => {
  await loadViModel();
  const cases = JSON.parse(readFileSync(process.env.CASES!, "utf8"));
  const out = [];
  for (const c of cases) {
    const typed = c.turns[c.turns.length - 1];
    let raw = viMixFix(fixTypos(preFixVi(typed)));
    if (isLooseVi(raw)) raw = restoreVi(raw);
    const r = routeVi(readVi(raw));
    out.push({ id: c.id, top: r.top, margin: r.margin, score: r.score, why: r.why });
  }
  writeFileSync(process.env.OUT!, JSON.stringify(out, null, 0));
}, 600000);
