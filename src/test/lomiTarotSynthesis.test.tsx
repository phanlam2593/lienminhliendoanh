import {it, expect} from "vitest";
import {chat} from "./lomiChatHarness";
import {drawForQuestion, drawClarifier, readingDiscussion, readingRecap, tarotCard} from "@/lib/tarot";

const prompts = [
  "tóm lại giúp anh cả 5 lá",
  "tổng kết 5 lá này theo câu hỏi ban đầu",
  "giải thích mối liên hệ giữa các lá bài",
  "các lá này có liên quan gì đến câu hỏi của mình",
  "kết luận dựa trên cả 5 lá là gì",
];
it.each(prompts)("trả lời theo trải gốc khi hỏi %s", async follow => {
  const [reading, answer] = await chat(["xem tarot 5 lá xem mình có nên nghỉ việc không",follow], {seed:7});
  const r = reading.tarot!;
  expect(answer.content).toContain(readingRecap(r));
  for (const d of r.cards) expect(answer.content).toContain(tarotCard(d.id).name.vi);
  expect(answer.tarotRef?.cards).toEqual(r.cards);
},90000);

it.each(["lá thứ 2 với lá thứ 4 liên quan thế nào", "so sánh lá thứ hai và lá thứ tư", "lá 2 và lá 4 bổ trợ cho nhau ra sao"])(
  "liên hệ đúng hai lá %s", async follow => {
    const [, answer] = await chat(["xem tarot 5 lá về tình yêu tháng này",follow], {seed:7});
    expect(answer.tarotRef?.focusedIndices).toEqual([1,3]);
    expect(answer.content).toMatch(/Hai lá/);
  },90000);

for (const shape of ["1 lá","3 lá","5 lá","10 lá"]) {
  it.each(["Có nên nghỉ việc không?", "Khi nào tìm được việc mới?", "Có nên liên lạc với người yêu cũ?", "Mình nên làm gì để thi đỗ đại học?", "Làm sao để trả hết nợ?"])(
    "giữ nội dung " + shape + " cho %s", q => {
      const base = drawForQuestion(q,shape);
      for (const r of [base,drawClarifier(base)]) {
        const short = readingDiscussion(r,"tóm tắt ngắn gọn thôi")!;
        expect(readingRecap(base)).toContain(short.content);
        expect(short.content.length).toBeLessThan(readingRecap(base).length);
        const result = readingDiscussion(r,"các lá này liên hệ với nhau thế nào")!;
        expect(result.content).toContain(readingRecap(r));
        expect(result.tarotRef.cards).toEqual(r.cards);
        if (base.cards.length >= 5) for (const d of base.cards)
          expect(result.content).toContain(tarotCard(d.id).name.vi);
      }
    });
}
it.each(["tóm tắt chi tiêu tháng này", "các lá này có liên quan gì đến đau đầu", "giải thích mối liên hệ giữa các bệnh", "tổng kết chuyện học tập năm nay"])(
  "không kéo câu khác về trải cũ %s", q => expect(readingDiscussion(drawForQuestion("Có nên nghỉ việc không?"), q)).toBeUndefined());

it.each([
  ["giải thích từ lá thứ hai đến lá thứ tư", [1,2,3]],
  ["tóm tắt từ lá 3 tới lá cuối cùng", [2,3,4]],
  ["ý mình là lá thứ hai chứ không phải lá thứ ba", [1]],
  ["lá cuối thay vì lá đầu", [4]],
] as const)("giới hạn đúng phạm vi %s", (text, indices) => {
  const base = drawForQuestion("Công việc tháng này thế nào?", "5 lá");
  const result = readingDiscussion(drawClarifier(base), text)!;
  expect(result.tarotRef.focusedIndices).toEqual(indices);
  for (const i of indices) expect(result.content).toContain(tarotCard(base.cards[i].id).name.vi);
});

it("chuyển sang sức khỏe giữa lúc đang xem bài rồi hỏi trải mới", async () => {
  const [, , health, follow, reading, summary] = await chat([
    "xem tarot 5 lá về công việc tháng này", "giải thích từ lá thứ hai đến lá thứ tư",
    "mình bị chảy máu chân răng", "không đánh răng cũng bị",
    "xem tarot 3 lá về tình yêu tháng tới", "các lá này có liên quan gì đến câu hỏi của mình",
  ], {seed:7});
  expect(health.content).toMatch(/nướu/);
  expect(follow.content).toMatch(/tự chảy máu/);
  expect(reading.tarot?.cards).toHaveLength(3);
  expect(summary.tarotRef?.question).toMatch(/tình yêu/);
  expect(summary.content).not.toMatch(/chân răng|công việc tháng này/i);
},90000);

it("không mất trải sau yêu cầu tóm tắt ngắn", async () => {
  const [first, short, pair, range] = await chat([
    "xem tarot 5 lá về công việc tháng tới", "tóm tắt ngắn gọn thôi",
    "lá thứ hai và lá thứ ba có liên quan gì với nhau", "giải thích từ lá 2 đến lá 4",
  ], {seed:7});
  expect(short.tarotRef?.cards).toEqual(first.tarot?.cards);
  expect(pair.tarotRef?.focusedIndices).toEqual([1,2]);
  expect(range.tarotRef?.focusedIndices).toEqual([1,2,3]);
  expect(range.tarotRef?.cards).toEqual(first.tarot?.cards);
},90000);
