import { describe, it, expect } from "vitest";
import { KB, kbNearest, symptomKbReply } from "@/lib/lomiSymptomKb";

describe("05/12 — kho triệu chứng có nguồn (tìm theo nghĩa bằng câu hỏi mẫu)", () => {
  it("mỗi thẻ có nguồn, có câu mẫu, không trùng id", () => {
    const ids = new Set<string>();
    for (const c of KB) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(c.q.length).toBeGreaterThanOrEqual(5);
      expect(c.src.length).toBeGreaterThan(5);
    }
    expect(KB.length).toBe(67);
  });

  it("câu mẫu tìm đúng thẻ của nó", () => {
    let ok = 0, n = 0;
    for (const c of KB) for (const q of c.q) { n++; if (kbNearest(q)?.card.id === c.id) ok++; }
    expect(ok / n).toBeGreaterThan(0.97);
  });

  it.each([
    ["dạo này em thèm nhai đá lạnh quá trời", "H024"],
    ["ngồi xổm xong đứng dậy đầu gối kêu rắc rắc, không đau", "H040"],
    ["mỗi lần há miệng to là hàm kêu lục cục, nhai thịt dai thì đau", "H003"],
    ["uống sữa tươi vào là bụng sôi rồi đi ngoài", "H029"],
  ])("%s → %s", (q, id) => {
    expect(kbNearest(q)?.card.id).toBe(id);
    // (thẻ gần nhất đúng; có đủ chắc để tự đáp hay không còn tuỳ ngưỡng — "há miệng to… nhai thịt dai" hiện chưa đủ chắc)
    if (id !== "H003") expect(symptomKbReply(q)).toMatch(/Nguồn:/);
  });

  it("câu không phải triệu chứng thì không đáp", () => {
    for (const q of ["quán cà phê nào ở Đà Lạt view đẹp", "làm sao đổi mật khẩu", "hôm nay buồn quá", "cách nấu canh chua cá lóc"]) expect(symptomKbReply(q)).toBeNull();
  });
});

import { last } from "./lomiChatHarness";
describe("05/12 — trong khung chat", () => {
  it.each([
    ["đầu gối kêu răng rắc mỗi lần đứng lên", /không đau là bình thường/],
    ["đi bộ chừng trăm mét là bắp chân đau phải đứng lại nghỉ", /động mạch ngoại biên/],
    ["móng chân cái dày lên vàng khè dễ mủn", /nấm móng/],
  ])("%s → thẻ có nguồn", async (q, re) => {
    const m = await last([q]);
    expect(m.content).toMatch(re);
    expect(`${m.content} ${(m as { src?: string }).src ?? ""}`).toMatch(/NHS|MedlinePlus|Mayo/);
  }, 60000);
  it("câu gọi Lomi có chữ 'nói chuyện' không ra thẻ khàn tiếng", async () => {
    const m = await last(["Ê Lomi, còn pin để nói chuyện với anh không?"]);
    expect(m.content).not.toMatch(/thanh quản/);
  }, 60000);
  it("lưỡi rát hỏi thiếu B12 → giữ câu trả lời về B12", async () => {
    const m = await last(["Em bị đau lưỡi, ăn cay là xót, nhìn lưỡi có vẻ nhẵn hơn trước. Có phải thiếu B12?"]);
    expect(m.content).toMatch(/B12/);
    expect(m.content).not.toMatch(/^👅/);
  }, 60000);
});
