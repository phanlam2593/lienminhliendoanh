import { bizAct } from "@/lib/viAnalyze";
import { expect, it } from "vitest";
import { supportRequest } from "@/lib/viSupport";
import { chat } from "./lomiChatHarness";
import { decideTurn } from "@/lib/lomiTurnRouter";
import { understandTurn } from "@/lib/viTurn";
import { parseVi } from "@/lib/lomiParse";

for (const who of ["tôi", "chị", "mình", "anh"]) {
  it.each(["chưa muốn được tư vấn", "chỉ cần được lắng nghe", "muốn kể một chút, đừng khuyên"])(
    who + " %s", tail => {
      expect(supportRequest(who+" "+tail)).toMatchObject({mode:"listen",person:undefined});
    });
  it.each(["muốn xin lời khuyên", "cần bạn góp ý", "muốn nghe lời khuyên"])(
    who + " %s", tail => {
      const q=who+" "+tail;
      const frame=understandTurn(q,q,parseVi(q),{layer:"heart",heartTheme:"work",listening:true});
      expect(decideTurn(frame,true,false)).toMatchObject({kind:"support",mode:"advice",theme:"work"});
    });
}

it.each(["mình muốn nghe nhạc","hãy chia sẻ vị trí","tôi muốn kể chuyện cười","đừng nghe điện thoại","hôm trước tôi đã từng muốn tâm sự", "mình không cần tâm sự", "chị nói “tôi cần lời khuyên”"])(
  "không gán yêu cầu %s", text=>expect(supportRequest(text)).toBeUndefined());

it.each(["mẹ tôi","anh trai mình","bạn gái em","đồng nghiệp của mình"])(
  "chủ thể %s", who=>{
    const a=supportRequest(who+" chỉ muốn được lắng nghe");
    const b=supportRequest("người muốn được lắng nghe là "+who);
    expect(a?.person).toBeTruthy();
    expect(b?.person).toBe(a?.person);
  });

it.each(["gia đình", "công việc"])("nghe, đổi sang khuyên, rồi trở lại nghe về %s",async topic=>{
  const [a,b,c,d] = await chat(["mình rất áp lực vì chuyện "+topic, "xin đừng vội cho lời khuyên",
    "giờ tôi muốn bạn góp ý", "mình chỉ cần bạn lắng nghe thôi"],{seed:7});
  expect(a.heart).toBeTruthy();
  expect([b.heart,c.heart,d.heart]).toEqual([a.heart,a.heart,a.heart]);
  expect(b.heartListen).toBe(true);
  expect(b.content).not.toContain("•");
  expect(c.routed).toBe("turn-advice");
  expect(c.heartListen).toBeFalsy();
  expect(c.content).toContain("•");
  expect(d.heartListen).toBe(true);
  expect(d.content).not.toBe(b.content);
},90000);

it("không áp dụng sở thích của người khác cho mình",async()=>{
  const [,other,app] = await chat(["mình đang lo lắng chuyện học hành","mẹ tôi chỉ muốn tâm sự","Tạo nhóm chat thế nào?"],{seed:7});
  expect(other.heartListen).toBeFalsy();
  expect(other.content).toContain("mẹ");
  expect(app.faqId).toBe("group");
},90000);

it("không để lựa chọn nghe che mất nguy hiểm",async()=>{
  const [,last]=await chat(["mình chỉ muốn tâm sự","mình chỉ muốn được lắng nghe nhưng mình muốn tự tử"],{seed:7});
  expect(last.content).toMatch(/115|Ngày Mai|096 306/);
},90000);

it.each(["muốn","cần","định","đang"])("phân biệt đại từ và hành động sau %s",verb=>{
  expect(bizAct("tôi "+verb+" bạn giúp")).toBe(false);
  expect(bizAct("tôi "+verb+" bán hoa")).toBe(true);
  expect(bizAct("bạn tôi "+verb+" bán hoa")).toBe(true);
});

it.each(["mình không ngủ được nên cần lời khuyên","chưa tìm ra cách nên tôi muốn bạn góp ý","tôi muốn được khuyên, không phải chỉ lắng nghe"])("phạm vi phủ định %s",text=>{
  expect(supportRequest(text)?.mode).toBe("advice");
});
it.each(["tôi muốn nghe dự báo thời tiết","tôi cần bạn kể chuyện","mẹ tôi nghe tin rồi"])("không tự bật lắng nghe %s",text=>{
  expect(supportRequest(text)).toBeUndefined();
});
