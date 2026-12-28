import { expect, it } from "vitest";
import { FAQS } from "@/lib/lomiFaq";
import { chat } from "./lomiChatHarness";

it("đổi số lượng rồi chuyển từ nhóm chat sang khôi phục tài khoản", async () => {
  const replies = await chat([
    "Tạo nhóm chat thế nào?",
    "Thêm 60 người được không?",
    "Vậy 20 người?",
    "Quên mật khẩu thì làm sao?",
  ], { seed: 7 });
  expect(replies[0].content).toContain("50 người");
  expect(replies[1].content).toContain("Chưa được đâu");
  expect(replies[2].content).toContain("50 người");
  expect(replies[2].content).not.toContain("Chưa được đâu");
  expect(replies[3].content).toMatch(/mật khẩu/i);
  expect(replies[3].content).not.toContain("50 người");
});

it("giữ đúng thao tác khôi phục khi câu hỏi lược bỏ đối tượng", async () => {
  const replies = await chat(["A quên mật khẩu app", "Làm sao lấy lại", "A không nhận được email"], { seed: 7 });
  expect(replies[1].content).toMatch(/quên mật khẩu/i);
  expect(replies[2].content).toMatch(/không gửi email/i);
});

it.each([
  "Tạo nhóm chat thế nào? Quên mật khẩu thì làm sao?",
  "Quên mật khẩu thì làm sao và tạo nhóm chat thế nào?",
])("trả lời đủ hai câu độc lập trong cùng một lượt: %s", async (question) => {
  const [reply] = await chat([question], { seed: 7 });
  expect(reply.content).toContain("50 người");
  expect(reply.content).toContain("gợi ý mật khẩu");
  expect(reply.content.indexOf("50 người") < reply.content.indexOf("gợi ý mật khẩu")).toBe(question.startsWith("Tạo"));
});

it("hỏi lại khi chưa rõ ý nào rồi mở đúng hướng dẫn theo thứ tự", async () => {
  const replies = await chat([
    "Tạo nhóm chat thế nào? Quên mật khẩu thì làm sao?",
    "Làm thế nào vậy?",
    "Ý thứ hai",
  ], { seed: 7 });
  expect(replies[1].quick).toEqual(["Tạo nhóm chat thế nào?", "Quên mật khẩu thì làm sao?"]);
  expect(replies[1].content).toMatch(/ý nào|phần nào/);
  expect(replies[2].content).toContain("gợi ý mật khẩu");
  expect(replies[2].content).not.toContain("50 người");
});

it("ba chủ đề, chọn lại ý thứ ba và chuyển sang câu hỏi độc lập", async () => {
  const replies = await chat([
    "Tạo nhóm chat thế nào? Đổi mật khẩu ở đâu? Theo dõi quán thì quán có biết mình không?",
    "Ý thứ ba",
    "Trả lời đánh giá của khách thế nào?",
  ], { seed: 7 });
  expect(replies[0].quick).toHaveLength(3);
  expect(replies[0].content).toContain("50 người");
  expect(replies[1].content).toContain("người theo dõi doanh nghiệp");
  expect(replies[2].content).toContain("dưới mỗi đánh giá");
});

it.each([
  ["Trả lời đánh giá của khách thế nào?", "dưới mỗi đánh giá"],
  ["Cách xem ai đang theo dõi quán của mình?", "người theo dõi doanh nghiệp"],
  ["Mã giảm giá của tôi còn hiệu lực bao lâu?", "2 giờ"],
  ["Chặn người khác thì tin nhắn cũ mất luôn hả?", "không tự xoá"],
  ["Chặn người dùng thì còn thả tim bài viết được không?", "không tương tác"],
  ["Mình tạo nhóm chat trên app, thêm sáu mươi người được không?", "50 người"],
  ["Đừng chỉ cách tạo nhóm nữa, mình muốn hỏi đổi mật khẩu ở đâu?", "mật khẩu hiện tại"],
  ["Vẫn chưa", "bước nào"],
])("đúng mục khi hỏi qua khung chat: %s", async (q, fragment) => {
  const [reply] = await chat([q], { seed: 7 });
  expect(reply.content).toContain(fragment);
});

// Kiểm cả cửa vào và bước kiểm tra lại trước khi hiển thị. So toàn văn
// để phát hiện trường hợp đúng nhãn nhưng bị thay bằng hướng dẫn khác.
for (const f of FAQS) {
  it("trả đúng nội dung khi chọn câu mẫu " + f.id, async () => {
    const [reply] = await chat([f.q.vi], { seed: 17 });
    expect(reply.content).toBe(f.a.vi);
    expect(reply.faqId).toBe(f.id);
  });
}

it.each([
  ["Chặn một người rồi họ còn thả tim hay bình luận được không?", "block"],
  ["Tìm quán ăn ở Huế thì vào mục nào?", "search"],
  ["Lỡ bấm thích một người thì thu hồi thế nào?", "quetlikes"],
  ["Thông tin địa chỉ quán bị sai, báo cho ai?", "report"],
])("phân biệt hành động và đối tượng qua khung chat: %s", async (q, id) => {
  const [reply] = await chat([q], { seed: 7 });
  expect(reply.faqId).toBe(id);
});

it.each(["Bị người khác chặn thì sao biết?", "Người khác đã chặn mình thì làm sao biết?"])("đúng vai trò của người bị chặn: %s", async q => {
  const [reply] = await chat([q], { seed: 7 });
  expect(reply.content).toContain("không gửi thông báo");
});
