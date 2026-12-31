import {chat} from "./lomiChatHarness";
import {it,expect,vi} from "vitest";
import {FAQS,exactFaq,faqById,relatedFaqs} from "@/lib/lomiFaq";
import {quickAction} from "@/lib/lomiActions";

const tasks=[
  "forgot forgotnoemail password support hacked",
  "notifmissing notif msgmanage bizbroadcast support",
  "deleteacc deleterestore privacy support",
  "group msgstart msgfeatures msgmanage call",
  "call msgfeatures msgstart group block",
  "block blockold report unmatch privacy",
  "editmsg deleteconvo2 msgfeatures msgmanage chatsearch",
  "ridprice ridebook ridepay ridecancel",
  "driveronline ridedriver ridetrack ridepay",
  "quetprivacy quetsafety locperm privacy quetfilter",
  "quetjob quetmanage quetneeds quettrade",
  "membership memberexp free points",
  "update install apperror support",
  "bizpin bizoffer bizedit pin claim",
  "postphotos wall photoquality postrestore novideo",
  "lomimemory lomi privacy deleteacc",
  "nearby search directions locperm openhours",
  "claimexp claim pin offerlocked offerlist",
];
it.each(tasks)("offers relevant next steps: %s",line=>{
  const [id,...allowed]=line.split(" ");
  const random=vi.spyOn(Math,"random").mockReturnValue(0.75);
  try {
    const next=relatedFaqs(faqById(id)!);
    expect(next.length).toBeGreaterThan(0);
    expect(next.map(f=>f.id).filter(k=>!allowed.includes(k))).toEqual([]);
  } finally {random.mockRestore();}
});

it.each(["forgot","group","ridebook","notif","quetwhat","bizcreate"])("follows a displayed number after leaving Tarot: %s",async id=>{
  const [,answer,next]=await chat(["Bói Tarot tình yêu","Đổi chủ đề nhé, "+faqById(id)!.q.vi,"Câu thứ hai"],{seed:13});
  expect(answer.faqId).toBe(id);
  expect(answer.quick?.length).toBe(2);
  const target=exactFaq(answer.quick![1])!;
  expect(next.faqId,next.content.slice(0,80)).toBe(target.id);
  expect(next.tarot).toBeUndefined();
},120000);

it.each(FAQS)("keeps suggestions unique and actionable for $id",faq=>{
  const all=relatedFaqs(faq,FAQS.length);
  const ids=all.map(f=>f.id);
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).not.toContain(faq.id);
  expect(relatedFaqs(faq,2,ids)).toEqual([]);
  for(const lang of ["vi","en"] as const){
    const quick=all.map(f=>f.q[lang]);
    quick.forEach((label,i)=>{
      const source={content:faq.a[lang],faqId:faq.id,quick,tarotBack:{n:1}};
      expect(quickAction(source,label,i)).toMatchObject({kind:"answer",intent:"faq",id:ids[i]});
    });
  }
});
it("does not bounce between already answered questions",async()=>{
  const entries=["forgot","password","forgotnoemail"];
  const replies=await chat(entries.map(id=>faqById(id)!.q.vi),{seed:11});
  replies.forEach((r,i)=>{
    expect(r.faqId).toBe(entries[i]);
    for(const label of r.quick??[]) expect(entries.slice(0,i+1)).not.toContain(exactFaq(label)?.id);
  });
},120000);

it.each(["Mục cuối","Cho mình xem câu 2","Ý thứ hai"])("uses saved order after reload: %s",async text=>{
  const quick=["forgotnoemail","password"].map(id=>faqById(id)!.q.vi);
  const [reply]=await chat([text],{history:[
    {role:"user",content:faqById("forgot")!.q.vi},
    {role:"assistant",content:faqById("forgot")!.a.vi,faqId:"forgot",quick}
  ]});
  expect(reply.faqId).toBe("password");
  expect(reply.quick).not.toContain(quick[1]);
},120000);

it("clarifies a missing position and preserves the displayed order",async()=>{
  const [first,ask,answer]=await chat(["Quên mật khẩu thì làm sao?","Câu thứ ba","Câu đầu tiên"],{seed:11});
  expect(ask.routed).toBe("faq-pair");
  expect(ask.quick).toEqual(first.quick);
  expect(answer.faqId).toBe(exactFaq(first.quick![0])!.id);
},120000);
it("ignores a menu position when the user needs emergency care",async()=>{
  const [,reply]=await chat(["Tạo nhóm chat thế nào?","Câu thứ hai, em đau ngực khó thở vã mồ hôi"],{seed:11});
  expect(reply.content).toContain("115");
  expect(reply.faqId).toBeUndefined();
},120000);
