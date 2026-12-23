import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { drawForQuestion, readingText, readingRecap, readingReason, readingCardAt, tarotCard, type TarotDraw } from "@/lib/tarot";

const q = "Bao giờ mình tìm được việc mới?";
const duration = /khoảng \d+–\d+ (?:tuần|tháng)/;
const dateRange = /tháng \d+\/\d{4}(?: đến tháng \d+\/\d{4})?/;

it.each(["1 lá", "3 lá", "5 lá", "10 lá", "quá khứ hiện tại tương lai"])("dùng ngày rút và đúng lá thời điểm của %s", shape => {
  const r = drawForQuestion(q, shape);
  r.at = Date.parse("2024-01-30T17:30:00Z"); // 31/1 ở Việt Nam
  r.cards[r.cards.length - 1] = {id:19, rev:false};
  const text = readingText(r, "vi");
  expect(text.match(/khoảng 1–3 tháng/g)).toHaveLength(1);
  for (const reply of [text, readingRecap(r), readingReason(r), readingCardAt(r,r.cards.length-1)]) {
    expect(reply).toContain("tháng 2/2024 đến tháng 4/2024");
    expect(reply).toContain("Mặt Trời");
  }
});

it.each([
  ["2025-01-31", 19, "tháng 2/2025 đến tháng 4/2025"],
  ["2025-12-31", 19, "tháng 1/2026 đến tháng 3/2026"],
  ["2025-12-15", 22, "tháng 12/2025 đến tháng 1/2026"],
  ["2025-04-01", 22, "trong tháng 4/2025"],
])("tính theo lịch từ %s", (date, id, expected) => {
  const r = drawForQuestion(q);
  r.at = Date.parse(date);
  r.cards[2] = {id, rev:false};
  expect(readingText(r,"vi")).toContain(expected);
});

it("hỏi lại thời điểm sau khi rút thêm vẫn giữ lá và mốc ban đầu", async () => {
  const [first, , when, from, why] = await chat(["Bói Tarot " + q, "Rút thêm", "Vậy khoảng tháng mấy?", "Tính từ ngày nào?", "Vì sao lại là khoảng đó?"], {seed:7});
  const card = tarotCard((first.tarot!.cards[2] as TarotDraw).id);
  for (const reply of [when, from, why]) {
    expect(reply.tarot).toBeUndefined();
    expect(reply.content).toContain(card.name.vi);
    expect(reply.content).toContain(first.content.match(dateRange)?.[0]);
    expect(reply.content).toContain(first.content.match(duration)?.[0]);
  }
}, 60000);

it("không đoán ngày trúng số khi hỏi lại", async () => {
  const [, answer] = await chat(["Bói Tarot khi nào mình trúng số?", "Vậy tháng mấy?"], {seed:7});
  expect(answer.tarot).toBeUndefined();
  expect(answer.content).not.toMatch(duration);
  expect(answer.content).toMatch(/xổ số|trúng số/);
}, 60000);

it.each([
  "Mấy tháng nay mình thất nghiệp, mình có nên đổi ngành không?",
  "Mình chưa bao giờ yêu ai, có nên mở lòng không?",
  "Tháng nào cũng hết tiền, mình nên làm gì?",
  "Năm nào cũng thi trượt, tại sao vậy?",
])("không biến lời kể thành dự đoán thời điểm — %s", question => {
  const r = drawForQuestion(question);
  expect(r.kind).not.toBe("timing");
  expect(readingText(r, "vi")).not.toMatch(duration);
});

it.each([
  "Mấy tháng nay mình chưa có việc, khi nào mới có việc?",
  "Tháng mấy mình tìm được việc?",
  "Bao nhiêu tuần nữa mình có việc mới?",
  "Mấy tuần nữa thì có kết quả phỏng vấn?",
])("đọc câu hỏi thời điểm — %s", question => {
  const r = drawForQuestion(question);
  expect(r.kind).toBe("timing");
  expect(readingText(r, "vi")).toMatch(duration);
});

it("không hứa ngày chính xác và nhường cho câu hỏi mới", async () => {
  const [, exact, other] = await chat(["Bói Tarot " + q, "Chính xác là ngày mấy?", "Đau lưng bao lâu thì đi khám?"], {seed:7});
  expect(exact.content).toContain("không xác định được ngày chính xác");
  expect(other.tarot).toBeUndefined();
  expect(other.content).toMatch(/đau lưng/i);
}, 60000);
