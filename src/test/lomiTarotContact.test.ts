import { expect, it } from "vitest";
import { drawForQuestion, readingText, readingReason, readingRecap, readingNextStep } from "@/lib/tarot";

const question = "Mình có nên nhắn tin cho người yêu cũ không?";
const sun = {id:19, rev:false};
const fool = {id:0, rev:false};
const swords = {id:52, rev:false};
const moon = {id:18, rev:true};

it.each([question, "Mình có nên liên lạc lại với người cũ không?", "Em có nên chủ động nhắn tin cho người ấy không?"])("giữ đúng ý mở lời — %s", q => {
  const r = drawForQuestion(q);
  expect(r.pos?.[2].vi).toBe("Cách tiếp cận");
  r.cards = [fool, swords, sun];
  const text = readingText(r,"vi");
  expect(text).toContain("chưa nên vội nhắn tin");
  expect(text).toContain("khoan gửi");
  expect(text).not.toMatch(/Khả năng quay lại|nghiêng về NÊN/);
  expect(readingReason(r)).toContain("Ba Kiếm");
  expect(readingRecap(r)).toContain("chưa nên vội");
  expect(readingNextStep(r)).toContain("bản nháp");
});

it("giữ lá cuối, thay hai lá đầu làm thay đổi lời khuyên", () => {
  const r = drawForQuestion(question);
  r.cards = [moon, moon, sun];
  expect(readingRecap(r)).toContain("chưa đủ căn cứ");
  r.cards = [fool, moon, sun];
  expect(readingText(r,"vi")).toContain("đừng nhắn dồn");
  r.cards = [swords, moon, sun];
  expect(readingRecap(r)).toContain("chưa nên vội");
});

it("tôn trọng yêu cầu ngừng liên lạc kể cả khi lá thuận", () => {
  const r = drawForQuestion(question, "Người ấy bảo mình đừng nhắn nữa");
  r.cards = [sun, fool, sun];
  expect(readingRecap(r)).toContain("không liên lạc thêm");
  expect(readingNextStep(r)).toContain("Đừng dùng tài khoản khác");
});

it("không đổi câu hỏi về thời điểm thành lời khuyên nhắn tin", () => {
  expect(drawForQuestion("Khi nào người yêu cũ nhắn tin lại?").pos?.[2].vi).not.toBe("Cách tiếp cận");
});

it("lá giữa có trở ngại dù hai đầu đều thuận", () => {
  const r = drawForQuestion("Mình có nên nộp hồ sơ không?");
  r.cards = [fool, swords, sun];
  expect(readingText(r,"vi")).toContain("trở ngại ở lá giữa");
  expect(readingRecap(r)).toContain("Ba Kiếm");
  expect(readingRecap(r)).not.toContain("nghiêng về NÊN");
});
