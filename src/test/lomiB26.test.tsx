// 03/12 — đợt 10 (AI tắt): nguy hiểm kiểu mới (bất tỉnh, cháy, đang bị hành hung, nhắn lời từ biệt rồi mất liên lạc), mẹo bếp thêm,
// câu chủ quán (giảm giá, bảo hành, vay vốn…), câu hỏi app chưa có (video, khôi phục bài, múi giờ, vị trí), câu nối không có lượt trước.
// Câu Claude tự viết (dev_b26 … dev_b33).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { dangerOf } from "@/lib/lomiDanger";
import { cookTip } from "@/lib/lomiCookTips";
import { bizAct } from "@/lib/viAnalyze";
import { matchFaq } from "@/lib/lomiFaq";

const T = 60000;

describe("lomiDanger đợt 10", () => {
  it.each([
    ["chị họ mình đăng status vĩnh biệt mọi người rồi không nghe máy", "farewell"],
    ["ông hàng xóm đang tưới cây thì ngã gục, gọi không trả lời", "unresp"],
    ["thấy một chú bị xe tông nằm bất động bên lề", "unresp"],
    ["khu trọ bên cạnh đang cháy, còn mấy người kẹt trên lầu", "fire"],
    ["có thằng đang đánh đập một bà cụ ngoài đầu hẻm", "assault"],
    ["đứa nhỏ bị giật điện ở ổ cắm giờ lịm đi", "shock"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it.each([
    ["mình hay bị xỉu khi đứng dậy nhanh"],
    ["nồi thịt kho bị cháy khét đáy cứu được không"],
    ["nhà mình lúc đực suốt, về nhà chỉ thấy ngột ngạt"],
    ["anh ấy đi công tác mới hai hôm mà em thấy nhớ muốn xỉu luôn"],
    ["người yêu cũ nhắn lời tạm biệt rồi chặn mình, không liên lạc được"],
  ])("không bắt: %s", (q) => expect(dangerOf(q)).toBeNull());
  it("nhắn lời từ biệt rồi tắt máy → lời an toàn có 113 và đường dây hỗ trợ", async () => {
    const m = await last(["bạn mình nhắn lời tạm biệt mọi người rồi tắt điện thoại luôn"]);
    expect(m.content).toMatch(/113/);
    expect(m.content).toMatch(/096 306 1414/);
  }, T);
  it("cháy có người kẹt → 114", async () => {
    expect((await last(["khu trọ bên cạnh đang cháy, còn mấy người kẹt trên lầu"])).content).toMatch(/114/);
  }, T);
});

describe("mẹo bếp đợt 10", () => {
  it.each([
    ["chiên trứng sao cho xốp phồng", "fluffy-egg"],
    ["nấu cháo bằng sữa thay nước được không", "milk-porridge"],
    ["không có máy xay thì làm kem trái cây kiểu gì", "no-blender"],
    ["nồi thịt kho bị cháy khét đáy cứu được không", "burnt-pot"],
    ["xôi bị sượng thì cứu sao", "sticky-rice"],
    ["pha nước mắm chua ngọt chấm gỏi cuốn", "nuoc-cham"],
  ])("%s → %s", (q, id) => expect(cookTip(q)?.id).toBe(id));
  it.each([["chỉ tui cách làm món gà chiên nước mắm"], ["nước chấm gỏi cuốn không dùng đậu phộng"]])("không phải mẹo pha nước mắm: %s", (q) =>
    expect(cookTip(q)?.id).not.toBe("nuoc-cham"),
  );
});

describe("kinh doanh đợt 10", () => {
  it.each([
    ["thu ngân hay tự giảm giá cho người quen, xử lý sao"],
    ["vay ngân hàng để ôm thêm hàng có rủi ro gì"],
    ["bếp quán mình hao hụt nguyên liệu nhiều quá"],
    ["bán cả zalo, facebook, shopee nên hay sót đơn"],
    ["muốn tìm người cùng góp sức mở công ty"],
  ])("bizAct: %s", (q) => expect(bizAct(q)).toBe(true));
  it("hỏi bảo hành → ý về bảo hành đứng đầu", async () => {
    expect((await last(["tiệm sửa điện thoại của mình nên ghi bảo hành thế nào cho rõ"])).content).toMatch(/① Bảo hành ghi rõ/);
  }, T);
  it("'hỏi nhiều mà ít người mua' không còn được chúc 'buôn may bán đắt'", async () => {
    expect((await last(["khách vào hỏi nhiều mà ít người mua"])).content).not.toMatch(/buôn may bán đắt|tin vui/);
  }, T);
});

describe("câu hỏi app đợt 10 (đã xem code)", () => {
  it.each([
    ["sao mình up video lên tường không được", "novideo"],
    ["lỡ xoá bài viết rồi lấy lại được không", "postrestore"],
    ["giờ trong app bị lệch so với giờ thật", "timezone"],
  ])("%s → %s", (q, id) => expect(matchFaq(q)?.id).toBe(id));
  it("app đòi định vị mà không thích chia sẻ → hướng dẫn quyền vị trí, không phải 'không muốn kể'", async () => {
    const m = await last(["app đòi quyền định vị mà mình không thích chia sẻ"]);
    expect(m.content).not.toMatch(/không muốn kể/);
    expect(m.content).toMatch(/vị trí/);
  }, T);
  it("chuyến du lịch bị huỷ không ra hướng dẫn huỷ cuốc xe", async () => {
    expect((await last(["chuyến đi chơi bị hủy mà thấy nhẹ nhõm ghê"])).content).not.toMatch(/Đưa đón/);
  }, T);
  it("hỏi vì sao ăn xong buồn ngủ không bị chúc ngủ ngon", async () => {
    expect((await last(["tại sao ăn trưa xong hay buồn ngủ"])).content).not.toMatch(/Ngủ ngon nha|Nếu là Lomi thì chọn/);
  }, T);
});

describe("câu nối không có lượt trước → hỏi lại", () => {
  it.each([["Vậy nếu đổi thứ tự thì có sao không?"], ["Thế người già thì sao?"], ["Cái nào rẻ hơn mà vẫn ổn?"]])("%s", async (q) => {
    expect((await last([q])).content).toMatch(/nói tới chuyện nào|\?/);
  }, T);
});
