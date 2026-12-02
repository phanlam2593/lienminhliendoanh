// 02/12 (B3 + B6): định tuyến theo bằng chứng (app ↔ kinh doanh), câu hỏi nối sau công thức nấu, loại hình "quần áo".
import { describe, expect, it } from "vitest";
import { recipeFollow } from "@/lib/lomiCookFollow";
import { detectBizKind } from "@/lib/bizAdvisor";
import { appIntent, bizAct, feelingStory, notPlaceSeek } from "@/lib/viAnalyze";

const R = "🍳 **Canh chua cá** (khoảng 30 phút):\n• Phi thơm hành";

describe("B6 — câu nối sau công thức", () => {
  it("hỏi thời gian lấy từ công thức", () => expect(recipeFollow("nấu bao lâu thì được", R)).toMatch(/30 phút/));
  it("thiếu nguyên liệu có trong bảng thay thế", () => expect(recipeFollow("không có dứa thì thay bằng gì", R)).toMatch(/cà chua/));
  it("thiếu thứ không có trong bảng → hướng dẫn chung, không bịa", () => expect(recipeFollow("không có lá giang thì sao", R)).toMatch(/lá giang/));
  it("không phải câu nối", () => expect(recipeFollow("hôm nay trời đẹp ghê", R)).toBeNull());
  it("lượt trước không phải công thức", () => expect(recipeFollow("nấu bao lâu", "Chào bạn")).toBeNull());
});

describe("B3 — app ↔ kinh doanh ↔ tìm quán", () => {
  it("nói rõ trong app", () => {
    for (const s of ["tạo trang cho tiệm của mình trên app thế nào", "khách nhập mã PIN ở đâu để nhận ưu đãi của quán tôi", "sao đăng ký doanh nghiệp mà chưa được duyệt"]) expect(appIntent(s), s).toBe(true);
    for (const s of ["quán cơm chị bán qua app giao đồ ăn, tính giá ntn để còn lời", "chạy quảng cáo facebook cho tiệm bánh có hiệu quả không"]) expect(appIntent(s), s).toBe(false);
  });
  it("chuyện làm ăn của người nói", () => {
    for (const s of ["chạy quảng cáo facebook cho tiệm bánh có hiệu quả không", "nên định giá ly trà sữa bao nhiêu cho hợp lý", "mình bán quần áo online", "làm sao để tăng đơn"]) expect(bizAct(s), s).toBe(true);
    expect(bizAct("có người giả làm chủ quán nhắn tin xin tiền")).toBe(false);
  });
  it("kể cảm xúc ở một chỗ không phải tìm chỗ", () => {
    expect(feelingStory("đang ngồi quán cà phê một mình buồn quá")).toBe(true);
    expect(notPlaceSeek("buồn quá, tìm quán nào yên tĩnh ngồi cho đỡ")).toBe(false);
  });
  it("loại hình 'quần áo' (bảng dấu BIZ từng biến 'quần' thành chữ khác)", () => {
    expect(detectBizKind("mình bán quần áo online").type).toBe("shopping");
    expect(detectBizKind("tiệm tạp hoá").type).toBe("shopping");
  });
});

import { bodyComplaint } from "@/lib/viAnalyze";
import { conceptsIn } from "@/lib/viLexicon";
import { normalizeVi } from "@/lib/lomiFaq";
describe("B4b — kể chuyện bộ phận cơ thể khi Lomi bí", () => {
  it("nhận bộ phận + đang kể khó chịu", () => {
    expect(bodyComplaint("tai bé nhà mình cứ chảy nước vàng vàng")).toBe("tai");
    expect(bodyComplaint("lưỡi tôi mấy hôm nay cứ rát rát")).toBe("lưỡi");
  });
  it("không nhận chuyện tình cảm / con vật / đồ vật", () => {
    for (const s of ["tim mình cứ nhói mỗi lần nghĩ tới người ấy", "con mèo nhà mình cứ cào chân bàn", "chân ghế cứ lung lay"]) expect(bodyComplaint(s), s).toBeNull();
  });
  it("cụm cách quãng trong từ điển khái niệm", () => {
    expect(conceptsIn(normalizeVi("tim mình cứ nhói mỗi lần nghĩ tới người ấy")).map((c) => c.id)).toContain("sad");
    expect(conceptsIn(normalizeVi("tim đập nhanh, ngực nhói, khó thở")).map((c) => c.id)).not.toContain("sad");
  });
});
