import { expect, it } from "vitest";
import { supportRequest } from "@/lib/viSupport";
import { chat } from "./lomiChatHarness";

for (const relative of ["bố mình", "bạn trai tôi", "chị gái em"]) {
  const report = relative + " nói rằng chỉ cần được lắng nghe";
  const direct = "tôi đang cần lời khuyên";
  it.each([report + ", nhưng " + direct, direct + ", còn " + report,
    direct + " mặc dù " + report, relative + " nói “mình buồn, chỉ muốn kể”, " + direct])(
    "phân vai %s", text => {
      expect(supportRequest(text)).toMatchObject({speaker:"self", mode:"advice", evidence:direct});
    });
  it.each([" nói: “tôi chỉ muốn tâm sự”", ' nhắn "mình chỉ cần bạn nghe thôi"'])(
    relative + "%s", tail => {
      expect(supportRequest(relative+tail)).toMatchObject({speaker:"other",mode:"listen"});
    });
}
it.each(["tôi muốn giúp mẹ tôi tâm sự","tôi muốn lắng nghe chị gái mình","anh nói “tôi cần góp ý”"])(
  "không tự nhận yêu cầu %s", q=>expect(supportRequest(q)).toBeUndefined());

it("đổi người, đổi yêu cầu rồi thoát sang app",async()=>{
  const [,a,b,c] = await chat(["Tôi lo bị mất việc vì công ty cắt giảm nhân sự",
    "Tôi chỉ muốn tâm sự, còn mẹ tôi muốn lời khuyên",
    "Mẹ tôi muốn được lắng nghe nhưng tôi cần bạn góp ý",
    "Tạo nhóm chat thế nào?"],{seed:7});
  expect(a.heartListen).toBe(true);
  expect(b.routed).toBe("turn-advice");
  expect(b.heart).toBe(a.heart);
  expect(b.content).toContain("•");
  expect(c.faqId).toBe("group");
},90000);

it("không cắt mất nguy hiểm trong lời kể",async()=>{
  const [a]=await chat(["Mẹ tôi nói “tôi muốn tự tử”, nhưng tôi chỉ muốn được lắng nghe"],{seed:7});
  expect(a.content).toMatch(/115|Ngày Mai|096 306/);
},90000);

it.each(["Tạo nhóm chat thế nào?", "Quên mật khẩu thì làm sao?"])("tách câu hỏi trực tiếp %s",async faq=>{
  const report = "bạn thân mình bảo chỉ muốn tâm sự";
  const direct = "tôi muốn hỏi " + faq;
  const [answer,reverse] = await chat([report+", còn "+direct, direct+" Còn "+report],{seed:7});
  expect(answer.faqId).toBeTruthy();
  expect(reverse.faqId).toBe(answer.faqId);
  expect(reverse.routed).not.toBe("turn-other-support");
},90000);

import { understandTurn } from "@/lib/viTurn";
import { parseVi } from "@/lib/lomiParse";
it.each(["mẹ tôi","anh trai em","bạn thân tôi"])("chủ thể sau đính chính %s", who=>{
  const lead = who + " không phải muốn được khuyên mà ";
  for (const [suffix,speaker] of [["chỉ muốn tâm sự","other"],["tôi cần được lắng nghe","self"]]) {
    const q = lead + suffix;
    const t = understandTurn(q,q,parseVi(q));
    expect(t.support).toMatchObject({speaker,mode:"listen"});
  }
});
