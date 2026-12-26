import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import { bodyDetail } from "@/lib/lomiBodyDetail";
import { chooseTarotTopic, tarotTopicList } from "@/lib/tarotTopics";

it.each([
  ["đau bụng trên bên phải", "sau khi ăn", /sau ăn/],
  ["đau bụng dưới bên trái", "kèm táo bón", /đường tiêu hóa/],
  ["đau bụng trên bên trái", "đã 3 ngày", /3 ngày/],
  ["đau bụng dưới bên trái", "và tiểu buốt", /tiết niệu/],
  ["đau bụng quanh rốn", "từng cơn", /khoảng cách/],
  ["đau bụng quanh rốn", "rồi chuyển xuống bên phải", /viêm ruột thừa/],
  ["đau bụng trên bên phải", "kèm vàng da", /khám gấp/],
  ["đau bụng trên bên phải", "sốt và vàng da", /cấp cứu ngay vì/],
  ["đau bụng quanh rốn", "mỗi cơn khoảng 5 phút", /mỗi cơn khoảng 5 phút/],
])("đọc liền và tách lượt như nhau cho %s %s", (start, tail, pattern) => {
  const full = bodyDetail(start + " " + tail);
  expect(full?.content).toMatch(pattern);
  expect(full).toEqual(bodyDetail(tail, bodyDetail(start)));
});

it.each([
  ["đau bụng dưới bên trái không tiểu buốt", /dưới bên trái/, /tiểu nhiều|kèm tiểu buốt/],
  ["đau bụng dưới bên trái, không sốt nhưng buồn nôn", /trái kèm buồn nôn/, /kèm sốt/],
  ["đau bụng bên trái|dưới rốn kèm tiêu chảy", /dưới bên trái kèm tiêu chảy/, /tiểu nhiều/],
  ["đau bụng trên bên phải|vừa sốt vừa nôn", /sốt, nôn.*khám gấp/, /ruột thừa/],
  ["đau bụng quanh rốn rồi chuyển xuống bên phải", /viêm ruột thừa/, /táo bón/],
  ["chóng mặt khi đứng dậy kèm tối sầm mắt", /tối sầm mắt khi đứng dậy/, /quay đầu/],
  ["chóng mặt khi quay đầu khoảng 10 giây", /10 giây khi quay đầu/, /đứng dậy/],
])("hội thoại sức khỏe %s", async (path, yes, no) => {
  const replies = await chat(path.split("|"), {seed:7});
  const result = replies[replies.length - 1].content;
  expect(result).toMatch(yes);
  expect(result).not.toMatch(no);
}, 90000);

it("giữ mốc từng phần khi chọn ngược thứ tự và đổi chủ đề sau tóm tắt", async () => {
  const [menu, work, , love] = await chat(["xem tarot 5 lá về tình yêu tháng này và công việc tháng tới", "công việc", "tóm lại là sao", "còn lại"], {seed:7});
  expect(menu.quick).toEqual(["Tình cảm tháng này","Công việc tháng tới"]);
  expect(work.tarot?.question).toContain("Công việc của mình tháng tới");
  expect(love.tarot?.question).toContain("Tình cảm của mình tháng này");
  expect(love.tarot?.cards).toHaveLength(5);
}, 90000);

it("chọn mốc khác chỉ cho phần đang xem", async () => {
  const [, love, work] = await chat(["xem tarot tình yêu và công việc tháng tới","tình cảm tháng này","còn lại"], {seed:7});
  expect(love.tarot?.question).toContain("tháng này");
  expect(work.tarot?.question).toContain("Công việc của mình tháng tới");
});

it("tiếp lần lượt các phần chưa xem", () => {
  const list = tarotTopicList("xem tarot tình yêu tháng này, tài chính tuần sau và công việc năm tới", false, "3 lá")!;
  const money = chooseTarotTopic("tài chính", list)!;
  expect(money.question).toContain("tuần sau");
  const love = chooseTarotTopic("tiếp", money.remaining)!;
  expect(love.question).toContain("Tình cảm của mình tháng này");
  expect(chooseTarotTopic("còn lại", love.remaining)?.question).toContain("Công việc của mình năm tới");
});

it("bổ sung thời lượng sau khi đau chuyển vị trí vẫn giữ mức khẩn", () => {
  const moved = bodyDetail("đau bụng quanh rốn rồi chuyển xuống bên phải");
  const follow = bodyDetail("khoảng 2 giờ", moved);
  expect(follow?.urgent).toBe(true);
  expect(follow?.content).toMatch(/ruột thừa/);
});

it("sửa chủ đề trong danh sách giữ mốc riêng và các mục còn lại", async () => {
  const [, , money, work] = await chat([
    "xem tarot tình yêu tháng này, tài chính tuần sau và công việc năm tới",
    "tình yêu", "ý mình là tài chính", "còn lại",
  ], {seed:7});
  expect(money.tarot?.question).toContain("Tài chính của mình tuần sau");
  expect(work.tarot?.question).toContain("Công việc của mình năm tới");
});
