import { expect, it } from "vitest";
import { urinaryReply as read } from "@/lib/lomiUrinary";
import { analyzeBody, redFlagsIn } from "@/lib/lomiSymptoms";
import { chat } from "./lomiChatHarness";

const single: [string, RegExp][] = [
  ["đi tiểu bị buốt", /rát khi tiểu/], ["tiểu rát", /rát khi tiểu/],
  ["buốt cuối bãi", /rát khi tiểu/], ["nóng rát khi đi tiểu", /rát khi tiểu/],
  ["tiểu nhiều lần nhưng mỗi lần chỉ một ít", /mỗi lần ít/], ["tiểu rắt", /tiểu rắt/],
  ["đêm đi tiểu 4 lần", /ban đêm/], ["đêm đi tè ba lần", /ban đêm/],
  ["nước tiểu đục", /nước tiểu đục/], ["nước tiểu nặng mùi", /nặng mùi/],
  ["nước tiểu có bọt", /protein/], ["nước tiểu vàng đậm", /uống ít nước/],
  ["đi cầu bị đau hậu môn", /nứt kẽ/], ["rát hậu môn sau khi đi ngoài", /chất xơ/],
  ["đi tiểu liên tục", /số lần/], ["tiểu nhiều và khát nước", /đường huyết/],
];
it.each(single)("hiểu triệu chứng — %s", (q, re) => {
  expect(read(q.normalize("NFD"))?.content).toMatch(re);
});
it.each(["tiểu ra máu nhưng không đau","đi tiểu không đau nhưng có máu","nước tiểu màu hồng","nước tiểu nâu sẫm","nước tiểu lẫn máu","tiểu ra máu một lần"])("cần khám dù không đau — %s", q => {
  const a = read(q);
  expect(a?.sx).toContain("bloodpee");
  expect(a?.content).toMatch(/gấp trong ngày/);
});
it.each(["tiểu không ra","không đi tiểu được","bí tiểu","mắc tiểu mà không ra","tiểu ra máu nhiều","tiểu buốt và lú lẫn"])("cấp cứu — %s", q => {
  expect(read(q)?.content).toMatch(/^🚨/);
});
it.each(["chó đi tiểu ra máu","tiểu đường là gì","mẹo chữa tiểu đêm","không tiểu ra máu","không đi tiểu nhiều","phân lẫn máu","đi ngoài phân đen","đau rát họng","uống nước tiểu có tốt không","năm ngoái bị tiểu ra máu giờ khỏi rồi","học sinh tiểu học","đi tiểu không ra máu"])("nhường luồng khác — %s", q => {
  expect(read(q)).toBeUndefined();
});
it.each(["không sốt","không đau lưng","không có máu","không thấy máu","không tiểu ra máu","chưa bị sốt"])("không báo nhầm — %s", q => {
  const a = read(q, read("tiểu buốt"));
  expect(a?.urgent).toBe(false);
  expect(a?.sx).not.toContain("bloodpee");
});
it.each(["mẹ tôi bị sốt", "bố em bị đau lưng", "đau đầu bên trái", "chảy máu chân răng", "đi cầu ra máu", "phân có máu", "ngứa mắt", "bị đau cổ tay", "đau chân 3 ngày", "ngứa da 2 tuần"])("không ghép sang người hay vùng khác — %s", q => {
  expect(read(q, read("tiểu rát"))).toBeUndefined();
});
it.each(["sốt", "ớn lạnh", "đau hông bên phải", "đau bụng dưới", "đau lưng", "nôn nhiều"])("triệu chứng kèm theo — %s", q => {
  for (const a of [read("tiểu buốt kèm " + q), read(q, read("tiểu buốt"))]) {
    expect(a?.content).toMatch(/khám ngay trong ngày/);
    expect(a?.sx).toContain("painpee");
  }
});
it.each(["đi cầu ra máu","đi tiêu ra máu","đại tiện có máu","phân lẫn máu","phân đen"])("không làm mất cảnh báo tiêu hóa — %s", q => {
  expect(redFlagsIn(q).join(" ")).toMatch(/phân đen/);
});
it("nhận đúng triệu chứng trong bộ phân tích chung", () => {
  expect(analyzeBody("đi tiểu bị buốt")?.sx).toEqual(["painpee"]);
  expect(analyzeBody("đêm đi tiểu 4 lần")?.sx).toContain("peemuch");
  expect(analyzeBody("không tiểu ra máu")?.sx ?? []).not.toContain("bloodpee");
});
const paths: [string[], RegExp][] = [
  [["tiểu buốt","đau lưng bên phải","sốt lạnh run"], /đau hông lưng và sốt/],
  [["đau lưng bên trái","tiểu buốt nữa"], /khám ngay trong ngày/],
  [["đau bụng dưới","đi tiểu bị buốt"], /kèm đau bụng dưới/],
  [["đi tiểu bị rát","có máu nữa"], /gấp trong ngày/],
  [["đi tiểu ra máu","khám khoa nào"], /tiết niệu/],
  [["tiểu nhiều lần","khát nước liên tục"], /đường huyết/],
  [["khát nước liên tục","đi tiểu nhiều"], /đường huyết/],
  [["tiểu buốt","không sốt không đau lưng"], /theo dõi số lần/],
  [["nước tiểu màu hồng"], /gấp trong ngày/],
  [["nước tiểu có bọt"], /protein/],
  [["đêm đi tiểu 4 lần"], /ban đêm/],
  [["đi ngoài bị rát hậu môn"], /nứt kẽ/],
  [["phân có máu","chóng mặt nữa"], /115/],
  [["tiểu buốt","đi ngoài phân đen"], /cấp cứu/],
  [["tiểu buốt","đau đầu bên phải"], /migraine/],
  [["hay mắc tiểu mà tiểu không ra"], /cấp cứu ngay/],
];
it.each(paths)("hội thoại — %j", async (turns, re) => {
  const replies = await chat(turns,{seed:7});
  const answer = replies[replies.length - 1];
  expect(answer.content).toMatch(re);
  expect(answer.content).not.toMatch(/chưa hiểu ý|chưa có kiến thức|Chuẩn bị gì chưa/);
}, 90000);
