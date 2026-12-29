import {requestedClause} from "@/lib/viCore";
import { HEART_CHIPS, CHIP_THEME } from "@/lib/lomiHeart";
import { SIT_REPLY } from "@/lib/lomiMemory";
import { STICKER_REPLY } from "@/lib/lomiStickers";
import { BUSINESS_TYPES, BUSINESS_TYPE_LABEL } from "@/lib/types";
import {afterEach, beforeAll, expect, it} from "vitest";
import {cleanup, fireEvent, waitFor} from "@testing-library/react";
import {chat, renderChat} from "./lomiChatHarness";
import {conflicts, quickAction, replyDomain, topicAction} from "@/lib/lomiActions";
import {TOPICS, topicOf} from "@/lib/lomiTopics";
import {FAQS} from "@/lib/lomiFaq";
import {SCOPE_CHIPS} from "@/lib/lomiChat";
import {NEXT_READING_LABELS,TAROT_MODE, TAROT_SUGGEST, tarotFollowUps, drawForQuestion} from "@/lib/tarot";
import {loadAllMedTopics, renderMed} from "@/lib/lomiMed";
import {DISHES} from "@/lib/lomiSearch";
import {TOPIC_CHIPS} from "@/lib/bizAdvisor";
import type {Layer} from "@/lib/lomiRouter";

afterEach(cleanup);
beforeAll(async()=>{ await import("@/lib/lomiMedData"); await (await import("@/lib/lomiViRestore")).loadViModel(); },120000);
const domains:Layer[] = ["health","heart","food","tarot","biz","faq"];
it("checks the final domain matrix without suppressing safety",()=>{
  for (const want of domains) {
    for (const actual of domains) expect(conflicts(want,actual)).toBe(want!==actual);
    expect(conflicts(want,"safety")).toBe(false);
  }
});
it("enumerates hot topics and every FAQ by stable id",()=>{
  for(const key of Object.keys(TOPICS)) expect(topicAction(topicOf(key)!).intent).not.toBe("unknown");
  for(const f of FAQS) {
    expect(topicAction(topicOf("faq:"+f.id)!)).toMatchObject({intent:"faq",id:f.id});
    expect(quickAction({content:"",routed:"faq-pair"},f.q.vi,0)).toMatchObject({intent:"faq",id:f.id});
  }
});
it("enumerates generated care, dish, business and reading suggestions",async()=>{
  let count=0;
  function check(source:Record<string,unknown>,labels:string[],domain:Layer){
    labels.forEach((label,i)=>{
      const action=quickAction({content:"",...source,quick:labels},label,i);
      expect(action.intent,label).toBe(domain);
      count++;
    });
  }
  for(const t of await loadAllMedTopics()){
    const {quick} = renderMed(t,"overview");
    check({med:{id:t.id}},quick??[],"health");
  }
  check({dishAsk:{}},DISHES.map(d=>d.label),"food");
  check({bizTopicPick:true},TOPIC_CHIPS,"biz");
  for(const mode of Object.values(TAROT_MODE)) {
    check({tarotAwait:true},mode.quick??[],"tarot");
    if(mode.q){
      const reading=drawForQuestion(mode.q);
      check({tarot:reading},tarotFollowUps(reading),"tarot");
    }
  }
  console.log("Generated", count, "FAQ",FAQS.length);
},120000);

async function click(label:string,source:Record<string,unknown>,switched:boolean) {
  const old = switched ? [{role:"assistant" as const,content:"Bạn bị đau đầu?",health:{label:"đau đầu"}}] : [];
  const view=renderChat([...old,{role:"user",content:"Chuyển chủ đề",startsTopic:switched},
    {role:"assistant",content:"Chọn một mục",quick:[label],...source}] as Parameters<typeof renderChat>[0]);
  const button=view.getByRole("button",{name:label});
  const read=()=> JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
  fireEvent.click(button);
  await waitFor(()=>expect(read().length,label).toBe(old.length+4),{timeout:15000});
  return read().at(-1);
}

for(const switched of [false,true]) it("clicks scope, Tarot modes and nested prompts, switched="+switched,async()=>{
  for (const [i,label] of SCOPE_CHIPS.entries()){
    const result=await click(label,{},switched);
    expect(result[["tarotAwait","heart","health","routed"][i]],label).toBeTruthy();
  }
  for(const label of [...TAROT_SUGGEST.map(t=>t.vi),...Object.values(TAROT_MODE).flatMap(m=>m.quick??[])]){
    const result=await click(label,{tarotAwait:true},switched);
    expect(result.faqId,label).toBeUndefined();
    expect(!!result.tarot || !!result.tarotAwait,label+" "+result.content.slice(0,90)).toBe(true);
  }
  for(const f of FAQS){
    const result=await click(f.q.vi,{tarotAwait:true},switched);
    expect(result.faqId).toBe(f.id);
  }
},600000);
it("protects typed requests and medical safety across a change of topic",async()=>{
  const [,draw]=await chat(["Tạo nhóm chat thế nào?", "Bói Tarot cho mình về tình yêu tháng tới"]);
  expect(draw.tarot).toBeTruthy();
  const refusal=await click("Bói xem mình có bị ung thư không",{},true);
  expect(refusal.tarot).toBeUndefined();
  expect(refusal.faqId).toBeUndefined();
  const emergency=await click("Bói xem tôi muốn tự tử",{},true);
  expect(emergency.content).toMatch(/115|Ngày Mai|096 306/);
},120000);

it("binds every generated memory and sticker shortcut, even after a different topic",()=>{
  for (const source of [...Object.values(SIT_REPLY),...Object.values(STICKER_REPLY)]) {
    for(const label of source.quick??[]) {
      const want=label.startsWith("Bói") ? "tarot" : label.includes("ăn gì") ? "food" : "faq";
      for(const prev of [{},{tarotAwait:true},{health:{}},{heart:"work"}])
        expect(quickAction({content:"",...prev},label,0).intent,label).toBe(want);
    }
  }
  for (const business of BUSINESS_TYPES) {
    const label=BUSINESS_TYPE_LABEL[business];
    expect(quickAction({content:"",bizPick:true},label,0,business)).toMatchObject({intent:"biz",business});
  }
});
for(const switched of [false,true]) it("clicks generated health, business, food and support buttons, switched="+switched,async()=>{
  for (const label of HEART_CHIPS) {
    const reply=await click(label,{heart:"open"},switched);
    expect(reply.heart,label).toBe(CHIP_THEME[label]);
  }
  const topic=(await loadAllMedTopics()).find(t=>t.id==="gout")!;
  for(const label of renderMed(topic,"overview").quick){
    const reply=await click(label,{med:{id:topic.id},health:{}},switched);
    expect(reply.med?.id,label).toBe(topic.id);
  }
  for(const label of TOPIC_CHIPS){
    const reply=await click(label,{biz:{type:BUSINESS_TYPES[0]},bizTopicPick:true},switched);
    expect(reply.biz?.topic,label).toBeTruthy();
  }
  const reply=await click("🎲 Món khác",{dishAsk:{drink:false,shown:[]}},switched);
  expect(reply.dishAsk?.drink).toBe(false);
},180000);

it("a remembered spread cannot own the next domain's buttons",()=>{
  for(const [intent,data] of Object.entries({health:{med:{id:"gout"}},faq:{faqId:"group"},
    biz:{bizPick:true},heart:{heart:"work"},food:{dishAsk:{}}})) {
    expect(replyDomain({content:"",tarotBack:{n:1},...data})).toBe(intent);
  }
});
it("retains explicit reading requests containing app concepts and honors cancellation",async()=>{
  for (const request of ["Bói Tarot xem mình mở doanh nghiệp có thuận lợi không?",
    "Xem Tarot giúp mình chuyện tình cảm với người vừa nhắn tin trên iLomi"]) {
    const [,answer]=await chat(["Tạo nhóm chat thế nào?",request],{seed:7});
    expect(answer.faqId).toBeUndefined();
    expect(answer.tarot,answer.content.slice(0,100)).toBeTruthy();
  }
  const [app]=await chat(["Không muốn bói Tarot, cho mình hỏi tạo nhóm chat thế nào?"]);
  expect(app.tarot).toBeUndefined();
  expect(app.faqId).toBe("group");
},120000);

it.each(["anh","em","mình","tôi","chị","tớ"])("retains a new question after declining another task (%s)",who=>{
  const ask="cho "+who+" hỏi đổi mật khẩu ở đâu?";
  expect(requestedClause("Đừng tư vấn chuyện công việc, "+ask)).toBe(ask);
  expect(requestedClause("Không ngủ được, "+ask)).toBe("Không ngủ được, "+ask);
});

const nextReading = "Bói tiếp: 3–6 tháng tới cuộc sống thay đổi thế nào";
it("keeps the full period when tapping Bói tiếp after changing topics",async()=>{
  const tarot=drawForQuestion("Tháng tới có chuyện gì đáng chú ý?");
  const result=await click(nextReading,{tarot},true);
  expect(result.tarot?.question,result.content.slice(0,120)).toBe(nextReading.split(": ")[1]);
  expect(result.faqId).toBeUndefined();
  const [,typed]=await chat(["Giá cuốc xe tính thế nào?",nextReading]);
  expect(typed.tarot?.question,typed.content.slice(0,120)).toBe(result.tarot.question);
},120000);

it("opens every Bói tiếp prompt as a new reading across topic changes",async()=>{
  expect(NEXT_READING_LABELS).toContain(nextReading);
  const tarot=drawForQuestion("Công việc sắp tới thế nào?");
  for(const label of NEXT_READING_LABELS) {
    for(const switched of [false,true]) {
      const result=await click(label,switched ? {faqId:"ridprice"} : {tarot},switched);
      expect(result.tarot?.question,label+" "+result.content.slice(0,80)).toBe(label.slice("Bói tiếp: ".length));
      expect(result.faqId).toBeUndefined();
    }
  }
  console.log("Bói tiếp",NEXT_READING_LABELS.length);
},600000);
