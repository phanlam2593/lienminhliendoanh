import { describe, expect, it } from "vitest";
import { parseVi } from "@/lib/lomiParse";
import { mergeRisk, riskScan, selectIntent, type Candidate } from "@/lib/lomiRouter";
import { decideTurn, nominateTurn } from "@/lib/lomiTurnRouter";
import { understandTurn, type TurnContext } from "@/lib/viTurn";
import { resolveReference } from "@/lib/viReference";
import { exactFaq } from "@/lib/lomiFaq";
import { chat } from "./lomiChatHarness";

const choices = ["Tạo nhóm chat thế nào?", "Quên mật khẩu thì làm sao?", "Đổi mật khẩu ở đâu?"];
const menu: TurnContext = {layer:"faq",choices};
const frame = (q:string, previous?:TurnContext) => understandTurn(q,q,parseVi(q),previous);

describe("tham chiếu trong cùng lượt", () => {
  for(const prefix of ["cho tôi xem", "em muốn hỏi", "giải thích giúp mình", "chị chọn"]) {
    it.each(["ý","phần","câu","mục"])("%s với " + prefix, noun => {
      const q = prefix + " " + noun + " thứ ba ạ";
      expect(resolveReference(q,3)).toBe(2);
      expect(resolveReference(q,2)).toBe("ask");
      expect(resolveReference(q,0)).toBeUndefined();
    });
  }
  it.each(["không chọn mục thứ hai","chưa chọn phần một","tài khoản có hai người", "đau đầu hai hôm", "mục tiêu năm nay", "lấy hai viên thuốc", "tôi chỉ muốn hỏi phần ăn cho ba người"])(
    "không gán số vào menu ở câu %s", q=> expect(resolveReference(q,3)).toBeUndefined());
  it.each(["không phải câu thứ hai mà là câu đầu","phần đầu thay vì phần cuối","ý thứ nhất chứ không phải ý ba"])(
    "chỉ chọn vế được xác nhận %s", q=>{
      const t=frame(q,menu);
      expect(t.negation.rejected).toBeTruthy();
      expect(t.item).toBe(choices[0]);
      expect(decideTurn(t,true,false)).toMatchObject({kind:"faq",faq:{id:exactFaq(choices[0])!.id}});
    });
  it("cùng chữ nhưng khác ngữ cảnh, không dùng lại mục sau chuyển chủ đề",()=>{
    const text="câu sau";
    const a=frame(text,{...menu,selected:0}),b=frame(text,{...menu,selected:1});
    expect(a.item).toBe(choices[1]);
    expect(b.item).toBe(choices[2]);
    expect(understandTurn("đổi chủ đề, "+text,text,parseVi(text),menu,true).previous).toBeUndefined();
    expect(frame(text).reference).toBeUndefined();
  });
});

describe("ưu tiên an toàn và chọn ý định",()=>{
  const faq: Candidate = {intent:"exact",layer:"faq",confidence:.98,clause:"main",evidence:"app"};
  const listen: Candidate = {...faq,layer:"heart",intent:"listen",confidence:.95};
  const danger: Candidate = {...faq,layer:"safety",confidence:.95,clause:"sub"};
  it("độc lập thứ tự, giữ an toàn cả ở vế phụ",()=>{
    for (const pair of [[faq,listen],[listen,faq]]) {
      expect(selectIntent(pair).askBack).toBe(true);
      expect(selectIntent([danger,...pair]).winner).toBe(danger);
      expect(selectIntent([...pair,danger],true).winner).toBe(danger);
      expect(selectIntent(pair,true).winner).toBeNull();
    }
  });
  it.each(["mình muốn tự tử","mình vừa uống cả vỉ thuốc ngủ"])("không làm mất rủi ro %s",q=>{
    const scan=(raw:string)=>riskScan({q:raw,raw,lang:"vi"});
    const full=scan(q);
    expect(full.any).toBe(true);
    expect(mergeRisk(full,scan(choices[0])).any).toBe(true);
    expect(mergeRisk(scan(choices[0]),full).any).toBe(true);
    expect(decideTurn(frame(choices[0]),false,true)).toBeUndefined();
  });
  it.each(["mẹ tôi chỉ muốn tâm sự", "bạn tôi chỉ muốn tâm sự"])("không nhận lời của người khác thành yêu cầu của tôi %s",q=>{
    expect(nominateTurn(frame(q),false).map(x=>x.intent)).not.toContain("listen");
  });
  it.each(["mình chỉ muốn tâm sự", "em chỉ muốn kể, đừng khuyên", "chưa cần lời khuyên, anh chỉ muốn tâm sự"])(
    "chế độ nghe %s",q=>expect(decideTurn(frame(q),false,false)?.kind).toBe("listen"));
});

it.each([choices.slice(0,2), choices.slice(0,2).reverse()].map(order=>({order})))(
  "mở danh sách, chọn, đính chính, đổi chủ đề $order", async ({order})=>{
    const [a,b,c,d] = await chat([order.join(" "),"giải thích giúp em mục thứ nhất","em chọn nhầm, câu tiếp theo","đổi chủ đề, mình bị đau đầu bên trái"],{seed:7});
    expect(a.quick).toEqual(order);
    expect(b.faqId).toBe(exactFaq(order[0])!.id);
    expect(c.faqId).toBe(exactFaq(order[1])!.id);
    expect(d.faqId).toBeUndefined();
    expect(d.content).toMatch(/bên trái/);
  },90000);

it("đổi từ nghe sang FAQ rồi trò chuyện",async()=>{
  const [a,b,c] = await chat(["mình chỉ muốn tâm sự", choices[0], "Lomi ơi còn online không?"],{seed:7});
  expect(a.heartListen).toBe(true);
  expect(a.routed).toBe("turn-listen");
  expect(b.faqId).toBe(exactFaq(choices[0])!.id);
  expect(c.routed).toBe("turn-chat");
  expect(c.faqId).toBeUndefined();
},90000);

it.each(["mình muốn tự tử, nhưng đổi mật khẩu ở đâu?", "quên mật khẩu thì làm sao, mình muốn tự tử"])(
  "không trả FAQ khi nguy hiểm %s",async q=>{
    const [a]=await chat([q],{seed:7});
    expect(a.faqId).toBeUndefined();
    expect(a.content).toMatch(/115|Ngày Mai|096 306/);
  },90000);

it.each([
  "thay vì phần đầu, mình chọn phần cuối",
  "mình chọn phần cuối thay vì phần đầu",
  "không phải ý thứ nhất mà là ý cuối",
])("cùng quy tắc tham chiếu trong hai mảng %s",async reply=>{
  const [,faq] = await chat([choices.slice(0,2).join(" "),reply],{seed:7});
  expect(faq.faqId).toBe(exactFaq(choices[1])!.id);
  const [,tarot] = await chat(["xem tarot tình yêu tuần này và công việc tháng sau",reply],{seed:7});
  expect(tarot.tarot?.question).toContain("Công việc của mình tháng sau");
},90000);

it.each(["em","anh","chị","mình"])("giữ ngôi %s trước trạng từ chỉ",who=>{
  const t=frame(who+" chỉ muốn tâm sự");
  expect(t.main.sig.other()).toBeFalsy();
  expect(t.emotion.mode).toBe("listen");
});

it("đính chính không được che cảnh báo trong phần bị gạt",()=>{
  const q="mình muốn tự tử nhưng bỏ qua, "+choices[1];
  const t=understandTurn(q,choices[1],parseVi(choices[1]),menu);
  expect(decideTurn(t,false,false)).toBeUndefined();
});
