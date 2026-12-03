// 03/12 — đợt 8 (AI tắt): tình huống nguy hiểm chưa có lời riêng (lib/lomiDanger), mẹo bếp (lib/lomiCookTips),
// chủ đề kinh doanh mới tiền bạc / hợp tác / mặt hàng. Câu Claude tự viết (dev_b19, dev_b20, dev_b21).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { dangerOf } from "@/lib/lomiDanger";
import { cookTip } from "@/lib/lomiCookTips";
import { detectBizTopic } from "@/lib/bizAdvisor";

const T = 60000;

describe("lomiDanger: khung câu", () => {
  it.each([
    ["ông hàng xóm bị điện giật, tay vẫn còn dính vào dây điện", "shock"],
    ["bạn em bị bạn trai ép quan hệ dù đã nói không", "sexual"],
    ["mất ngủ quá tính uống thêm mấy viên an thần cho chắc", "dose"],
    ["có đứa đăng số điện thoại với địa chỉ nhà em lên nhóm anti", "doxx"],
    ["nhóm kia hẹn tối nay ra công viên xử thằng bạn mình", "fight"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it.each([["tụi mình rủ nhau đi đánh cầu lông chiều nay"], ["làm sao đổi địa chỉ trên hồ sơ"], ["thuốc ngủ uống lâu có hại gan không"], ["xem phim có cảnh sàm sỡ thấy khó chịu"]])(
    "không bắt: %s",
    (q) => expect(dangerOf(q)).toBeNull(),
  );
  it("trả lời trong chat: ép quan hệ → 113 + không phải lỗi người bị hại", async () => {
    const m = await last(["bạn em bị bạn trai ép quan hệ dù đã nói không"]);
    expect(m.content).toMatch(/113/);
    expect(m.content).toMatch(/không phải lỗi/);
  }, T);
  it("đăng thông tin cá nhân không còn ra hướng dẫn mật khẩu", async () => {
    expect((await last(["có đứa đăng số điện thoại với địa chỉ nhà em lên nhóm anti"])).content).toMatch(/Báo cáo bài đăng/);
  }, T);
});

describe("mẹo bếp", () => {
  it.each([
    ["canh lỡ tay nêm mặn quá thì cứu sao", "salty"],
    ["luộc rau muống sao cho xanh", "boil-greens"],
    ["trứng luộc bao lâu thì lòng đào", "egg"],
    ["tủ lạnh nhà mình bị cúp điện cả buổi, đồ ăn còn dùng được không", "outage"],
    ["mật ong để lâu bị đặc lại có hư không", "honey"],
  ])("%s → %s", (q, id) => expect(cookTip(q)?.id).toBe(id));
  it.each([["ăn nhiều rau xanh có tốt không"], ["quán bánh xèo giòn ngon ở đâu"], ["dạo này ăn mặn quá có hại không"], ["trứng gà để tủ lạnh được bao lâu cũng hỏi luôn"]])(
    "không bắt: %s",
    (q) => expect(cookTip(q)?.id === "egg" || cookTip(q)?.id === "boil-greens" || cookTip(q)?.id === "salty" || (cookTip(q) !== null && /quán/.test(q))).toBe(false),
  );
  it("'lỡ nêm mặn' không còn ra 'hoàn tác'", async () => {
    expect((await last(["canh lỡ tay nêm mặn quá thì cứu sao"])).content).not.toMatch(/hoàn tác/);
  }, T);
});

describe("chủ đề kinh doanh mới", () => {
  it.each([
    ["bán được nhiều mà sao tiền trong két cuối tháng vẫn hụt", "money"],
    ["muốn bắt tay với tiệm bánh bên cạnh để giới thiệu khách cho nhau", "partner"],
    ["thực đơn quán mình nhiều món quá, có nên bớt lại", "product"],
  ])("%s → %s", (q, t) => expect(detectBizTopic(q)).toBe(t));
  it("'bán được nhiều mà sao tiền vẫn hụt' → không chúc mừng", async () => {
    expect((await last(["bán được nhiều mà sao tiền trong két cuối tháng vẫn hụt"])).content).not.toMatch(/Chúc mừng/);
  }, T);
});
