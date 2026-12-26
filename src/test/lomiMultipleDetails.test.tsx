import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import { bodyDetail } from "@/lib/lomiBodyDetail";
import { chooseTarotTopic, tarotTopicList } from "@/lib/tarotTopics";

it.each([
  "ù tai và nhìn đôi", "ù tai, nhìn đôi", "không chỉ ù tai mà còn nói khó", "vừa buồn nôn vừa không đi vững", "không đau đầu nhưng nói khó",
  "không phải ù tai mà là méo miệng", "nghe kém kèm yếu tay trái", "đứng dậy và không đứng vững",
])("ưu tiên dấu hiệu thần kinh %s", tail => {
  const result = bodyDetail("chóng mặt " + tail);
  expect(result?.urgent).toBe(true);
  expect(result?.content).toMatch(/đột quỵ.*115 ngay/);
  expect(result).toEqual(bodyDetail(tail, {sx:["dizzy"]}));
});

it.each(["không nhìn đôi nhưng ù tai", "ù tai nhưng không nói khó", "ù tai và không bị méo miệng"])(
  "không gán dấu hiệu bị phủ định %s", tail => {
    const result = bodyDetail("chóng mặt " + tail);
    expect(result?.urgent).toBe(false);
    expect(result?.content).toMatch(/^Chóng mặt kèm ù tai có thể/);
  });

it.each(["ù tai nhưng mẹ tôi nói khó", "nhìn đôi hay ù tai", "không nhìn đôi và không nói khó"])(
  "không suy diễn %s", tail => expect(bodyDetail("chóng mặt " + tail)).toBeUndefined());

it.each(["công việc tháng này và tháng sau", "công việc tháng này và sự nghiệp tháng sau"])(
  "giữ hai mốc cho %s", text => {
    const list = tarotTopicList("xem tarot " + text, false, "5 lá")!;
    expect(chooseTarotTopic("công việc", list)).toBeUndefined();
    const pick = chooseTarotTopic("tháng sau", list)!;
    expect(pick.question).toBe("Công việc của mình tháng sau thế nào?");
    expect(chooseTarotTopic("còn lại", pick.remaining)?.question).toBe("Công việc của mình tháng này thế nào?");
  });

it("không tách tuần sau và tuần tới thành hai trải", () => {
  expect(tarotTopicList("xem tarot học tập tuần sau và tuần tới", false, "3 lá")).toBeUndefined();
});

it("chọn theo mốc rồi xem tiếp bằng nút đúng chủ đề", async () => {
  const [menu, clarify, first, second] = await chat(["xem tarot 5 lá về tình yêu tháng này và tháng sau","tình yêu","tháng sau","Xem tiếp Tình cảm tháng này"], {seed:7});
  expect(menu.quick).toEqual(["Tình cảm tháng này","Tình cảm tháng sau"]);
  expect(clarify.quick).toEqual(menu.quick);
  expect(clarify.tarot).toBeUndefined();
  expect(first.tarot?.question).toContain("Tình cảm của mình tháng sau");
  expect(first.quick).toContain("Xem tiếp Tình cảm tháng này");
  expect(second.tarot?.question).toContain("Tình cảm của mình tháng này");
  expect(second.tarot?.cards).toHaveLength(5);
},90000);

it("ưu tiên dấu hiệu nguy hiểm khi bổ sung ở lượt sau", async () => {
  const [, reply] = await chat(["chóng mặt khi quay đầu","ù tai và nhìn đôi"], {seed:7});
  expect(reply.content).toMatch(/ù tai, nhìn đôi.*115 ngay/);
},90000);
