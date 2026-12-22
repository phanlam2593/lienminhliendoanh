import { expect, it } from "vitest";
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
