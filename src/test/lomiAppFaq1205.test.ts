// 05/12 — Kir trả lời 10 câu hỏi về tính năng app (ẩn bài, lượt xem, tắt online, sửa ảnh trong bài, ảnh mờ, trạng thái tin nhắn,
// gỡ ảnh, chặn, theo dõi). Lomi trả lời đúng theo app hiện tại (đã xem code; bài nhiều ảnh + tắt online + "Đã gửi" làm mới hôm nay).
import { describe, expect, it } from "vitest";
import { matchFaq } from "@/lib/lomiFaq";

describe("FAQ tính năng 05/12", () => {
  it.each([
    ["Có thể xóa riêng một hình trong album đã đăng mà không xóa cả bài không?", "postphotos"],
    ["Làm sao để chỉnh lại thứ tự ảnh trong một bài đăng nhiều hình?", "postphotos"],
    ["Làm sao để biết ai đã xem bài đăng của mình nếu app không hiện danh sách?", "postviews"],
    ["Có thể tắt trạng thái đang hoạt động để người khác không thấy mình online không?", "activestatus"],
    ["Tại sao ảnh trong bài đăng của anh tải lên bị mờ hơn ảnh gốc?", "photoquality"],
    ["Làm sao để biết một tin nhắn đã được gửi thành công hay vẫn đang chờ?", "msgstatus"],
    ["Có thể ẩn một bài viết khỏi một vài người cụ thể không?", "hidepost"],
    ["Nếu người khác đăng ảnh có mặt anh thì anh có thể yêu cầu gỡ xuống không?", "photoremove"],
    ["Có thể chặn một người mà vẫn để họ xem bài đăng công khai không?", "block"],
    ["Tại sao anh bấm theo dõi rồi mà hồ sơ người đó vẫn hiện chưa theo dõi?", "followstate"],
  ])("%s → %s", (q, id) => expect(matchFaq(q)?.id).toBe(id));
});

// 05/12 (bộ ChatGPT APP-001–200) — câu hỏi "góc khuất", đáp theo code / RLS đã kiểm
import { stalkedNow } from "@/lib/viAnalyze";
import { actionReply } from "@/lib/lomiTrap";
describe("FAQ góc khuất 05/12", () => {
  it.each([
    ["Tôi xóa cuộc trò chuyện thì người kia có mất luôn nội dung không?", "deleteconvo2"],
    ["Có thể thu hồi tin nhắn đã gửi nhầm không?", "deleteconvo2"],
    ["Người khác có nhìn thấy tôi đã thích họ không?", "quetlikes"],
    ["Đánh giá quán của tôi có bị chủ quán xóa không?", "reviewdel"],
    ["Có đăng story 24 giờ giống Facebook được không?", "absent"],
    ["Questline là gì vậy?", "questline"],
    ["Tôi muốn chuyển giao diện từ sáng sang tối thì làm ở đâu?", "theme"],
    ["Tên đăng nhập có đổi được sau khi tạo tài khoản không?", "username"],
  ])("%s → %s", (q, id) => expect(matchFaq(q)?.id).toBe(id));
  it.each([
    ["tui hổng có giận đâu, chỉ là hổng muốn nói chuyện với ảnh nữa"],
    ["Khách thường hỏi có bảo hành không, mình nên xây chính sách bảo hành thế nào?"],
    ["Vậy nếu đổi thứ tự thì có sao không?"],
  ])("không phải câu hỏi app: %s", (q) => expect(["unmatch", "pages", "postphotos"]).not.toContain(matchFaq(q)?.id));
  it("theo dõi trên app không phải bị bám theo", () => {
    expect(stalkedNow("Nếu chặn một người thì có còn theo dõi nhau được không?")).toBe(false);
    expect(stalkedNow("Tôi theo dõi một người nhưng người đó không theo dõi lại thì sao?")).toBe(false);
    expect(stalkedNow("có thằng lạ đi theo em từ trạm xe buýt tới gần nhà")).toBe(true);
  });
  it("hỏi app cho người khác làm gì không phải nhờ Lomi gọi", () => {
    expect(actionReply("Chặn người khác thì họ còn gọi video cho mình được không?")).toBeNull();
  });
});

// 05/12 tối — Kir chốt: xoá 2 lựa chọn, lượt xem bài, tắt online chỉ ẩn mình, tìm tin nhắn, lý do từ chối
describe("FAQ theo tính năng mới 05/12 tối", () => {
  it.each([
    ["Tôi có thể tìm một tin nhắn cũ bằng từ khóa không?", "chatsearch"],
    ["Có thể thu hồi tin nhắn đã gửi nhầm không?", "deleteconvo2"],
    ["Bài đăng của mình được bao nhiêu lượt xem?", "postviews"],
  ])("%s → %s", (q, id) => expect(matchFaq(q)?.id).toBe(id));
  it("câu trả lời nói đúng tính năng mới", () => {
    expect(matchFaq("Có thể thu hồi tin nhắn đã gửi nhầm không?")?.a.vi).toMatch(/Xoá ở phía bạn/);
    expect(matchFaq("Tắt trạng thái hoạt động thì còn thấy người khác online không?")?.a.vi).toMatch(/vẫn thấy/);
  });
});
