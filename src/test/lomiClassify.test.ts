// 03/12: bộ phân loại mảng câu (lib/lomiClassify) phải tính đúng như bản Python (scripts/lomi-classify/train.py) đã dạy.
import { describe, expect, it } from "vitest";
import model from "@/lib/lomiClassModel.json";
import fixture from "./lomiClassify.fixture.json";
import { classProbs, classTop, useClassModel } from "@/lib/lomiClassify";

useClassModel(model as never);

describe("lomiClassify", () => {
  it("xác suất trùng bản Python (đặc trưng + mô hình lượng tử hoá)", () => {
    const cls = (model as { classes: string[] }).classes;
    for (const r of fixture as { t: string; p: number[] }[]) {
      const pr = classProbs(r.t)!;
      cls.forEach((c, i) => expect(pr[c as keyof typeof pr]).toBeCloseTo(r.p[i], 3));
    }
  });
  it.each([
    ["đau họng mấy hôm nay uống gì cho đỡ", "health"],
    ["quán mình vắng khách quá, làm sao kéo khách", "biz"],
    ["rút một lá xem tuần này thế nào", "tarot"],
    ["đổi mật khẩu trong app ở đâu", "faq"],
  ])("%s → %s", (q, k) => expect(classTop(q)?.label).toBe(k));
});
