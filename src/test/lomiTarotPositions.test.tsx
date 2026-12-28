import { it, expect } from "vitest";
import { chat } from "./lomiChatHarness";
import {
  drawForQuestion, drawClarifier, readingCardAt, readingReason, readingNextStep, readingRecap,
  readingText, tarotCard, type TarotDraw,
} from "@/lib/tarot";

const topics = [
  ["Mình có nên nghỉ việc không?", "tiết kiệm"],
  ["Sếp nghĩ gì về mình?", "góp ý"],
  ["Có nên quay lại với người yêu cũ không?", "giữ khoảng cách"],
  ["Người ấy còn yêu mình không?", "từ chối"],
  ["Mình có đậu phỏng vấn không?", "ghi âm"],
];

for (const size of [5, 10]) {
  it.each(topics)(size + " lá theo đúng vị trí và câu hỏi %s", (q, step) => {
    const r = drawForQuestion(q, size + " lá");
    expect(r.cards).toHaveLength(size);
    for (const rev of [false, true]) {
      r.cards.forEach(d => { d.rev = rev; });
      const text = readingText(r, "vi");
      expect(text).not.toMatch(/undefined|hai lựa chọn song song|cả hai hướng/);
      const blocks = text.split("**🃏 ").slice(1);
      expect(blocks).toHaveLength(size);
      for (const [i, block] of blocks.entries()) {
        expect(block).toContain(r.pos![i].vi);
        const line = block.split("\n")[1];
        expect(readingCardAt(r, i)).toContain(line.slice(line.indexOf(". ") + 2));
      }
      const clarify = drawClarifier(r);
      expect(readingReason(clarify)).toContain(tarotCard(r.cards[size - 1].id).name.vi);
      expect(readingNextStep(clarify)).toContain(step);
      expect(readingRecap(clarify)).toContain(text.split("Kết luận**\n")[1].split("\n\n")[0]);
    }
  });
}

it.each([
  [5, "Lá điều ẩn giấu nói gì?", 3],
  [5, "Lá lời khuyên thì sao?", 4],
  [10, "Lá ở vị trí người xung quanh nói gì?", 8],
  [10, "Lá hy vọng và nỗi sợ có ý nghĩa gì?", 9],
  [10, "Lá kết quả nói gì?", 10],
] as const)("trải %i, rút thêm, hỏi theo tên %s", async (size, question, position) => {
  const [draw, , answer, follow] = await chat(["Bói cho mình " + size + " lá về công việc", "Rút thêm", question, "Nếu ngược thì sao?"], { seed: 7 });
  const card = tarotCard((draw.tarot!.cards[position - 1] as TarotDraw).id);
  expect(answer.tarot).toBeUndefined();
  expect(answer.content).toContain("Lá thứ " + position);
  expect(answer.content).toContain(card.name.vi);
  expect(follow.content).toContain(card.rev.vi);
}, 60000);

it.each(["5 lá","10 lá"])("bộ Cốc và Tiền không kéo câu trả lời sang chủ đề khác — %s", shape => {
  const work = drawForQuestion("Mình có nên nghỉ việc không?", shape);
  const love = drawForQuestion("Người ấy còn yêu mình không?", shape);
  for (const rev of [true, false]) {
    [41, 46, 47, 38, 45].forEach((id, i) => {work.cards[i] = {id, rev};});
    [64, 67, 72, 73, 77].forEach((id, i) => {love.cards[i] = {id, rev};});
    expect(readingText(work, "vi")).not.toMatch(/lời tỏ tình|lãng mạn|người cũ|người thứ ba/);
    expect(readingText(love, "vi")).not.toMatch(/tiền bạc, công việc|tài chính trong nhà|tiêu xài quá tay/);
  }
});
