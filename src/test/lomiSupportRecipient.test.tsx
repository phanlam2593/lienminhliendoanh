import { expect, it } from "vitest";
import { understandTurn } from "@/lib/viTurn";
import { parseVi } from "@/lib/lomiParse";
import { decideTurn } from "@/lib/lomiTurnRouter";
import { chat } from "./lomiChatHarness";

function choose(q: string) {
  const frame = understandTurn(q, q, parseVi(q), {layer:"heart", heartTheme:"work", listening:true});
  return decideTurn(frame, true, false);
}

const mixed = [
  "Mẹ tôi cần lời khuyên nhưng tôi chỉ muốn được an ủi",
  "Tôi muốn được động viên còn chị gái tôi muốn nghe lời khuyên",
  "Đồng nghiệp nói “Tôi cần góp ý”, mình chỉ cần được vỗ về",
];
it.each(mixed)("tách đúng người xin an ủi — %s", q => {
  expect(choose(q)).toMatchObject({kind:"support", mode:"comfort", theme:"work"});
});

it.each(["Mẹ tôi cần lời khuyên", "Anh trai tôi muốn được tư vấn", "Bạn thân tôi cần được động viên"])(
  "không áp chuyện công việc của mình cho người khác — %s", q => {
    expect(choose(q)).toMatchObject({kind:"other-support"});
  });

it.each(["Tôi muốn an ủi mẹ tôi", "Mẹ tôi muốn khuyên tôi", "Tôi cần biết cách động viên bạn gái", "Tôi không muốn được an ủi"])(
  "phân biệt người giúp với người nhận — %s", q => {
    expect(choose(q)).not.toMatchObject({kind:"support",mode:"comfort"});
    expect(choose(q)?.kind).not.toBe("other-support");
  });

it("chuyển từ an ủi sang góp ý, rồi thoát mạch khi hỏi về ứng dụng", async () => {
  const [start, comfort, advice, app] = await chat([
    "Mình áp lực vì công việc", mixed[0], "Mình cần bạn góp ý", "Đổi chủ đề nhé, tạo nhóm chat thế nào?",
  ], {seed:7});
  expect(comfort.routed).toBe("turn-comfort");
  expect(comfort.heart).toBe(start.heart);
  expect(comfort.content).not.toMatch(/•|mẹ tôi/iu);
  expect(advice.routed).toBe("turn-advice");
  expect(advice.content).toContain("•");
  expect(app.faqId).toBe("group");
}, 90000);

it("hỏi lại đúng nhu cầu của người thân, không mang theo chuyện công việc", async () => {
  const [, other, comfort] = await chat([
    "Mình áp lực vì công việc", "Mẹ tôi cần lời khuyên", "Anh trai tôi muốn được an ủi",
  ], {seed:7});
  expect(other.routed).toBe("turn-other-support");
  expect(other.content).toMatch(/mẹ.*góp ý/iu);
  expect(other.content).not.toMatch(/công việc|•/iu);
  expect(comfort.content).toMatch(/anh trai.*an ủi/iu);
}, 90000);
