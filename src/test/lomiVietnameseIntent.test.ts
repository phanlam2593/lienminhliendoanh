import { bodyComplaint } from "@/lib/viAnalyze";
import { learnFromText } from "@/lib/lomiMemory";
import { chitChat } from "@/lib/lomiChat";
import { expect, it } from "vitest";
import { preFixVi, requestedClause } from "@/lib/viCore";
import { cookIngs, isCookAsk, namedDish } from "@/lib/lomiCook";
import { answerFromPrev, faqById, numFactHit } from "@/lib/lomiFaq";
import { vagueRequest } from "@/lib/lomiUnderstand";

it.each([
  ["Tôi mới đi làm răng", "làm răng"],
  ["Ông vừa làm răng giả", "răng giả"],
  ["Làm răng để đăng ký?", "làm sao"],
  ["Làm răng sứ có đau không?", "răng sứ"],
])("phân biệt từ địa phương và nha khoa trong %s", (text, expected) => {
  expect(preFixVi(text.normalize("NFD")).toLowerCase()).toContain(expected);
});

it.each([
  "Ở lại thành phố thì làm sao nói với gia đình?",
  "Làm sao để chuyển đến phố khác?",
  "Làm sao để giải thích chuyện của bố?",
])("không biến từ đồng âm thành công thức nấu ăn trong %s", text => {
  expect(isCookAsk(text)).toBe(false);
  expect(namedDish(text)).toBeNull();
});

it("không bỏ mất tên món và nguyên liệu thật", () => {
  expect(namedDish("Phố nào bán phở bò?")).toBe("Phở bò");
  expect(cookIngs("của bố tôi")).not.toContain("cua");
  expect(cookIngs("cua đồng và nấm")).toEqual(expect.arrayContaining(["cua", "nam"]));
  expect(isCookAsk("Phở bò nấu thế nào?")).toBe(true);
});

it.each(["sáu mươi", "năm mươi mốt", "một trăm", "100", "chín mươi lăm"])("so số %s với giới hạn nhóm", value => {
  expect(numFactHit("Nhóm chat có thêm " + value + " người được không?")?.s).toContain("Chưa được đâu");
  expect(answerFromPrev("thêm " + value + " người?", faqById("group")!.a.vi)).toContain("50 người");
});
it.each(["Tôi muốn thêm sáu mươi người vào nhóm Zalo", "Nhóm máu của 60 người trên app", "Nhóm du lịch có 60 người được không?"])("không áp giới hạn ứng dụng cho %s", text => {
  expect(numFactHit(text)).toBeNull();
});
it.each(["Vẫn chưa", "Mất rồi lấy lại sao?", "Chưa thấy gì", "Xóa rồi khôi phục được không?"])("hỏi lại khi thiếu đối tượng trong %s", q => {
  expect(vagueRequest(q)).toContain("?");
});
it.each([
  ["Đừng chỉ cách đăng ký nữa, mình cần tìm quán ăn", "mình cần tìm quán ăn"],
  ["Tôi không cần bói, chỉ muốn kể chuyện gia đình", "chỉ muốn kể chuyện gia đình"],
  ["Nào có đau đầu, tôi chỉ đau chân", "tôi chỉ đau chân"],
])("nhận yêu cầu mới trong %s", (q, expected) => expect(requestedClause(q)).toBe(expected));
it.each(["Không nhận được email, tôi muốn lấy lại mật khẩu", "Không ngủ được, em muốn đi khám", "Khi nào có xe, tôi muốn đặt trước"])("giữ sự cố thật trong %s", text => {
  expect(requestedClause(text)).toBe(text);
});

it.each([
  ["Chưa đúng ý mình, Lomi ơi", "chưa đúng ý"],
  ["Mới dùng iLomi muốn làm quen", "Chào mừng"],
  ["Hỏi nhiều có phiền không?", "Không phiền"],
  ["Hơi mệt muốn nói chuyện nhẹ nhàng", "nói chuyện chậm"],
])("nhận ra lời nhắn cho Lomi ở đầu câu: %s", (q, answer) => {
  expect(chitChat(q, "vi")?.text).toContain(answer);
});

it.each([
  ["Nhóm chat đang có 48 người, mời thêm 5 người được không?", "53 người, vượt giới hạn 3 người"],
  ["Nhóm chat đã có bốn mươi thành viên, muốn thêm mười người", "50 người, vẫn trong giới hạn"],
])("chỉ cộng số hiện có với số thêm khi đã rõ vai trò trong %s", (q, result) => {
  expect(numFactHit(q)?.s).toContain(result);
});
it("không cộng hai phương án lựa chọn", () => {
  const answer = answerFromPrev("Thêm 30 người hay 40 người?", faqById("group")!.a.vi);
  expect(answer).toContain("50 người");
  expect(answer).not.toContain("70 người");
});

it("không lưu nhầm một thủ tục cá nhân thành công việc mới", () => {
  for (const object of ["răng sứ", "căn cước", "hộ chiếu", "xét nghiệm"]) {
    expect(learnFromText("scope-" + object, "Tôi mới đi làm " + object).newSits).not.toContain("working");
  }
  expect(learnFromText("scope-job", "Tôi mới có việc").newSits).toContain("working");
});

it("chỉ loại từ chỉ tương tác, giữ triệu chứng thật ở vế khác", () => {
  expect(bodyComplaint("Bị chặn có còn thả tim hay bình luận được không?")).toBeNull();
  expect(bodyComplaint("Tôi hay thả tim bài viết nhưng hôm nay bị đau ngực")).toBe("ngực");
});
