import {expect,it} from "vitest";
import {resolveSelection} from "@/lib/viReference";
import {chat} from "./lomiChatHarness";
import {exactFaq} from "@/lib/lomiFaq";

const cases:[string,number[]|"ask"|undefined][]=[
  ["Từ mục 2 đến mục 4",[1,2,3]],
  ["Cho em xem câu thứ hai tới câu cuối",[1,2,3]],
  ["Mục 1–3 trừ mục hai",[0,2]],
  ["Ý 2 đến 9","ask"],["mục 3 đến 1","ask"],
  ["Thêm câu hai",[2,0,1]],["Mình muốn thêm mục một và bốn",[2,0,3]],
  ["Bỏ mục 3 đi",[0]],["Loại câu đầu tiên",[2]],
  ["Bỏ câu 1 và 3","ask"],["Bỏ mục 2","ask"],
  ["Đổi mục ba thành mục hai",[1,0]],["Thay câu 1 bằng câu cuối",[2,3]],
  ["Đổi mục 2 sang 4","ask"],["Thêm mục 1 hoặc 2","ask"],
  ["Tôi không muốn bỏ mục 3",undefined],["Từ 2 đến 4 viên",undefined],
  ["Thêm 2 người vào nhóm",undefined],["Đổi mật khẩu từ 1 đến 3 lần",undefined],
  ["Bỏ mục 3 rồi tôi bị đau đầu",undefined],["Mẹ tôi chọn thêm mục 2",undefined],
];
it.each(cases)("edit %s",(q,want)=>expect(resolveSelection(q,4,undefined,[2,0])).toEqual(want));
it.each(["Thêm mục hai","Bỏ mục hai","Đổi mục 1 thành 2"])("needs previous selection %s",q=>{
  expect(resolveSelection(q,3)).toBe("ask");
});
const questions=["Tạo nhóm chat thế nào?","Quên mật khẩu thì làm sao?","Đổi mật khẩu ở đâu?"];
it("edits the current FAQ selection across turns then releases it",async()=>{
  const [,a,b,c,d,e,f]=await chat([questions.join(" "),"Từ câu 1 đến câu 2","Đổi câu 2 thành câu 3","Bỏ câu 1","Thêm mục hai","Tôi chỉ muốn tâm sự","Bỏ câu 2"],{seed:7});
  expect(a.faqSelected).toEqual([0,1]);
  expect(b.faqSelected).toEqual([0,2]);
  expect(c.faqId).toBe(exactFaq(questions[2])!.id);
  expect(d.faqSelected).toEqual([2,1]);
  expect(e.heartListen).toBe(true);
  expect(f.faqId).toBeUndefined();
  expect(f.faqSelected).toBeUndefined();
},120000);

for(const noun of ["ý","phần","mục","câu"]){
  it.each(["cho mình xem","anh muốn chọn","chị hỏi","em chọn"])("preserves order for %s / "+noun,prefix=>{
    for(let size=2;size<=8;size++){
      const all=Array.from({length:size},(_,i)=>i);
      const query=prefix+" từ "+noun+" một đến "+noun+" cuối";
      expect(resolveSelection(query,size)).toEqual(all);
      for(const i of all){
        const part=resolveSelection("bỏ "+noun+" "+(i+1),size,undefined,all);
        const rest=all.filter(x=>x!==i);
        expect(part).toEqual(rest);
        expect(resolveSelection("thêm "+noun+" "+(i+1),size,undefined,rest)).toEqual([...rest,i]);
        expect(all).toHaveLength(size);
      }
    }
  });
}
it("keeps the previous subset after ambiguous edits and prioritizes urgent symptoms",async()=>{
  const [,a,b,c,d]=await chat([questions.join(" "),"mục 3 và 1","bỏ mục 2","bỏ mục 3","Thêm mục 2 nhưng tôi đau ngực khó thở vã mồ hôi"],{seed:9});
  expect(a.faqSelected).toEqual([2,0]);
  expect(b.content).toContain("?");
  expect(c.faqId).toBe(exactFaq(questions[0])!.id);
  expect(d.content).toContain("115");
},120000);
