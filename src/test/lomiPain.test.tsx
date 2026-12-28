import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { painSiteReply as read } from "@/lib/lomiPainSite";
import { analyzeBody, redFlagsIn } from "@/lib/lomiSymptoms";
import { findMedTopicId } from "@/lib/lomiMed";

it.each(["đau đầu gối", "đau đầu ngón tay", "nhức đầu ngón chân", "đau đầu vai", "đau đầu mũi"])("không cắt cụm thành đau đầu — %s", q => {
  expect(findMedTopicId(q)).not.toBe("dau-dau");
  expect(analyzeBody(q)?.sx ?? []).not.toContain("headache");
});
it("đau đầu độc lập vẫn được nhận diện", () => {
  expect(analyzeBody("đau đầu gối và đau đầu")?.sx).toEqual(expect.arrayContaining(["jointpain", "headache"]));
  expect(findMedTopicId("đau đầu ngón tay và đau đầu")).toBe("dau-dau");
});
it.each(["đau lưng dưới bên phải", "đau răng hàm dưới bên phải", "đau mí mắt dưới bên phải", "đau gối bên phải phía dưới", "góc dưới bên phải màn hình"])("vị trí không tự suy ra đau bụng — %s", q => {
  expect(redFlagsIn(q).join(" ")).not.toMatch(/ruột thừa/);
  expect(analyzeBody(q, ["backpain"], true)?.sx ?? []).not.toContain("rightlow");
});
it.each(["đau bụng dưới phải", "đau bụng dưới bên phải", "đau hố chậu phải", "đau bên phải phía dưới bụng"])("giữ cảnh báo — %s", q => {
  expect(redFlagsIn(q).join(" ")).toMatch(/ruột thừa/);
});
it("chỉ ghép hướng với đúng vùng đang hỏi", () => {
  expect(analyzeBody("bên phải phía dưới", ["bellyache"], true)?.sx).toContain("rightlow");
  expect(analyzeBody("đau lưng dưới bên phải", ["bellyache"], true)?.sx).not.toContain("rightlow");
});
it.each([
  ["đau cổ tay bên trái", "wrist"], ["lưng bên phải bị đau", "back"],
  ["đầu gối trái hay nhức", "knee"], ["đau vai bên phải", "shoulder"],
  ["đau đầu ngón chân", "toe"], ["đau đầu ngón tay", "finger"],
  ["đau mỏi cổ vai gáy bên trái", "neck"], ["không phải đau đầu gối mà đau cổ tay", "wrist"],
])("đúng vùng — %s", (q, site) => {
  expect(read(q.normalize("NFD"))?.painSite.site).toBe(site);
});
it.each(["tê cả hai chân", "yếu 2 chân", "đau lan xuống cả hai chân", "mất cảm giác quanh hậu môn", "tê vùng kín", "đi tiểu không tự chủ", "không đi tiểu được", "bí tiểu"])("đau lưng kèm %s", q => {
  expect(read("đau lưng kèm " + q)?.urgent).toBe(true);
  expect(read(q, {med:{id:"dau-lung"}})?.urgent).toBe(true);
});
it.each(["không tê hai chân", "không bị bí tiểu", "không yếu hai chân", "mẹ tôi bị bí tiểu"])("không ghép nhầm — %s", q => {
  expect(read(q, {med:{id:"dau-lung"}})?.urgent).not.toBe(true);
});
it.each(["không đứng lên được", "kẹt khớp", "gối biến dạng", "sưng nhiều", "không đi được"])("đau gối cần khám gấp — %s", q => {
  expect(read(q, {med:{id:"dau-goi"}})?.urgent).toBe(true);
});
it.each(["đau lưng dán cao được không", "bé đau đầu gối", "đau sau gáy và sốt", "đau vai kèm đau ngực", "bị gãy cổ tay", "không đau đầu gối bên trái"])("nhường luồng chuyên biệt — %s", q => expect(read(q)).toBeUndefined());

const paths: [string[], RegExp, RegExp][] = [
  [["đau đầu gối bên phải","bên trái thì sao"], /đầu gối bên trái/, /migraine/],
  [["đau đầu ngón tay bên trái"], /đầu ngón tay/, /đau nửa đầu|migraine/],
  [["mỏi cổ vai gáy","quay sang trái thì đau"], /quay cổ/, /chưa đủ dữ liệu/],
  [["đau lưng dưới bên phải"], /lưng dưới bên phải/, /ruột thừa/],
  [["đau lưng dưới bên phải","tê cả hai chân"], /cấp cứu ngay/, /ruột thừa/],
  [["đau lưng","đi tiểu không tự chủ"], /cấp cứu ngay/, /chưa đủ dữ liệu/],
  [["đau đầu bên trái","giờ em đau đầu gối phải"], /đầu gối bên phải/, /migraine/],
  [["tróc da tay","em bị ngứa mắt"], /Ngứa mắt/, /mụn nước ở tay/],
  [["ù tai bên trái","giờ mình bị đau bụng"], /đau bụng/, /ù tai/],
  [["đau đầu gối","không đứng lên được"], /Khám gấp/, /chưa đủ dữ liệu/],
  [["đau bụng dưới bên phải"], /ruột thừa/, /đau lưng/],
  [["đau cổ tay bên trái"], /cổ tay bên trái/, /đau cổ vai gáy/],
  [["đau vai bên phải"], /vai bên phải/, /đau đầu/],
  [["đau đầu bên trái","không phải đầu mà là mắt trái"], /mắt trái/, /migraine/],
];
it.each(paths)("khung chat — %j", async (turns, yes, no) => {
  const answers = await chat(turns,{seed:7});
  const answer = answers[answers.length - 1].content;
  expect(answer).toMatch(yes);
  expect(answer).not.toMatch(no);
},90000);
