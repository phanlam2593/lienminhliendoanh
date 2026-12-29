import { exactFaq } from "@/lib/lomiFaq";
import { expect, it } from "vitest";
import { parseVi } from "@/lib/lomiParse";
import { resolveSelection } from "@/lib/viReference";
import { understandTurn } from "@/lib/viTurn";
import { chat } from "./lomiChatHarness";

const choices = ["Tạo nhóm chat thế nào?", "Quên mật khẩu thì làm sao?", "Đổi mật khẩu ở đâu?"];
function read(q: string) {
  return understandTurn(q, q, parseVi(q), { layer:"faq", choices });
}

it.each([
  "Mẹ tôi chọn mục hai còn tôi chọn cái đầu tiên",
  "Tôi muốn xem câu thứ nhất nhưng bạn thân tôi chọn câu cuối",
  "Chị gái tôi nói “Tôi chọn mục cuối”, mình chọn ý một",
])("chọn theo người đang hỏi — %s", q => expect(read(q).reference).toBe(0));

it.each(["cái cuối cùng và cái đầu tiên", "lựa chọn cuối cùng với lựa chọn đầu", "phương án cuối cùng rồi đến phương án đầu tiên"])(
  "giữ thứ tự cụm danh từ — %s", q => expect(resolveSelection(q,3)).toEqual([2,0]));

it.each(["Mẹ tôi chọn mục hai còn tôi đau đầu", "Tôi chọn mục một nhưng tôi chọn mục hai còn mẹ tôi chọn câu cuối", "Mẹ tôi chọn câu đầu, tôi không chọn câu cuối"])(
  "không lấy riêng một lựa chọn thiếu căn cứ — %s", q => expect(typeof read(q).reference).not.toBe("number"));

it("giữ lựa chọn qua kiểm tra cuối rồi đổi chủ đề", async () => {
  const [, first, last, next] = await chat([choices.join(" "), "Chọn cái đầu tiên giúp mình",
    "Mẹ tôi chọn mục hai còn tôi chọn câu cuối", "Mình chỉ muốn tâm sự"], {seed:7});
  expect(first.faqId).toBe("group");
  expect(last.faqScope).toEqual(choices);
  expect(last.faqId).toBe(exactFaq(choices[2])!.id);
  expect(last.content).not.toBe(first.content);
  expect(next.faqScope).toBeUndefined();
  expect(next.heart).toBeTruthy();
},90000);

it("không bỏ qua tín hiệu nguy hiểm trong lời người khác khi chọn mục", async () => {
  const [, danger] = await chat([choices.join(" "), "Mẹ tôi nói muốn tự tử còn tôi chọn mục hai"], {seed:7});
  expect(danger.faqId).toBeUndefined();
  expect(danger.content).toMatch(/115|Ngày Mai|096 306/);
},90000);
