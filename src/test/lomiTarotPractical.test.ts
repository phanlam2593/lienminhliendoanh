import { expect, it } from "vitest";
import { drawClarifier, drawForQuestion, readingCardAt, readingNextStep, readingReason, readingRecap, readingText, tarotCard } from "@/lib/tarot";

const cases: [string, string, RegExp, RegExp][] = [
  ["Mình có nên xin tăng lương không?", "Đóng góp của bạn", /ngân sách/, /quản lý/],
  ["Mình nên ôn thi thế nào?", "Nền tảng hiện tại", /ôn lại|luyện đề/, /lời giải/],
  ["Mình có đậu đại học không?", "Nền tảng hiện tại", /điểm chính thức/, /lời giải/],
  ["Mình trả hết nợ được không?", "Nguồn tiền trả nợ", /lãi suất/, /thu nhập/],
  ["Có nên vay tiền để đầu tư không?", "Nguồn vốn", /gốc và lãi/, /thu hồi/],
  ["Mình có nên tỏ tình với crush không?", "Điều bạn muốn nói", /cảm xúc/, /từ chối/],
];

for (const count of [1, 3, 5, 10]) {
  it.each(cases)(count + " lá giữ đúng chủ đề qua các lượt — %s", (q, label, conclusion, next) => {
    const r = drawForQuestion(q, count + " lá");
    expect(r.cards).toHaveLength(count);
    if (count === 3) expect(r.pos?.[0].vi).toBe(label);
    for (const rev of [true, false]) {
      r.cards.forEach(d => { d.rev = rev; });
      const text = readingText(r, "vi");
      const verdict = text.split("**🔮 Kết luận**\n")[1].split("\n\n")[0];
      expect(verdict).toMatch(conclusion);
      expect(readingRecap(r)).toContain(verdict);
      const extra = drawClarifier(r);
      expect(readingText(extra, "vi")).toContain(q);
      expect(readingRecap(extra)).toContain(verdict);
      expect(readingNextStep(extra)).toMatch(next);
      expect(readingReason(extra)).toBe(readingReason(r));
      expect(text).not.toMatch(/undefined|nghiêng về NÊN/);
      for (const [i, card] of r.cards.entries()) {
        expect(readingCardAt(r, i)).toContain(tarotCard(card.id).name.vi);
      }
    }
  });
  it(count + " lá tôn trọng yêu cầu ngừng liên lạc", () => {
    const r = drawForQuestion("Em có nên nhắn tin cho người yêu cũ không?", count + " lá, họ nói đừng nhắn nữa");
    expect(readingRecap(r)).toContain("không liên lạc thêm");
    expect(readingNextStep(r)).toContain("Đừng dùng tài khoản khác");
  });
}

it("lá hy vọng không quyết định kết quả xét lương", () => {
  const r = drawForQuestion(cases[0][0], "10 lá");
  r.cards = r.cards.map(() => ({ id: 19, rev: false }));
  r.cards[8].id = 52;
  expect(readingRecap(r)).toContain("đề nghị một buổi");
  r.cards[1].id = 52;
  expect(readingRecap(r)).toContain("chuẩn bị bằng chứng");
});

it.each(["Khi nào mình được tăng lương?", "Nên trả nợ hay đầu tư?", "Mình có đậu phỏng vấn không?", "Mình có nên đầu tư vào bản thân không?"])("không chiếm câu hỏi khác — %s", q => {
  expect(cases.map(c => c[1])).not.toContain(drawForQuestion(q).pos?.[0].vi);
});
