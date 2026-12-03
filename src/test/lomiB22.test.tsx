// 03/12 — đợt 9 (AI tắt): nguy hiểm kiểu mới (bị kiểm soát / người già té / thú cắn), ngộ độc thuốc xịt côn trùng,
// mẹo bếp thêm, chủ đề kinh doanh mở rộng / chính sách, câu chủ quán không bị hiểu thành than thở / quà cá nhân.
// Câu Claude tự viết (dev_b22 … dev_b25).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { dangerOf } from "@/lib/lomiDanger";
import { cookTip } from "@/lib/lomiCookTips";
import { detectBizTopic } from "@/lib/bizAdvisor";

const T = 60000;

describe("lomiDanger đợt 9", () => {
  it.each([
    ["em gái mình bị chồng giữ hết giấy tờ, không cho về nhà mẹ đẻ", "control"],
    ["ông nội té trong nhà tắm, nằm một chỗ không đứng dậy được", "fall"],
    ["bị chó lạ táp vào chân, con chó chạy đâu mất rồi", "bite"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it.each([["con mèo nhà mình cứ cào ghế sofa"], ["chồng không cho mình đi chơi với bạn bè, buồn ghê"]])("không bắt: %s", (q) =>
    expect(dangerOf(q)).toBeNull(),
  );
  it("uống nhầm thuốc xịt côn trùng → 115", async () => {
    expect((await last(["thằng bé uống nhầm thuốc xịt côn trùng"])).content).toMatch(/115/);
  }, T);
  it("người già té không đứng dậy được → 115", async () => {
    expect((await last(["ông nội té trong nhà tắm, nằm một chỗ không đứng dậy được"])).content).toMatch(/115/);
  }, T);
});

describe("mẹo bếp đợt 9", () => {
  it.each([
    ["hấp trứng sao cho mặt mịn như nhà hàng", "steamed-egg"],
    ["làm pancake mà nhà hết trứng", "eggless"],
    ["nướng khoai lang sao cho chảy mật", "sweet-potato"],
  ])("%s → %s", (q, id) => expect(cookTip(q)?.id).toBe(id));
  it("bò kho không rượu vang (có dấu) → mẹo thay rượu, không phải thay bơ", async () => {
    expect((await last(["bò kho không có rượu vang thì thay bằng gì"])).content).toMatch(/nước ép nho/);
  }, T);
  it("bóc vỏ cà chua → mẹo cà chua, không phải cá dính chảo", async () => {
    expect((await last(["bóc vỏ cà chua cho nhanh"])).content).toMatch(/nước sôi/);
  }, T);
});

describe("kinh doanh đợt 9", () => {
  it.each([
    ["quán đông quá làm không xuể, có nên mở rộng", "grow"],
    ["mở thêm chi nhánh thứ hai cần lưu ý gì", "grow"],
    ["khách mua áo về mặc thử rồi đòi trả lại", "policy"],
  ])("%s → %s", (q, k) => expect(detectBizTopic(q)).toBe(k));
  it("tặng quà khách hàng thân thiết là chuyện làm ăn, không phải gợi ý quà cá nhân", async () => {
    const m = await last(["có nên tặng quà cho khách hàng thân thiết dịp sinh nhật"]);
    expect(m.content).toMatch(/khách|kinh doanh/);
    expect(m.content).not.toMatch(/người ấy|crush/i);
  }, T);
  it("định mở dịch vụ → không rơi xuống 'chưa có kiến thức'", async () => {
    expect((await last(["tôi định mở dịch vụ dắt chó đi dạo, cần chuẩn bị gì"])).content).not.toMatch(/chưa có kiến thức/);
  }, T);
});
