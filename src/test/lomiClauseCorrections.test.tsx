import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import { bodyDetail } from "@/lib/lomiBodyDetail";
import { correctTarotTopic } from "@/lib/tarotTopics";

it.each([
  ["không chỉ sốt mà còn vàng da", "sốt, vàng da", true],
  ["không phải sốt mà là buồn nôn", "buồn nôn", false],
  ["không sốt hay nôn nhưng lại vàng mắt", "vàng mắt", true],
  ["chưa bị sốt hoặc nôn nhưng có tiểu buốt", "tiểu buốt", true],
  ["không phải táo bón mà tiêu chảy", "tiêu chảy", false],
  ["vừa sốt vừa nôn và còn sốt", "sốt, nôn", true],
])("hiểu đúng phạm vi phủ định %s", (tail, signs, urgent) => {
  const start = "đau bụng trên bên phải";
  const result = bodyDetail(start + " " + tail);
  expect(result?.content.split(".")[0]).toBe("Bạn bị " + start + " kèm " + signs);
  expect(result?.urgent).toBe(urgent);
  expect(bodyDetail(tail, bodyDetail(start))).toEqual(result);
});

it.each(["sốt hay nôn", "sốt nhưng mẹ tôi bị nôn", "không chỉ sốt", "sốt hoặc vàng mắt"])(
  "không gán dấu hiệu chưa xác định %s", tail => {
    expect(bodyDetail(tail, bodyDetail("đau bụng trên bên phải"))).toBeUndefined();
  });

it.each([
  "ý mình là tài chính tuần sau",
  "không phải công việc tháng tới mà là tiền bạc tuần sau",
  "xem tuần sau tài lộc thay vì công việc năm tới",
  "không phải tình yêu, mình hỏi về tài chính tuần sau",
])("chỉ lấy mốc ở vế đính chính %s", text => {
  expect(correctTarotTopic(text)).toEqual({name:"Tài chính", when:"tuần sau"});
});

it.each(["ý mình là công việc tháng tới năm sau", "không phải đau bụng mà là công việc", "ý mình là tình yêu và tiền bạc"])(
  "không tự chọn một chủ đề cho %s", text => expect(correctTarotTopic(text)).toBeUndefined());

it("đổi cả chủ đề và mốc vẫn giữ trải và mục chưa xem", async () => {
  const [, , money, work] = await chat([
    "xem tarot 5 lá về tình yêu tháng này, tài chính tuần sau và công việc năm tới",
    "tình yêu", "ý mình là tài chính tháng sau", "còn lại",
  ], {seed:7});
  expect(money.tarot?.question).toContain("Tài chính của mình tháng sau");
  expect(money.tarot?.cards).toHaveLength(5);
  expect(work.tarot?.question).toContain("Công việc của mình năm tới");
}, 90000);

it("không bỏ dấu hiệu thứ hai trong câu không chỉ ... mà còn", async () => {
  const [reply] = await chat(["đau bụng trên bên phải không chỉ sốt mà còn vàng da"], {seed:7});
  expect(reply.content).toMatch(/sốt, vàng da.*cấp cứu ngay/);
}, 90000);
