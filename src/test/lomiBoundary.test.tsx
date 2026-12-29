import {chat} from "./lomiChatHarness";
import {it,expect} from "vitest";
import {topicSwitch} from "@/lib/viCore";

const prefixes=["Cho mình hỏi chuyện khác nhé","Tớ muốn đổi chủ đề","Em hỏi câu khác nha","Chuyển sang chủ đề khác đi","Giờ sang chuyện khác","Lomi ơi, cho anh hỏi việc khác"];
const flows=[
  ["Bói Tarot tình yêu tháng tới","Tạo nhóm chat thế nào?","faq"],
  ["Tạo nhóm chat thế nào?","Bói Tarot công việc tháng tới","tarot"],
  ["Mẹ mình đau đầu","Mình bị đau bụng","health"],
  ["Bói Tarot công việc","Mình buồn vì vừa chia tay","heart"],
  ["Mình đang buồn vì bị bạn bè xa lánh","Tìm quán pizza ở Đà Lạt","food"],
] as const;
for (const prefix of prefixes) {
  it.each([": ",", ",". ","\n"])("splits "+prefix+" %s", sep=>{
    expect(topicSwitch(prefix+sep+"Mình bị đau đầu")).toBe("Mình bị đau đầu");
  });
  it("clarifies without reusing a stale subject: "+prefix,async()=>{
    const [,r]=await chat(["Bói Tarot tình yêu",prefix+", có nên không?"],{seed:11});
    expect(r.routed,r.content.slice(0,85)).toBe("topic-clarify");
  },120000);
}
for(const [i,prefix] of prefixes.entries()) for(const [old,q,domain] of flows){
  it(prefix+" → "+domain,async()=>{
    const text=prefix+[", ",": ",". ","\n"][i%4]+q;
    const [,r]=await chat([old,text],{seed:11});
    const why=r.content.slice(0,100);
    if(domain==="faq") expect(r.faqId,why).toBe("group");
    if(domain==="tarot") expect(r.tarot?.question,why).toMatch(/công việc/);
    if(domain==="health") expect(r.content,why).toMatch(/bụng/);
    if(domain==="heart") expect(r.content,why).toMatch(/chia tay|buồn|đau lòng|lắng nghe|kể thêm/);
    if(domain==="food") expect(r.dish,why).toBe("pizza");
    const history=JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
    expect(history.at(-2).content).toBe(text);
    expect(history.at(-2).startsTopic,why).toBe(true);
    if(domain==="health") expect(history.at(-1).patient).toBe("self");
  },120000);
}

it.each(["Bạn bỏ đi, mình buồn quá","Anh bỏ đi, em rất buồn","Em hỏi câu khác với câu đó", "Cho mình hỏi đổi chủ đề nhóm chat ở đâu?", "Mẹ mình muốn nói chuyện khác", "Bỏ qua"])("does not interrupt a report: %s",text=>{
  expect(topicSwitch(text)).toBeNull();
});
it.each(["Về phần mình","Còn về tôi","Riêng em","Bây giờ mình","Hiện tại tôi","Hôm nay mình"])("switches patient for %s",async speaker=>{
  const [,answer]=await chat(["Mẹ mình đau đầu",speaker+" thì bị đau bụng"],{seed:11});
  expect(answer.content).toMatch(/bụng/);
  expect(answer.content).not.toMatch(/mẹ bạn|mẹ em|mẹ anh|đau đầu và đau bụng/);
  const history=JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
  expect(history.at(-1).patient).toBe("self");
},120000);

it.each(["Về phần tôi","Còn về mình","Hiện tại em"])("keeps the new patient on the next turn: %s",async who=>{
  const [,,reply]=await chat(["Mẹ mình đau đầu",who+" bị đau bụng","Còn bị tiêu chảy nữa"],{seed:11});
  expect(reply.content).toMatch(/tiêu chảy|đi ngoài/);
  // The safety section lists headache as a warning, not an observed symptom.
  expect(reply.content).not.toMatch(/mẹ bạn|mẹ em|mẹ anh/);
  expect(reply.content.split("\n")[0]).not.toMatch(/đau đầu/);
  expect(reply.sx ?? []).not.toContain("headache");
  const history=JSON.parse(localStorage.getItem("ai-assistant-history:test-user")!);
  expect(history.at(-1).patient).toBe("self");
},120000);

it("resolves a short answer in the new topic",async()=>{
  const [,,reply]=await chat(["Bói Tarot chuyện công việc","Cho mình hỏi chuyện khác nhé, quên mật khẩu thì sao?","Lấy lại thế nào?"],{seed:11});
  expect(reply.content).toMatch(/mật khẩu|email/i);
  expect(reply.tarot).toBeUndefined();
  expect(reply.tarotRef).toBeUndefined();
},120000);
it("keeps urgent care ahead of topic switching",async()=>{
  const [,reply]=await chat(["Tạo nhóm chat thế nào?", "Lomi ơi, cho em hỏi việc khác: em đau ngực khó thở vã mồ hôi"],{seed:11});
  expect(reply.content).toContain("115");
},120000);
