import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import { chooseTarotTopic, tarotTopicList } from "@/lib/tarotTopics";

it.each([
  "Bói Tarot tình yêu và công việc tháng tới",
  "Xem cho mình tình cảm với sự nghiệp tháng tới nhé",
  "Trải 5 lá về tình duyên, công danh tháng tới",
])("giữ thứ tự và thời gian cho %s", q => {
  const list = tarotTopicList(q, false, "5 lá")!;
  expect(list.names).toEqual(["Tình cảm", "Công việc"]);
  expect(chooseTarotTopic("phần thứ hai", list)?.question).toBe("Công việc của mình tháng tới thế nào?");
});

it.each([
  "Nên chọn tình yêu hay công việc?",
  "Bói xem công việc có ảnh hưởng đến tình cảm không?",
  "Bói tình yêu và sức khỏe",
  "Bói xem mình và người yêu có hợp nhau không?",
  "Không muốn bói tình cảm và công việc",
  "Công việc và tình yêu",
  "Bói tình cảm và tình yêu",
])("không tách nhầm %s", q => {
  expect(tarotTopicList(q, false, "3 lá")).toBeUndefined();
});

it("giữ 5 lá khi chuyển giữa hai chủ đề, không trộn câu hỏi", async () => {
  const [ask, first, second] = await chat(["Bói Tarot 5 lá về tình cảm và công việc tháng tới", "Công việc trước", "Xem tiếp Tình cảm"], {seed:7});
  expect(ask.quick).toEqual(["Tình cảm", "Công việc"]);
  expect(ask.tarot).toBeUndefined();
  expect(first.tarot?.question).toBe("Công việc của mình tháng tới thế nào?");
  expect(first.quick).toContain("Xem tiếp Tình cảm");
  expect(second.tarot?.question).toBe("Tình cảm của mình tháng tới thế nào?");
  for (const m of [first, second]) expect(m.tarot?.cards).toHaveLength(5);
}, 60000);

it("chọn theo số khi đang chờ trải dài", async () => {
  const [, ask, chosen] = await chat(["Trải 10 lá", "Tình yêu, công việc và tài chính", "2"], {seed:7});
  expect(ask.quick).toHaveLength(3);
  expect(chosen.tarot?.question).toMatch(/Công việc/);
  expect(chosen.tarot?.cards).toHaveLength(10);
}, 60000);

it("đính chính giữ số lá và loại ý phủ định", async () => {
  const [, answer] = await chat(["Bói 5 lá về tình cảm", "Không phải tình cảm mà là công việc"], {seed:7});
  expect(answer.tarot?.question).toMatch(/Công việc/);
  expect(answer.tarot?.cards).toHaveLength(5);
  expect(answer.content).not.toMatch(/tình cảm|người ấy/);
}, 60000);

it("đổi sang triệu chứng khi đang chờ chọn chủ đề", async () => {
  const [, answer] = await chat(["Bói Tarot tình yêu và công việc", "Đau lưng thì làm sao?"], {seed:7});
  expect(answer.tarot).toBeUndefined();
  expect(answer.content).toMatch(/đau lưng/i);
}, 60000);

it("giữ phần chưa xem sau khi rút thêm và tóm tắt", async () => {
  const replies = await chat(["Trải 5 lá", "Công việc và học tập tháng sau", "Công việc", "Rút thêm", "Tóm lại là sao?", "Phần còn lại"], {seed:7});
  expect(replies.at(-1)?.tarot?.question).toBe("Học tập của mình tháng sau thế nào?");
  expect(replies.at(-1)?.tarot?.cards).toHaveLength(5);
}, 60000);

it("chọn sai số rồi dừng không rút bài ngoài ý muốn", async () => {
  const [, invalid, stop, after] = await chat(["Bói Tarot công việc và tài chính", "9", "Thôi không xem nữa", "2"], {seed:7});
  expect(invalid.quick).toEqual(["Công việc", "Tài chính"]);
  for (const m of [invalid, stop, after]) expect(m.tarot).toBeUndefined();
}, 60000);
