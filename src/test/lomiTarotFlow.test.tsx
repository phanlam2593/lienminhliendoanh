import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { dealTarotPiles, drawClarifier, drawForQuestion, isTarotCancel, isTarotMore, isTarotRedo, isTarotStop, readingText, readingCardAt, tarotCard, TAROT_DECK_SIZE, type TarotDraw } from "@/lib/tarot";

const timeout = 60000;
const start = "Bói cho mình 5 lá về công việc";
it.each(["1 lá", "5 lá", "10 lá", "quá khứ hiện tại tương lai", "3 lá"])("không trùng lá trong cả chuỗi %s", shape => {
  const original = drawForQuestion("Công việc sắp tới thế nào?", shape);
  const ids = new Set(original.cards.map(d => d.id));
  let current = original;
  for (let i = original.cards.length; i < TAROT_DECK_SIZE; i++) {
    current = drawClarifier(current);
    expect(current.original).toBe(original);
    expect(current.cards).toHaveLength(1);
    ids.add(current.cards[0].id);
    expect(ids.size).toBe(i + 1);
  }
  expect(() => drawClarifier(current)).toThrow(RangeError);
});
it.each(["Không biết nên chọn ngành nào", "Không chắc người ấy nghĩ gì", "Thôi việc có tốt không?"])("không huỷ câu hỏi %s", q => {
  expect(isTarotCancel(q)).toBe(false);
});
it.each(["Đừng rút thêm", "Không cần rút lại", "Thôi không bói lại"])("không rút khi từ chối %s", q => {
  expect(isTarotMore(q)).toBe(false);
  expect(isTarotRedo(q)).toBe(false);
});
it("rút thêm rồi hỏi lại lá gốc và bói lại", async () => {
  const r = await chat([start, "Rút thêm 1 lá", "Rút thêm", "Lá thứ năm nói gì?", "Bói lại"], {seed:7});
  expect(r[0].tarot?.cards).toHaveLength(5);
  expect(r[1].tarot?.cards).toHaveLength(1);
  expect(r[2].tarot?.cards).toHaveLength(1);
  const fifth = r[0].tarot!.cards[4] as TarotDraw;
  expect(r[3].content).toContain(tarotCard(fifth.id).name.vi);
  expect(r[3].tarot).toBeUndefined();
  expect(r[4].tarot?.cards).toHaveLength(5);
  expect(r[4].tarot?.question).toBe(r[0].tarot?.question);
}, timeout);
it("xin giải nghĩa lá theo số và chiều giả định", async () => {
  const r = await chat([start, "Lá 2 có ý nghĩa gì?", "Nếu lá thứ 2 ra ngược thì sao?", "Nếu lá thứ hai ra xuôi thì sao?"], {seed:7});
  const second = tarotCard((r[0].tarot!.cards[1] as TarotDraw).id);
  expect(r[1].content).toContain(second.name.vi);
  expect(r[2].content).toContain(second.rev.vi);
  expect(r[3].content).toContain(second.up.vi);
  for (const m of r.slice(1)) expect(m.tarot).toBeUndefined();
}, timeout);
it("trải mười lá không tự chọn một trong hai lá giữa", async () => {
  const r = await chat(["Rút 10 lá về tình cảm", "Lá giữa nói gì?", "Lá thứ 6", "Lá số 11"], {seed:7});
  expect(r[0].tarot?.cards).toHaveLength(10);
  expect(r[1].quick).toEqual(["Lá thứ 5", "Lá thứ 6"]);
  expect(r[2].content).toContain("Lá thứ 6");
  expect(r[3].content).toContain("chỉ có 10 lá");
}, timeout);
it("dừng và không khôi phục bài cũ", async () => {
  const r = await chat([start, "Đừng rút thêm nữa", "Lá thứ 2 nói gì?"], {seed:7});
  expect(r[1].content).toContain("dừng");
  for (const m of r.slice(1)) {
    expect(m.tarotBack).toBeUndefined();
    expect(m.tarotRef).toBeUndefined();
    expect(m.tarot).toBeUndefined();
  }
}, timeout);
it("nhận cách viết tarrot và vẫn kiểm tra giới hạn y khoa", async () => {
  const [r] = await chat(["Bói tarrot xem mình có bị ung thư không?"], {seed:7});
  expect(r.tarot).toBeUndefined();
  expect(r.content).toMatch(/không thể|không chẩn đoán/i);
}, timeout);

it.each([["Trải 5 lá", 5], ["Celtic Cross 10 lá", 10], ["🃏 Trải 5 lá", 5]])("giữ lựa chọn %s sau lá ngày", async (mode, count) => {
  const r = await chat(["Xem tarot", mode, "Công việc", "Rút thêm", "Bói lại"], { seed: 7 });
  expect(r[1].tarotAwait).toBe(true);
  expect(r[2].tarot?.cards).toHaveLength(count);
  expect(r[3].tarot?.cards).toHaveLength(1);
  expect(r[4].tarot?.cards).toHaveLength(count);
}, timeout);

it("hỏi tiếp chiều ngược của lá đã chọn, rồi chuyển sang trào ngược", async () => {
  const r = await chat([start, "Lá thứ hai nói gì?", "Nếu ngược thì sao?", "Trào ngược dạ dày là gì?"], { seed: 7 });
  const cards = r[0].tarot!.cards as TarotDraw[];
  expect(r[2].content).toContain(tarotCard(cards[1].id).name.vi);
  expect(r[2].content).not.toContain("**" + tarotCard(cards[0].id).name.vi + "**");
  expect(r[3].med?.id).toBe("trao-nguoc-da-day-thuc-quan");
}, timeout);

it("không tự tạo tụ bài hoặc rút lại sau khi dừng", async () => {
  const r = await chat([start, "Chị chọn tụ số 3", "Lá thứ 3", "Không xem nữa", "Rút thêm"], { seed: 7 });
  expect(r[1].content).toContain("chưa chia");
  expect(r[1].quick).toContain("Lá thứ 3");
  expect(r[2].content).toContain("Lá thứ 3");
  expect(r[4].tarot).toBeUndefined();
}, timeout);

it.each([
  ["Bói tarot xem bố em bị ngã rồi gọi không tỉnh, có hồi phục được không?", /115/],
  ["Bói tarot bé nhà em chơi một mình, gọi tên không quay lại, có sao không?", /bác sĩ nhi/i],
  ["Bói tarot chồng mình đi nhậu về đập phá, liệu có bỏ được không?", /an toàn|113|bạo lực/],
])("không dự đoán thay đánh giá an toàn %s", async (q, answer) => {
  const [m] = await chat([q], { seed: 7 });
  expect(m.tarot).toBeUndefined();
  expect(m.content).toMatch(answer);
}, timeout);

it("không nhầm dùng với dừng", () => {
  expect(isTarotStop("Dùng Tarot để làm gì?")).toBe(false);
  expect(isTarotStop("Dừng Tarot")).toBe(true);
});

it("đọc đủ 78 lá xuôi và ngược theo đúng vị trí", () => {
  const reading = drawForQuestion("Chuyện học hành thế nào?", "5 lá");
  for (let id = 0; id < TAROT_DECK_SIZE; id++) {
    for (const rev of [false, true]) {
      const card = tarotCard(id);
      reading.cards[4] = { id, rev };
      const answer = readingCardAt(reading, 4);
      expect(answer).toContain(card.name.vi);
      expect(answer).toContain(rev ? card.rev.vi : card.up.vi);
      expect(answer).toContain(reading.pos![4].vi);
    }
  }
});
it("dùng số thứ tự thật cho cả mười vị trí", () => {
  const r = drawForQuestion("Tình cảm của mình?", "10 lá");
  for (const lang of ["vi", "en"] as const) expect(readingText(r, lang)).not.toMatch(/undefined|NaN/);
});
it("rút thêm sau lá hàng ngày không gọi lá bổ sung là lá hôm nay", () => {
  const daily = drawForQuestion("");
  const extra = drawClarifier(daily);
  expect(readingText(extra, "vi")).toContain("Lá làm rõ");
  expect(extra.cards[0].id).not.toBe(daily.cards[0].id);
});

it.each(["Rút thêm tiền từ tài khoản", "Rút lại tin nhắn", "Rút thêm 2 triệu", "Rút lại đơn xin nghỉ việc"])("động từ rút ngoài Tarot %s", q => {
  expect(isTarotMore(q)).toBe(false);
  expect(isTarotRedo(q)).toBe(false);
});
it("hỏi đủ hai phương án trước khi trải bài thay vì gợi ý quán", async () => {
  const [ask, result] = await chat(["Mình đang cân nhắc hai hướng phát triển quán cà phê, đã tính chi phí riêng rồi nhưng muốn thêm góc nhìn biểu tượng, bạn trải Tarot so sánh hai lựa chọn giúp mình được không?", "Nên ở lại công ty hay chuyển việc?"], {seed:7});
  expect(ask.content).toContain("Nên A hay B");
  expect(result.tarot?.kind).toBe("choice");
  expect(result.tarot?.cards).toHaveLength(2);
}, timeout);
it("không so sánh điều trị bằng bài", async () => {
  const [r] = await chat(["Trải Tarot so sánh hai phương án điều trị ung thư"], {seed:7});
  expect(r.tarot).toBeUndefined();
  expect(r.content).not.toContain("Nên A hay B");
}, timeout);

it("hỏi xác nhận khi thiếu dấu, giữ trải cho lượt sau", async () => {
  const [, ask, answer] = await chat([start, "la nao ra nguoc", "Lá nào ra ngược?"], {seed:7});
  expect(ask.quick).toContain("Lá nào ra ngược?");
  expect(answer.content).toContain("ra ngược");
}, timeout);

it.each(["Lá nào đang ngược?", "Những lá nào ra xuôi?"])("liệt kê đúng chiều thực tế %s", async q => {
  const [draw, reply] = await chat([start, q], { seed: 7 });
  const rev = !q.includes("xuôi");
  expect(reply.tarot).toBeUndefined();
  expect(reply.content).toContain(rev ? "ngược" : "xuôi");
  for (const d of draw.tarot!.cards as TarotDraw[])
    expect(reply.content.includes(tarotCard(d.id).name.vi)).toBe(d.rev === rev);
}, timeout);

it.each(["5 lá", "10 lá"])("giải đủ cả trải %s sau khi hỏi riêng và rút thêm", async shape => {
  const [draw, , , answer] = await chat(["Bói cho mình " + shape + " về công việc", "Rút thêm", "Lá thứ hai là gì?", "Nếu tất cả các lá trong trải gốc ra xuôi thì sao?"], {seed:7});
  expect(answer.tarot).toBeUndefined();
  for (const d of draw.tarot!.cards as TarotDraw[]) expect(answer.content).toContain(tarotCard(d.id).up.vi);
  expect(answer.content).not.toContain("các lá còn lại");
  expect(answer.content).not.toContain("Lá ngược không hẳn");
}, timeout);

it("chia ba tụ từ cùng một bộ", () => {
  const piles = dealTarotPiles();
  expect(piles.map(p => p.length)).toEqual([3, 3, 3]);
  expect(new Set(piles.flat().map(d => d.id)).size).toBe(9);
});

it.each([1, 2, 3])("mở đúng tụ %i đã chia sau khi chọn nhầm", async number => {
  const [ask, retry, answer, more] = await chat(["Chia 3 tụ Tarot về công việc", "Tụ 4", number === 2 ? "2" : "Tụ " + number, "Rút thêm"], {seed:7});
  expect(ask.quick).toContain("Tụ 2");
  expect(retry.tarot).toBeUndefined();
  const deal = (ask as typeof ask & {tarotPiles: {piles: TarotDraw[][]}}).tarotPiles;
  expect(answer.tarot?.cards).toEqual(deal.piles[number - 1]);
  expect(answer.content).toContain("Tụ " + number);
  expect(more.tarot?.cards).toHaveLength(1);
  expect(deal.piles.flat().map(d => d.id)).not.toContain((more.tarot!.cards[0] as TarotDraw).id);
}, timeout);

it.each(["Lá 2 và 5 nói gì?", "Lá thứ hai với lá cuối nghĩa là gì?", "Lá 2 và lá 5 và lá 2"])("theo đúng nhóm lá %s", async q => {
  const [draw, answer, next] = await chat([start, q, "Nếu ngược thì sao?"], {seed:7});
  const cards = draw.tarot!.cards as TarotDraw[];
  expect(answer.content.match(/Lá thứ/g)).toHaveLength(2);
  for (const i of [1, 4]) {
    expect(answer.content).toContain(tarotCard(cards[i].id).name.vi);
    expect(next.content).toContain(tarotCard(cards[i].id).rev.vi);
  }
  expect(next.content).not.toContain(tarotCard(cards[0].id).rev.vi);
}, timeout);

it("không đổi chiều thật sau khi hỏi giả định nhiều lá", async () => {
  const [draw, answer, real] = await chat([start, "Nếu lá 1 và 3 đều ngược thì sao?", "Lá nào ra xuôi?"], {seed:7});
  const cards = draw.tarot!.cards as TarotDraw[];
  for (const i of [0, 2]) {
    expect(answer.content).toContain(tarotCard(cards[i].id).rev.vi);
    expect(real.content.includes(tarotCard(cards[i].id).name.vi)).toBe(!cards[i].rev);
  }
}, timeout);

it("hủy chọn tụ không mở bài", async () => {
  const [, stop, later] = await chat(["Tarot chọn tụ", "Thôi không xem nữa", "Tụ 2"], {seed:7});
  expect(stop.tarotAwait).toBeFalsy();
  expect(later.tarot).toBeUndefined();
}, timeout);
