import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { localSymptomReply } from "@/lib/lomiLocalSymptoms";

const cases: [string, RegExp][] = [
  ["tróc da tay", /dưỡng ẩm/], ["da đầu ngón tay bị bong", /da tay/],
  ["da tay bị lột", /kích ứng/], ["da quanh móng tay bị tróc", /da tay/],
  ["kẽ ngón chân bị bong da", /nấm chân/], ["bong da chân", /kẽ ngón/],
  ["môi khô nứt nẻ", /liếm môi/], ["bị nhiệt miệng", /3 tuần/],
  ["chảy máu chân răng", /nha sĩ/], ["lợi em chảy máu", /viêm nướu/],
  ["đánh răng hay bị chảy máu", /chân răng/], ["nướu hay bị rỉ máu", /nha sĩ/],
  ["chảy máu khi chải răng", /nướu/], ["không sốt, chỉ chảy máu chân răng", /mảng bám/],
  ["đau đầu bên trái", /bên trái/], ["đau nửa đầu bên phải", /bên phải/],
  ["nhức nửa đầu bên phải", /bên phải/], ["đau thái dương trái", /bên trái/],
  ["đầu bên trái hay đau", /bên trái/], ["đau một bên đầu", /migraine/],
];
it.each(cases)("định vị đúng triệu chứng — %s", (q, re) => {
  const a = localSymptomReply(q.normalize("NFD"));
  expect(a?.urgent).toBe(false);
  expect(a?.content).toMatch(re);
  if (a?.localSymptom?.site !== "lip") expect(a?.content).toContain("NHS");
});
it.each(["đau đầu bên trái đột ngột dữ dội", "đau đầu kèm yếu tay", "nhức đầu kèm nói khó", "đau đầu và cứng gáy", "chảy máu nướu không cầm được", "chảy máu chân răng kèm sốt"])("khẩn — %s", q => {
  expect(localSymptomReply(q)?.urgent).toBe(true);
});
it.each(["không đau đầu bên trái", "không chảy máu chân răng", "bỏng da tay", "đau đầu ngón tay bên phải", "đau đầu gối bên trái", "đá bóng bị đau chân", "nhiệt miệng ngậm muối được không", "chảy máu chân răng không dùng thuốc", "bên phải thì sao", "tróc da tay thiếu vitamin gì", "ăn vải bị nhiệt miệng phải không"])("nhường câu ngoài phạm vi — %s", q => {
  expect(localSymptomReply(q)).toBeUndefined();
});
const paths: [string[], RegExp[]][] = [
  [["da đầu ngón tay bị bong", "ngứa và có mụn nước"], [/da tay/, /chọc vỡ/]],
  [["đau đầu", "bên trái", "buồn nôn nữa"], [/đau đầu/, /bên trái/, /bên trái kèm buồn nôn/]],
  [["đau nửa đầu bên trái", "3 ngày rồi"], [/migraine/, /đau đầu kéo dài/]],
  [["nhức đầu bên phải", "bên trái thì sao?"], [/bên phải/, /bên trái/]],
  [["đau đầu bên phải", "tróc da tay"], [/bên phải/, /dưỡng ẩm/]],
  [["chảy máu chân răng", "chỉ khi đánh răng"], [/nướu/, /bàn chải mềm/]],
  [["chảy máu chân răng", "sốt 3 ngày rồi"], [/nướu/, /cấp cứu ngay/]],
  [["đau đầu bên trái", "giờ yếu tay phải"], [/bên trái/, /Gọi 115/]],
  [["đau đầu bên trái đột ngột dữ dội"], [/Gọi 115/]],
  [["lợi em chảy máu"], [/nha sĩ/]], [["bong da chân"], [/nấm chân/]],
  [["môi khô nứt nẻ"], [/liếm môi/]], [["bị nhiệt miệng"], [/vết loét/]],
];
it.each(paths)("hội thoại — %j", async (qs, patterns) => {
  const replies = await chat(qs, {seed:7});
  expect(replies).toHaveLength(qs.length);
  patterns.forEach((pattern, i) => {
    expect(replies[i].content).toMatch(pattern);
    expect(replies[i].content).not.toMatch(/món phải tránh|vết thương chảy máu ra ngoài|nguồn về \*\*Bỏng|chưa chắc hiểu đúng/);
  });
}, 90000);

it("ghép mức đau với thời điểm khởi phát ở lượt trước", () => {
  const start = localSymptomReply("đau đầu bên phải");
  const onset = localSymptomReply("đột ngột", start);
  expect(onset?.localSymptom?.side).toBe("phải");
  expect(localSymptomReply("đau dữ dội", onset)?.urgent).toBe(true);
  expect(localSymptomReply("tróc da tay", onset)?.localSymptom?.site).toBe("hand");
});
it("không suy ra yếu liệt khi người dùng phủ định", () => {
  expect(localSymptomReply("đau đầu bên trái nhưng không yếu tay")?.urgent).toBe(false);
});
it("đọc ngược thứ tự sốt và chảy máu", () => {
  expect(localSymptomReply("nướu chảy máu", {sx:["fever"]})?.urgent).toBe(true);
});
it("không nhầm từ phải trong câu hỏi cách xử trí với vị trí", () => {
  expect(localSymptomReply("đau đầu phải làm sao")).toBeUndefined();
});
it.each(["không nói khó nhưng yếu tay", "không nhìn thấy", "đột ngột đau không chịu nổi"])("giữ dấu hiệu nguy hiểm — %s", q => {
  expect(localSymptomReply("đau đầu bên phải " + q)?.urgent).toBe(true);
});
