// 04/12 tối — Kir gửi danh sách "thiếu vitamin X → triệu chứng Y" đọc trên mạng. Lomi chỉ nói điều nguồn y khoa (NIH ODS, MedlinePlus, NHS)
// ghi; ý nguồn không ghi (omega-3 → đau vai gáy, vitamin E → rụng tóc, magie → mất ngủ, khoáng → tóc bạc) thì nói thật là chưa có bằng chứng.
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { deficiencyHint, nutrientReply } from "@/lib/lomiDeficiency";

const T = 60000;

describe("dấu hiệu thiếu vi chất có nguồn", () => {
  it("thiếu B12 có dấu hiệu gì → có đau rát miệng / lưỡi, có nguồn, nhắc xét nghiệm", () => {
    const a = nutrientReply("thiếu vitamin B12 thì có dấu hiệu gì")!;
    expect(a).toMatch(/đau rát miệng hoặc lưỡi/);
    expect(a).toMatch(/NIH/);
    expect(a).toMatch(/xét nghiệm máu/);
  });
  it("thiếu vitamin E: nói rõ nguồn không ghi rụng tóc", () => expect(nutrientReply("dấu hiệu thiếu vitamin E là gì")).toMatch(/không ghi rụng tóc/));
  it("lở miệng có phải thiếu vitamin → B12, B6 kèm 'nhiều nguyên nhân khác'", () => {
    const a = nutrientReply("hay bị lở miệng có phải thiếu vitamin không")!;
    expect(a).toMatch(/B12/);
    expect(a).toMatch(/nhiều nguyên nhân khác/);
  });
  it("tóc bạc sớm do thiếu khoáng → chưa có nguồn xác nhận", () => expect(nutrientReply("tóc bạc sớm có phải do thiếu khoáng chất")).toMatch(/chưa tìm thấy nguồn/));
  it("tổng quan liệt kê cả điều mạng nói mà nguồn không ghi", () => expect(nutrientReply("dấu hiệu thiếu vitamin")).toMatch(/omega-3 → đau vai gáy/));
  it("không giành câu không hỏi dấu hiệu thiếu chất", () => {
    expect(nutrientReply("vitamin C có tác dụng gì")).toBeNull();
    expect(nutrientReply("thiếu tiền quá buồn ghê")).toBeNull();
    expect(deficiencyHint("hôm nay trời đẹp")).toBeNull();
  });
  it("trong khung chat: đi vào mảng sức khoẻ", async () => {
    const m = await last(["dấu hiệu thiếu vitamin là gì"]);
    expect(m.content).toMatch(/nguồn y khoa xác nhận/);
    expect(m.health).toBeTruthy();
  }, T);
});
