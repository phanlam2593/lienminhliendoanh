import { expect, it } from "vitest";
import { drawClarifier, drawForQuestion, readingRecap, readingText, tarotCard, type TarotReading } from "@/lib/tarot";
import { chat } from "./lomiChatHarness";

function conclusion(text: string) {
  const answer = text.split("**🔮 Kết luận**\n")[1]?.split("\n\n")[0];
  expect(answer).toBeTruthy();
  return answer;
}

const cases: [string, RegExp][] = [
  ["Bao giờ mình tìm được việc mới?", /khoảng \d+–\d+ (tuần|tháng)/],
  ["Khi nào mình nên chuyển việc?", /mốc tượng trưng/],
  ["Mình nên làm gì để trả hết nợ?", /lãi suất/],
  ["Mình cần làm gì để thi đỗ đại học?", /ôn|học|đề thi/],
  ["Vì sao mình và người ấy hay cãi nhau?", /nguyên nhân/],
  ["Tại sao hai đứa hay giận nhau?", /giả thiết/],
  ["Điều mình cần chú ý lúc này", /gợi bạn chú ý/],
  ["Người ấy nghĩ gì về mình?", /cách họ nhìn nhận/],
  ["Người yêu cũ còn yêu mình không?", /tình cảm của người ấy/],
  ["Có người thứ ba không?", /không thể xác nhận/],
  ["Khi nào mình trúng số?", /KHÔNG thể xác định/],
  ["Nên ở lại hay chuyển việc?", /Ở lại.*Chuyển việc/],
];
it.each(cases)("kết luận đúng dạng câu, tóm lại không đổi ý — %s", (q, pattern) => {
  for (const shape of ["3 lá", "5 lá", "10 lá"]) {
    const r = drawForQuestion(q, shape);
    for (const rev of [false, true]) {
      r.cards.forEach(d => { d.rev = rev; });
      const answer = conclusion(readingText(r, "vi"));
      expect(answer).toMatch(pattern);
      expect(answer).not.toMatch(/chuyện này có thành|có việc hay không|nghiêng về CÓ|undefined/);
      expect(readingRecap(r)).toContain(answer);
      expect(readingRecap(r, true)).toContain(answer);
      expect(readingRecap(drawClarifier(r))).toContain(answer);
    }
  }
});

it("đọc đúng lá thời điểm cuối trải Celtic Cross", () => {
  const r = drawForQuestion("Bao giờ mình tìm được việc mới?", "10 lá");
  const text = readingText(r, "vi");
  expect(conclusion(text)).toContain(tarotCard(r.cards[9].id).name.vi);
  expect(conclusion(text)).toContain(text.match(/khoảng \d+–\d+ (?:tuần|tháng)/)?.[0]);
});

it("so sánh hai lá ở lại và ra đi, không dùng lá lời khuyên để chọn", () => {
  const r: TarotReading = drawForQuestion("Mình có nên nghỉ việc không?");
  r.cards = [19, 52, 0].map(id => ({id, rev:false}));
  expect(readingRecap(r)).toContain("nghiêng về ở lại");
  [r.cards[0], r.cards[1]] = [r.cards[1], r.cards[0]];
  expect(readingRecap(r)).toContain("nghiêng về chuyển việc");
});

it("tóm lại qua khung chat sau khi rút thêm vẫn trả lời câu hỏi gốc", async () => {
  const [first, , recap] = await chat(["Bói Tarot bao giờ mình tìm được việc mới?", "Rút thêm", "Tóm lại là sao?"], {seed:7});
  expect(recap.tarot).toBeUndefined();
  expect(recap.content).toContain(conclusion(first.content));
  expect(recap.content).toContain("Lá bổ sung");
}, 60000);

it("một lá vẫn trả lời câu nên hay chưa nên", () => {
  const r = drawForQuestion("Mình có nên nộp hồ sơ không?", "1 lá");
  expect(r.cards).toHaveLength(1);
  r.cards[0] = {id:19, rev:false};
  expect(conclusion(readingText(r, "vi"))).toContain("nghiêng về NÊN");
  r.cards[0] = {id:52, rev:false};
  expect(conclusion(readingText(r, "vi"))).toContain("nghiêng về CHƯA NÊN");
});
