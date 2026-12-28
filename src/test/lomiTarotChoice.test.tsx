import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { drawForQuestion, readingText, readingRecap, readingReason, tarotCard, type TarotDraw } from "@/lib/tarot";

const question = "Mình nên chọn công ty phần mềm ở Hà Nội hay công ty phần mềm ở Đà Nẵng?";
it.each([
  [question, "Công ty phần mềm ở Hà Nội", "Công ty phần mềm ở Đà Nẵng"],
  ["Nên chọn A hay B?", "A", "B"],
  ["Mình đang phân vân giữa đi làm và học tiếp", "Đi làm", "Học tiếp"],
  ["Nên chọn giữa làm ở nhà và đến văn phòng?", "Làm ở nhà", "Đến văn phòng"],
  ["Giữa ở lại và rời đi, mình nên chọn bên nào?", "Ở lại", "Rời đi"],
  ["Nên ở lại hay đi?", "Ở lại", "Đi"],
])("giữ hai phương án riêng trong %s", (q, a, b) => {
  const r = drawForQuestion(q);
  expect(r.kind).toBe("choice");
  expect(r.pos?.map(p => p.vi)).toEqual([a,b]);
  for (const text of [readingText(r,"vi"), readingReason(r), readingRecap(r)]) {
    expect(text).toContain("“" + a + "”");
    expect(text).toContain("“" + b + "”");
  }
});

it.each([
  "Dạo này hai đứa hay cãi nhau?",
  "Sếp hay phê bình mình?",
  "Tình cảm giữa mình và người ấy thế nào?",
  "Mình nên làm gì khi người yêu hay im lặng?",
  "Có nên chuyển việc hay không?",
])("không tách nhầm hai phương án — %s", q => {
  expect(drawForQuestion(q).kind).not.toBe("choice");
});

it("hỏi từng bên, đổi bên, hỏi chiều ngược rồi so lại", async () => {
  const [first, b, a, reverse, recap] = await chat(["Bói Tarot nên ở lại hay chuyển việc?", "Phương án B thì sao?", "Còn phương án kia?", "Nếu ngược thì sao?", "So sánh lại hai lựa chọn"], {seed:7});
  expect(first.tarot?.kind).toBe("choice");
  const [ca, cb] = (first.tarot!.cards as TarotDraw[]).map(d => tarotCard(d.id));
  expect(b.content).toContain(cb.name.vi);
  expect(a.content).toContain(ca.name.vi);
  expect(reverse.content).toContain(ca.rev.vi);
  expect(recap.content).toMatch(/Ở lại.*Chuyển việc/);
  for (const m of [b,a,reverse,recap]) expect(m.tarot).toBeUndefined();
}, 60000);

it("hỏi đúng tên sau lá bổ sung, không tự bói lại", async () => {
  const [first, , answer] = await chat(["Bói Tarot nên ở lại hay chuyển việc?", "Rút thêm", "Nếu chọn chuyển việc thì sao?"], {seed:7});
  expect(answer.tarot).toBeUndefined();
  expect(answer.content).toContain(tarotCard((first.tarot!.cards[1] as TarotDraw).id).name.vi);
  expect(answer.content).toContain("Chuyển việc");
}, 60000);

it.each([true, false])("cùng chiều vẫn phân biệt hai điều cần cân nhắc, ngược = %s", rev => {
  const r = drawForQuestion(question);
  r.cards = [0,19].map(id => ({id,rev}));
  const blocks = readingText(r,"vi").split("**🃏 ").slice(1);
  expect(blocks).toHaveLength(2);
  const prompts = blocks.map(block => block.split("\n")[1].split(". ").at(-1));
  expect(prompts[0]).not.toEqual(prompts[1]);
});

it("không ghép ba lựa chọn thành hai", () => {
  expect(drawForQuestion("Mình nên chọn A hay B hay C?").kind).not.toBe("choice");
});

it("không hiểu nhầm câu hỏi mới là phương án vừa xem", async () => {
  const [, ask, next] = await chat(["Bói Tarot nên ở lại hay chuyển việc?", "Còn phương án kia?", "Đau lưng thì làm sao?"], {seed:7});
  expect(ask.quick).toEqual(["Phương án A thì sao?", "Phương án B thì sao?"]);
  expect(next.tarot).toBeUndefined();
  expect(next.content).toMatch(/đau lưng/i);
}, 60000);

it("hỏi lại khi có ba hướng, giữ chữ A trong câu trả lời ngắn", async () => {
  const [ask, answer] = await chat(["Bói Tarot mình nên chọn A hay B hay C?", "A hay B?"], {seed:7});
  expect(ask.tarot).toBeUndefined();
  expect(ask.content).toContain("hơn hai phương án");
  expect(answer.tarot?.kind).toBe("choice");
  expect(answer.content).toContain("“A”");
  expect(answer.content).toContain("“B”");
}, 60000);
