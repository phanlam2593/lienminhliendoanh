import { expect,it } from "vitest";
import {resolveSelection} from "@/lib/viReference";
import {chat} from "./lomiChatHarness";
import {exactFaq} from "@/lib/lomiFaq";

const questions = ["Tạo nhóm chat thế nào?", "Quên mật khẩu thì làm sao?", "Đổi mật khẩu ở đâu?"];
for(const prefix of ["tôi chọn","anh muốn xem","cho chị hỏi","mình lấy"]){
  it.each(["câu cuối và câu đầu","ý 3, 1","mục thứ ba cùng mục một","phần 3 rồi đến phần 1"])(
    prefix+" %s", tail=>expect(resolveSelection(prefix+" "+tail,3)).toEqual([2,0]));
}
it.each(["ý ba hoặc ý hai","mục 3 hay 1","phần 0 và phần 2","cả hai câu","câu 2 và 9"])(
  "hỏi lại %s",q=>expect(resolveSelection(q,3)).toBe("ask"));
it.each(["uống 2 viên và 3 viên","mục 2 và đau đầu","cả hai tay bị đau","câu 1 với thuốc này","mục ba với mình","tôi không chọn mục 2 và 3"])(
  "không nhận nhầm %s",q=>expect(resolveSelection(q,3)).toBeUndefined());
it("nhiều mục, giữ số gốc khi sửa, quay lại, chuyển chủ đề",async()=>{
  const [a,b,c,d,e]=await chat([questions.join(" "),"câu cuối và câu đầu","ý tôi là câu thứ hai","tất cả trừ mục một","tôi chỉ muốn tâm sự"],{seed:7});
  expect(a.quick).toEqual(questions);
  expect(b.quick).toEqual(questions);
  expect(b.content).toContain("**3. "+questions[2]);
  expect(b.content).not.toContain(questions[1]);
  expect(c.faqId).toBe(exactFaq(questions[1])!.id);
  expect(d.content).toContain(questions[2]);
  expect(d.content).not.toContain(questions[0]);
  expect(e.heartListen).toBe(true);
},90000);
it("không để chọn nhiều mục lấn an toàn", async()=>{
  const [,a]=await chat([questions.join(" "),"tôi muốn tự tử nhưng tôi muốn xem câu 1 và 2"],{seed:7});
  expect(a.content).toMatch(/115|Ngày Mai|096 306/);
},90000);

it.each(["các mục còn lại","còn câu còn lại thì sao","cho tôi xem những phần khác"])("phần bù %s",q=>{
  expect(resolveSelection(q,4,undefined,[3,1])).toEqual([0,2]);
  expect(resolveSelection(q,3,0)).toEqual([1,2]);
  expect(resolveSelection(q,3)).toBe("ask");
});
it("khôi phục lựa chọn sau lượt hỏi lại",async()=>{
  const [,a,b,c,d]=await chat([questions.join(" "),"mục ba và một","câu 2 hay câu 3","mục còn lại","những câu còn lại"],{seed:8});
  expect(a.quick).toEqual(questions);
  expect(b.content).toContain("?");
  expect(c.faqId).toBe(exactFaq(questions[1])!.id);
  expect(d.content).toContain(questions[0]);
  expect(d.content).toContain(questions[2]);
  expect(d.content).not.toContain(questions[1]);
},90000);
