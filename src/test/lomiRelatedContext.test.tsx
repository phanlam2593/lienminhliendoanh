import {it,expect} from "vitest";
import {chat,renderChat} from "./lomiChatHarness";
import {FAQS,relatedFaqs,faqById,suggestedFaqChoices} from "@/lib/lomiFaq";
import {fireEvent,waitFor} from "@testing-library/react";

const entry=faqById("forgot")!;
const quick=["forgotnoemail","password"].map(id=>faqById(id)!.q.vi);
const history=[{role:"user" as const,content:entry.q.vi},
  {role:"assistant" as const,content:entry.a.vi,faqId:entry.id,quick}];

it.each(["Cả hai câu","Xem cả hai gợi ý","Mục 2 và mục 1","Từ câu 1 tới câu 2","Gợi ý cuối cùng","Câu hỏi thứ hai","Mục 1 hay mục 2"])("uses the shown suggestions for %s",q=>{
  expect(suggestedFaqChoices(q,quick)).toEqual(quick);
});
it.each(["2","cả hai tay bị đau","2 người","Mẹ tôi muốn xem mục 2","Tôi không chọn câu 2","Gợi ý món ăn","câu 2 và em đau đầu"])("ignores %s",q=>{
  expect(suggestedFaqChoices(q,quick)).toBeUndefined();
});
it.each(["Câu đầu tiên","Cho em xem gợi ý đầu tiên"])("keeps the sibling after %s",async q=>{
  const [a,b,c]=await chat([q,"Câu còn lại thì sao?","Tôi chỉ muốn tâm sự"],{history,seed:7});
  expect(a.faqId).toBe("forgotnoemail");
  expect(a.quick).not.toContain(quick[0]);
  expect(b.faqId).toBe("password");
  expect(c.heartListen).toBe(true);
},120000);
it("keeps order for several related questions",async()=>{
  const [a,b]=await chat(["Mục 2 và mục 1","Bỏ mục 2"],{history,seed:7});
  expect(a.faqSelected).toEqual([1,0]);
  expect(b.faqId).toBe("forgotnoemail");
},120000);
it.each([0,1])("keeps the other choice after tap %i and reload",async index=>{
  const {container}=renderChat(history);
  fireEvent.click(container.querySelectorAll("button[data-quick]")[index]);
  const saved=()=>JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
  await waitFor(()=>expect(saved().at(-1).faqId).toBe(["forgotnoemail","password"][index]),{timeout:30000});
  expect(saved().at(-1).faqOrigin).toEqual(quick);
  const [b]=await chat(["Gợi ý còn lại"],{history:saved(),seed:7});
  expect(b.faqId).toBe(index === 1 ? "forgotnoemail" : "password");
},120000);

it.each(FAQS.filter(f=>relatedFaqs(f).length===2))("keeps old and current choices distinct for $id",f=>{
  const pair=relatedFaqs(f);
  const old=pair.map(x=>x.q.vi);
  for(const current of pair){
    const shown=relatedFaqs(current,2,[f.id]).map(x=>x.q.vi);
    expect(suggestedFaqChoices("Câu hỏi còn lại",shown,old,current.id)).toBe(old);
    if(shown.length) expect(suggestedFaqChoices("Gợi ý đầu",shown,old,current.id)).toBe(shown);
    expect(suggestedFaqChoices("Mục hai và tôi khó thở",shown,old,current.id)).toBeUndefined();
    expect(suggestedFaqChoices("Câu còn lại",shown,old,f.id)).not.toBe(old);
  }
});
it("keeps the other suggestion when typing the exact button text",async()=>{
  const [a,b]=await chat([quick[0],"Câu hỏi còn lại"],{history,seed:7});
  expect(a.faqId).toBe("forgotnoemail");
  expect(b.faqId).toBe("password");
},120000);
