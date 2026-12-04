// Tạo lại src/lib/lomiSymptomKbBg.json (độ hiếm mảnh chữ trong câu nói thường): cp scripts/lomi-audit/b0/kbbg.test.ts src/test/tmp/ && npx vitest run src/test/tmp/kbbg.test.ts
// (sau đó bỏ các mảnh có df < 3 cho gọn: xem BAO_CAO §26). Không dùng doclap / gpt_holdout.
import { it } from "vitest"; import fs from "fs"; import { classFeats } from "@/lib/lomiClassify"; import { KB } from "@/lib/lomiSymptomKb";
it("gen", () => {
  const D = "scripts/lomi-audit/b0/"; const skip = /^(doclap|gpt_holdout|dev_kb)/;
  const sents = new Set<string>();
  for (const f of fs.readdirSync(D)) { if (!f.endsWith(".json") || skip.test(f)) continue; let d: unknown; try { d = JSON.parse(fs.readFileSync(D + f, "utf8")); } catch { continue; }
    if (!Array.isArray(d)) continue; for (const x of d as { turns?: string[] }[]) for (const t of x.turns ?? []) if (typeof t === "string") sents.add(t); }
  const want = new Set(KB.flatMap((c) => c.q.flatMap((q) => classFeats(q))));
  const df: Record<string, number> = {};
  for (const s of sents) for (const f of new Set(classFeats(s))) if (want.has(f)) df[f] = (df[f] ?? 0) + 1;
  fs.writeFileSync("src/lib/lomiSymptomKbBg.json", JSON.stringify({ n: sents.size, df }));
  console.log("BG", sents.size, Object.keys(df).length, want.size);
});
