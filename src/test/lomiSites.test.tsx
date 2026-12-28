import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { localSymptomReply as read } from "@/lib/lomiLocalSymptoms";

const samples: [string, RegExp][] = [
  ["mắt trái bị đỏ", /mắt bên trái/], ["mắt bị cộm như có cát", /khô mắt/],
  ["đỏ một bên mắt", /viêm kết mạc/], ["mắt phải cứ cộm", /bên phải/],
  ["mí mắt phải nổi cục đau", /lẹo hoặc chắp/], ["có hột ở mi mắt", /chườm/i],
  ["tai trái bị ù", /ù tai bên trái/], ["ù tai bên phải", /bên phải/],
  ["ù một bên tai", /thính lực|nghe kém/], ["tai em cứ ù", /tai mũi họng/],
  ["ê răng khi uống nước lạnh", /răng nhạy cảm/], ["răng hàm trái bị nhức", /bên trái/],
  ["chảy máu mũi", /10–15 phút/], ["mũi hay chảy máu", /ngửa đầu/],
];
it.each(samples)("tách triệu chứng — %s", (q, re) => {
  const a = read(q.normalize("NFD"));
  expect(a?.urgent).toBe(false);
  expect(a?.content).toMatch(re);
  expect(a?.content).toContain("NHS");
});

const urgent: [string, string][] = [
  ["mắt bị đỏ", "đau và nhìn mờ"], ["mắt trái bị đỏ", "nhìn ánh sáng thấy đau"],
  ["có cục ở mí mắt", "thấy chớp sáng"], ["ù tai", "đột nhiên nghe kém hẳn"],
  ["tai phải bị ù", "bỗng không nghe được"], ["ù tai", "chóng mặt quay cuồng"],
  ["đau răng", "giờ nuốt khó"], ["đau răng hàm", "sưng quanh mắt"],
  ["ê răng", "sưng cổ"], ["chảy máu cam", "15 phút rồi vẫn chảy"],
  ["chảy máu mũi", "20 phút chưa cầm được"], ["chảy máu cam", "chóng mặt"],
];
it.each(urgent)("dấu hiệu cần cấp cứu — %s / %s", (q, more) => {
  for (const a of [read(q + ", " + more), read(more, read(q))]) {
    expect(a?.urgent).toBe(true);
    expect(a?.content).toMatch(/cấp cứu/);
  }
});

it.each(["mặt đỏ", "tại sao mặt bị đỏ", "áo màu đỏ", "răng cưa", "túi da bị bong", "đau răng nên đi khám ở đâu", "đau răng ngậm muối được không", "không bị ù tai", "không đau răng"])("không giành câu ngoài phạm vi — %s", q => {
  expect(read(q)).toBeUndefined();
});
it.each([
  ["đỏ mắt", "không nhìn mờ"], ["mắt trái bị đỏ", "không đau, không nhìn mờ"],
  ["ù tai", "không nghe kém"], ["chảy máu cam", "15 phút rồi đã hết chảy máu"],
  ["đau răng", "không khó nuốt"], ["chảy máu cam", "không chóng mặt"],
])("phủ định hoặc đã ngừng — %s / %s", (q, more) => {
  expect(read(more, read(q))?.urgent).not.toBe(true);
});
it("không ghép triệu chứng khác người", () => {
  expect(read("mẹ tôi bị sưng cổ", read("đau răng"))).toBeUndefined();
});
it("đổi bên rồi hỏi nơi khám", () => {
  const other = read("còn bên phải thì sao?", read("tai trái bị ù"));
  expect(other?.content).toContain("bên phải");
  expect(read("khám khoa nào", other)?.content).toContain("tai mũi họng");
});

const paths: [string[], RegExp][] = [
  [["mắt trái bị đỏ","đau và nhìn mờ"], /cấp cứu ngay/],
  [["mắt đỏ bên phải", "đang đeo kính áp tròng"], /khám mắt gấp/],
  [["mí mắt phải nổi cục đau"], /lẹo hoặc chắp/],
  [["tai trái bị ù","đột nhiên nghe kém hẳn"], /cấp cứu ngay/],
  [["ù tai bên phải", "theo nhịp mạch"], /khẩn/],
  [["đau răng hàm bên trái","sưng cả má"], /nha sĩ trong ngày/],
  [["ê răng khi uống nước lạnh"], /răng nhạy cảm/],
  [["chảy máu mũi","15 phút rồi vẫn chảy"], /cấp cứu ngay/],
  [["chảy máu cam","ngửa đầu lên hả"], /Không ngửa đầu/],
  [["bị tróc da tay","khám ở đâu"], /da liễu/],
  [["đau đầu bên trái","đau tăng dần"], /khám trong ngày/],
  [["chảy máu chân răng","đi khám khoa nào"], /nha sĩ/],
  [["mắt trái bị đỏ", "tróc da tay", "khám khoa nào"], /da liễu/],
];
it.each(paths)("khung chat — %j", async (turns, re) => {
  const answers = await chat(turns, {seed:7});
  const text = answers[answers.length - 1].content;
  expect(text).toMatch(re);
  expect(text).not.toMatch(/Cà phê hả|Bỏng da|nổi mẩn, phát ban/);
}, 90000);

it.each(["chảy máu cam 20 phút", "chảy máu mũi chưa cầm được máu sau 15 phút", "chảy máu mũi bóp 10 phút vẫn chảy"])("đang chảy kéo dài — %s", q => {
  expect(read(q)?.urgent).toBe(true);
});
it.each(["chảy máu cam 20 phút trước đã cầm", "chảy máu cam 15 phút rồi ngừng chảy"])("không hiểu là đang chảy — %s", q => {
  expect(read(q)?.urgent).toBe(false);
});
it.each(["đỏ mắt", "tai trái bị ù", "đau răng", "chảy máu mũi", "lẹo mắt"])("chăm sóc đúng vị trí — %s", q => {
  const start = read(q);
  expect(read("giờ nên làm gì", start)?.localSymptom).toEqual(start?.localSymptom);
});
it.each(["năm ngoái bị sốt xuất huyết, chảy máu cam, giờ khỏi rồi", "hồi nhỏ từng bị ù tai và chóng mặt quay cuồng"])("tách bệnh sử — %s", q => {
  expect(read(q)).toBeUndefined();
});
it("vẫn xét triệu chứng mới sau bệnh sử", () => {
  expect(read("Hồi nhỏ từng bị ù tai nhưng hôm nay đau đầu đột ngột dữ dội")?.urgent).toBe(true);
});
