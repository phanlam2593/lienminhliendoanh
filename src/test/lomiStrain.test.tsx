// 04/12 — Kir gửi ảnh: "Hôm qua gồng tay, giờ tay a đau quá" → "Câu này em chưa hiểu ý lắm". Đau một bộ phận ("tay đau quá",
// "tay anh đau") giờ được hiểu là chuyện sức khoẻ; đau cơ sau gắng sức → cách chăm sóc + dấu hiệu tim (đau tay trái kèm tức ngực).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { strainOf } from "@/lib/lomiTriage";

const T = 60000;

describe("đau một bộ phận / căng cơ", () => {
  it.each([["Hôm qua gồng tay, giờ tay a đau quá"], ["hôm qua tập tạ, giờ tay a đau quá"]])("căng cơ: %s", async (q) => {
    const m = await last([q], { tab: "place" });
    expect(m.content).toMatch(/căng cơ/);
    expect(m.content).toMatch(/115/);
  }, T);
  it.each([["tay a đau quá"], ["giờ tay anh đau quá"], ["đau tay quá"]])("hỏi lại đúng hướng sức khoẻ: %s", async (q) => {
    expect((await last([q])).content).toMatch(/chuyện ở \*\*tay\*\*/);
  }, T);
  it("không phải gắng sức thì không vào khung căng cơ", () => {
    expect(strainOf("tay đau quá")).toBe(false);
    expect(strainOf("tập gym xong vui ghê")).toBe(false);
  });
});
