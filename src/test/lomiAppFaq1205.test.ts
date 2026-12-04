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
