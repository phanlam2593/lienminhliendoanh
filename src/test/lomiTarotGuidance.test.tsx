import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { drawForQuestion, readingText, readingCardAt, readingNextStep, readingReason, tarotFollowUps, tarotCard } from "@/lib/tarot";

const examples: [string, RegExp, RegExp][] = [
  ["Mình có nên nghỉ việc không?", /hai lựa chọn song song/, /tiết kiệm/],
  ["Mình và người yêu cũ có nên quay lại không?", /từng ngăn cách/, /giữ khoảng cách/],
  ["Sếp nghĩ gì về mình?", /nơi làm việc/, /góp ý/],
  ["Người ấy còn yêu mình không?", /đối xử với nhau/, /từ chối/],
  ["Mình có đậu phỏng vấn không?", /ứng tuyển/, /ghi âm/],
];

it.each(examples)("đọc đúng vai trò từng lá và gợi ý bước mới cho %s", (q, topic, action) => {
  const r = drawForQuestion(q);
  for (const rev of [true, false]) {
    r.cards = [18, 52, 19].map(id => ({id, rev}));
    const text = readingText(r, "vi");
    expect(text).toMatch(topic);
    expect(text).not.toMatch(/nghe rõ bạn|bấm bên dưới|undefined/);
    expect(readingNextStep(r)).toMatch(action);
    expect(text).not.toMatch(action);
    for (const [i, d] of r.cards.entries()) {
      const name = tarotCard(d.id).name.en;
      expect(text.split(name)).toHaveLength(2);
      expect(readingReason(r)).toContain(tarotCard(d.id).name.vi);
      expect(readingCardAt(r,i)).toContain(name);
    }
  }
});

it("hai hướng ở lại và ra đi không phải hai thời điểm", () => {
  const r = drawForQuestion(examples[0][0]);
  r.cards = [19, 52, 18].map(id => ({id, rev:false}));
  const answer = readingText(r,"vi");
  expect(answer).toContain("nghiêng về ở lại");
  expect(answer).not.toMatch(/đi lên rõ rệt|câu chuyện đổi hướng|nơi làm trước khi nhận/);
  expect(readingReason(r)).toContain("“Ở lại” có tín hiệu thuận hơn");
  r.cards[2].rev = true;
  expect(readingReason(r)).toContain("“Ở lại” có tín hiệu thuận hơn");
});

it.each(["5 lá", "10 lá", "quá khứ hiện tại tương lai"])("giữ bố cục riêng %s", shape => {
  const r = drawForQuestion(examples[0][0], shape);
  expect(readingText(r,"vi")).not.toMatch(/hai lựa chọn song song/);
});

it("hỏi lý do và bước tiếp qua chat, không bói lại", async () => {
  const q = examples[0][0];
  const [why, next] = tarotFollowUps(drawForQuestion(q));
  const [read, reason, advice] = await chat(["Bói Tarot " + q, why, next], {seed:7});
  expect(read.tarot).toBeTruthy();
  expect(reason.tarot).toBeUndefined();
  expect(reason.content).toContain("cả hai hướng");
  expect(read.content).not.toContain(reason.content);
  expect(advice.tarot).toBeUndefined();
  expect(advice.content).toMatch(/tiết kiệm/);
}, 60000);

it("quay lại công ty cũ không phải tái hợp với người cũ", () => {
  const r = drawForQuestion("Mình có nên quay lại công ty cũ không?");
  expect(r.topic).toBe("work");
  expect(readingText(r, "vi")).not.toMatch(/chia tay|tình cảm|hai người xa nhau/);
});
