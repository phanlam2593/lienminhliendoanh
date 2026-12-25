import { urgentOf } from "@/lib/lomiUrgent";
import { expect, it } from "vitest";
import { painSiteReply as read } from "@/lib/lomiPainSite";
import { chat } from "./lomiChatHarness";

const calf = read("đau bắp chân trái");
it.each(["chân lạnh tái", "chân trái lạnh ngắt", "bàn chân bị mất cảm giác", "chân không còn cảm giác", "bàn chân biến dạng", "mất cảm giác ở bàn chân"])(
  "Cảnh báo khi bổ sung %s", q => {
    const reply = read(q, calf);
    expect(reply?.urgent).toBe(true);
    expect(reply?.content).toMatch(/cấp cứu/);
  });

it.each(["không sưng nhưng khó thở", "không đau ngực nhưng bị hụt hơi", "không sưng mà tức ngực", "giờ tự nhiên thấy khó thở", "đột nhiên đau ngực"])(
  "Không bỏ sót vế khẳng định %s", q => {
    expect(read(q, calf)?.content).toContain("Gọi 115 ngay");
  });

it.each(["không khó thở nhưng chân sưng to", "chân trái sưng to", "bắp chân sưng đỏ", "chân bị phù", "giờ bên đó sưng"])(
  "Nối đúng vị trí %s", q => expect(read(q, calf)?.content).toMatch(/loại trừ cục máu đông/));

it.each(["không thấy sưng", "không hề sưng", "không bị mất cảm giác", "không hề khó thở", "không sưng cũng không khó thở", "nếu bị khó thở thì sao", "mẹ em khó thở", "tay lạnh tái", "bàn tay mất cảm giác", "sưng ở mắt cá chân", "sưng đầu gối", "mắt bị sưng", "sưng ở môi", "đau bắp chân trái nhưng không hề khó thở", "không đi làm được"])(
  "Không gán cảnh báo sai %s", q => expect(read(q, calf)?.urgent).not.toBe(true));

it.each(["sưng bên phải", "chân phải sưng to", "sưng ở chân phải", "bên phải bị phù"])(
  "Tách bên đau và bên sưng %s", q => {
    const reply = read(q, calf);
    expect(reply?.content).toMatch(/bên trái.*bên phải/);
    expect(reply?.painSite.side).toBe("trái");
  });
it.each(["không thể đặt chân xuống đất", "đi không nổi", "giờ đứng không được", "không thể giẫm chân xuống đất"])(
  "Khó chịu lực %s", q => expect(read(q, read("đau cổ chân"))?.urgent).toBe(true));

const dialogs: [string, RegExp][] = [
  ["đau bắp chân trái|không sưng nhưng khó thở", /Gọi 115 ngay/],
  ["đau bắp chân|không khó thở nhưng chân sưng to", /loại trừ cục máu đông/],
  ["đau bắp chân trái|sưng bên phải", /bên trái.*bên phải/],
  ["đau bắp chân trái và sưng mắt", /bắp chân bên trái.*sưng .*mắt/],
  ["đau bắp chân trái và sưng chân phải", /bên trái.*bên phải/],
  ["đau bắp chân và sưng nướu", /bắp chân.*sưng .*nướu/],
  ["đau cả hai bắp chân", /bắp chân hai bên/],
  ["đau bắp chân hai bên", /bắp chân hai bên/],
  ["đau cổ chân|bàn chân bị mất cảm giác", /cấp cứu/],
  ["đau cánh tay|bàn tay lạnh tái", /cấp cứu/],
  ["đau gót chân|không thể đặt chân xuống đất", /khám gấp/],
  ["đau bắp chân trái|không phải bắp chân mà là gót chân", /gót chân/],
];
it.each(dialogs)("Ngữ cảnh trong chat %s", async (q, expected) => {
  const replies = await chat(q.split("|"), {seed:7});
  expect(replies[replies.length - 1].content).toMatch(expected);
}, 90000);

it.each(["đau bắp chân và sưng mắt", "đau bắp chân và môi bị sưng", "đau răng và sưng chân trái", "đau bắp chân nhưng không sưng", "sưng nướu và đau bắp chân"])(
  "Không ghép dấu hiệu khác vị trí trong luồng khẩn %s", q => expect(urgentOf(q)?.id).not.toBe("dvt"));
it.each(["đau và sưng một bên bắp chân", "bắp chân đau và sưng", "bắp chân đau mà sưng", "đau bắp chân mới sưng", "đau và sưng tại bắp chân", "đau bắp chân trái và sưng chân trái", "sưng mắt và bắp chân đau sưng", "đau bắp chân sau chuyến bay dài"])(
  "Vẫn giữ cảnh báo khi cùng vị trí %s", q => {
    expect(urgentOf(q)?.id).toBe("dvt");
    expect(urgentOf(q)?.head).not.toContain("ngay ngay");
  });
