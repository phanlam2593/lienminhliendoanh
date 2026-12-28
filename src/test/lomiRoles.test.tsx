import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { blockedReply } from "@/lib/lomiTrap";
import { blockActor } from "@/lib/lomiFaq";
import { bizAct } from "@/lib/viAnalyze";

it.each(["mở lời với mẹ", "mở lòng với người yêu", "mở khóa tài khoản", "mở nhạc", "mở camera", "mở thông báo", "mở hồ sơ"])("không suy ra kinh doanh khi muốn %s", phrase => {
  expect(bizAct("Mình muốn " + phrase)).toBe(false);
});
it.each(["mở shop", "mở quán", "mở tiệm", "mở cửa hàng", "mở lời với mẹ vì định mở quán"])("vẫn nhận ra kế hoạch %s", phrase => {
  expect(bizAct("Mình muốn " + phrase)).toBe(true);
});
it.each(["Bị làm phiền nên chặn người đó được không?", "Bị spam muốn chặn người dùng", "Mình chặn người khác", "Bỏ chặn ở đâu?"])("không đảo vai %s", q => {
  expect(blockActor(q)).toBeNull();
});
it.each(["Bị người ta chặn đường phải làm sao?", "Bị chặn đầu xe ai biết cứu mình không?", "Người ấy chặn mình trên Facebook, sao biết?", "Bị chặn cuộc gọi trên điện thoại", "Cảm giác bị chặn ở họng"])("không suy diễn về iLomi khi %s", q => {
  expect(blockedReply(q)).toBeNull();
});
it.each([
  ["Bị chặn à?", /trong chat.*đăng nhập/],
  ["Người đó vừa chặn mình trên iLomi, làm sao bỏ chặn?", /người đã chặn/],
  ["Làm cách nào nhận ra mình bị chặn?", /không gửi thông báo/],
  ["Tài khoản bị app chặn có lấy lại được không?", /Ban quản trị/],
  ["Bị người khác chặn thì tin nhắn cũ có mất không?", /không tự xoá/],
  ["Chặn người khác thế nào?", /Chặn người dùng/],
])("phân biệt vai trong ứng dụng %s", async (q, expected) => {
  const [reply] = await chat([q], { seed: 7 });
  expect(reply.content).toMatch(expected);
}, 60000);
it("mở lời trong quan hệ", async () => {
  const [reply] = await chat(["Chồg tôi ít chia sẻ quá, nên mở lời kiểu gì?"], { seed: 7 });
  expect(reply.content).not.toMatch(/kinh doanh|quán|bán hàng/);
  expect(reply.content).toMatch(/chồng|chia sẻ|nói chuyện|tâm sự/);
}, 60000);

it("hỏi lại đúng bên chặn rồi giữ đúng vai khi hỏi tiếp", async () => {
  const r = await chat(["Bị chặn à?", "Trong chat", "Còn tin nhắn cũ thì sao?", "Quên mật khẩu thì làm sao?"], { seed: 7 });
  expect(r[1].content).toContain("không gửi thông báo");
  expect(r[2].content).toContain("không tự xoá");
  expect(r[2].content).not.toContain("Cài đặt");
  expect(r[3].content).toContain("mật khẩu");
}, 60000);

it("tách khóa tài khoản khỏi chặn chat", async () => {
  const r = await chat(["Mình bị chặn rồi", "Khi đăng nhập"], { seed: 7 });
  expect(r[1].content).toContain("Ban quản trị");
}, 60000);
