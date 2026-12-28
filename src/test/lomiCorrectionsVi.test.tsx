import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { bodyDetail } from "@/lib/lomiBodyDetail";
import { drawForQuestion, drawClarifier, readingDiscussion, tarotCard } from "@/lib/tarot";
import { correctedPeriod } from "@/lib/tarotTopics";

const work = "xem tarot 3 lá về công việc tháng tới";
const inspect: [string, RegExp][] = [
  ["lá thứ hai nói gì|ý mình là lá thứ ba", /Lá thứ 3/],
  ["không phải lá đầu mà là lá cuối", /Lá thứ 3/],
  ["so sánh lá đầu với lá cuối", /Lá thứ 1.*\n\nLá thứ 3.*\n\nHai lá/],
  ["lá 1 và lá 3 có mâu thuẫn không", /Hai lá/],
  ["lá thứ hai|còn lá kế tiếp", /Lá thứ 3/],
  ["lá thứ ba|lá trước đó thì sao", /Lá thứ 2/],
  ["lá thứ hai|lá này liên quan gì đến công việc", /Lá thứ 2.*\n\n.*công việc/],
  ["tóm tắt từng lá", /Lá thứ 1.*\nLá thứ 2.*\nLá thứ 3/],
  ["lá nào là lời khuyên", /lời khuyên/],
  ["ý mình là tháng sau chứ không phải tháng này", /tháng tới/],
  ["lá thứ ba|lá kế tiếp", /Trải gốc có 3 lá/],
  ["lá đầu|lá trước đó", /Trải gốc có 3 lá/],
  ["lá thứ 1 và lá thứ 2|lá kế tiếp", /liền kề/],
];
it.each(inspect)("Giữ trải khi đính chính %s", async (path, expected) => {
  const replies = await chat([work, ...path.split("|")], {seed:7});
  const last = replies[replies.length - 1];
  expect(last.tarot).toBeUndefined();
  expect(last.tarotRef?.cards).toEqual(replies[0].tarot?.cards);
  expect(last.content).toMatch(expected);
}, 90000);

it.each([
  ["mình muốn xem tình cảm thay vì công việc", /Tình cảm.*tháng tới/],
  ["ý mình là tháng này chứ không phải tháng sau", /công việc tháng này/],
] as const)("Chỉ thay phần được sửa %s", async (text, expected) => {
  const [,next] = await chat([work, text], {seed:7});
  expect(next.tarot?.question).toMatch(expected);
  expect(next.tarot?.cards).toHaveLength(3);
}, 90000);

const symptoms: [string, RegExp][] = [
  ["đau bụng trên bên trái|ý mình là bên phải", /trên bên phải/],
  ["đau bụng dưới bên trái|không phải bên trái mà là bên phải", /dưới bên phải.*ruột thừa/],
  ["đau bụng trên bên phải|mình nhầm, dưới rốn", /dưới bên phải.*ruột thừa/],
  ["đau bụng trên bên phải|bên trái cơ", /trên bên trái/],
  ["đau bụng|dưới rốn bên trái|kèm táo bón", /táo bón/],
  ["đau bụng|bên trái", /trên hay dưới/],
  ["đau bụng|bên trái|dưới rốn", /dưới bên trái/],
  ["đau bụng|ở trên rốn|bên phải", /trên bên phải/],
  ["đau bụng|ở dưới rốn|bên phải", /dưới bên phải.*ruột thừa/],
  ["đau bụng|ngay dưới xương ức", /trên rốn/],
  ["đau bụng|ngay hạ sườn phải", /trên bên phải/],
  ["đau bụng|sau khi ăn", /sau ăn/],
  ["đau bụng trên bên phải|không sốt nhưng buồn nôn", /phải kèm buồn nôn/],
  ["đau bụng quanh rốn|đau từng cơn", /quanh rốn từng cơn/],
  ["đau bụng quanh rốn|đau liên tục", /quanh rốn liên tục/],
  ["đau bụng trên bên trái|đau sau ăn", /trên bên trái sau ăn/],
  ["đau bụng trên bên phải|có", /trên bên phải sau ăn/],
  ["đau bụng trên bên phải|không", /chưa thấy.*bữa ăn/],
  ["đau bụng dưới bên trái|không", /chưa rõ nguyên nhân/],
  ["đau bụng dưới bên trái|có", /táo bón.*tiêu chảy.*tiểu buốt/],
  ["chóng mặt khi đổi tư thế|tối sầm mắt", /tối sầm mắt/],
  ["chóng mặt khi đổi tư thế|phòng quay", /xoay tròn/],
  ["chóng mặt|không phải xoay tròn mà tối sầm mắt", /tối sầm mắt/],
  ["chóng mặt|kéo dài vài giây", /vài giây/],
  ["chóng mặt|ngồi xuống thì đỡ", /đỡ khi nghỉ/],
];
it.each(symptoms)("Nối chi tiết sức khỏe %s", async (path, expected) => {
  const replies = await chat(path.split("|"), {seed:7});
  const last = replies[replies.length - 1];
  expect(last.content).toMatch(expected);
  expect(last.tarot).toBeUndefined();
}, 90000);

it.each(["trên", "dưới"].flatMap(level => ["trái","phải"].flatMap(side =>
  [level, level + " rốn", "phía " + level].map(phrase => [phrase, "bên " + side, level, side]))))(
  "Vị trí theo cả hai thứ tự %s / %s", (phrase, side, level, direction) => {
    for (const [a,b] of [[phrase,side],[side,phrase]]) {
      const start = bodyDetail(a, {sx:["bellyache"]});
      expect(start).toBeDefined();
      const next = bodyDetail(b, start);
      expect(next?.health.label).toContain(level + " bên " + direction);
      expect(next?.urgent).toBe(level === "dưới" && direction === "phải");
    }
  });
it.each(["mẹ tôi đau bên phải", "đau mắt phải", "không phải", "không sốt", "phía dưới màn hình", "tay trái", "lá bên trái", "xem tarot bên phải"])(
  "Không chuyển vị trí bụng nhầm %s", input => {
    expect(bodyDetail(input, bodyDetail("đau bụng trên bên trái"))).toBeUndefined();
  });
it.each(["có", "không", "đúng rồi"])("Không dùng lại câu hỏi đã trả lời %s", text => {
  const first = bodyDetail("đau bụng trên bên phải");
  const second = bodyDetail(text, first);
  expect(second).toBeDefined();
  expect(bodyDetail(text,second)).toBeUndefined();
});

it.each(["1 lá","3 lá","5 lá","10 lá"])("Thứ tự lá của trải gốc %s", shape => {
  const base = drawForQuestion("Công việc tháng tới", shape);
  for (const r of [base,drawClarifier(base)]) {
    for (let i = 0; i < base.cards.length; i++) {
      const result = readingDiscussion(r, "ý mình là lá thứ " + (i + 1))!;
      expect(result.content).toContain(tarotCard(base.cards[i].id).name.vi);
      expect(result.tarotRef.focusedIndices).toEqual([i]);
      expect(result.tarotRef.cards).toEqual(r.cards);
      const after = readingDiscussion(result.tarotRef, "lá kế tiếp")!;
      if (i + 1 < base.cards.length) expect(after.tarotRef.focusedIndices).toEqual([i+1]);
      else expect(after.content).toMatch(/Trải gốc có/);
    }
  }
});
it.each(["tháng sau mình đi khám", "mẹ tôi đau bụng tháng này", "ý mình là đau đầu", "năm sau thì sao", "lá thứ hai"])(
  "Không tự sửa thời gian %s", input => expect(correctedPeriod(input, "Công việc tháng này")).toBeUndefined());
