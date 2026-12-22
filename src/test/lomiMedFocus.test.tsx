import { expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { dedupeReply } from "@/lib/lomiCite";
import { matchFood, loadMedTopic, renderMed } from "@/lib/lomiMed";

const timeout = 60000;

it.each(["cum", "cam-lanh", "viem-hong", "sot-xuat-huyet", "tieu-chay", "tang-huyet-ap", "gout", "tieu-duong", "tien-san-giat", "ha-than-nhiet"])("giữ đủ cảnh báo của %s dù đã nhắc lúc đi khám", async id => {
  const card = (await loadMedTopic(id))!;
  expect(card.emergency.length).toBeGreaterThan(0);
  const doctor = dedupeReply(renderMed(card, "doctor").text);
  const urgent = dedupeReply(renderMed(card, "emergency").text);
  expect(urgent).not.toContain("Nên đi khám với");
  expect(urgent).toContain("115");
  for (const fact of card.emergency) {
    expect(urgent).toContain(fact.text);
    expect(doctor).toContain(fact.text);
  }
});

it.each(["nghe-kem", "dau-co-xo-hoa", "viem-xoang", "benh-hemophilia", "lc-hoi-chung-marfan", "viem-tai-giua"])("không lấy yếu tố nguy cơ thay đường lây của %s", async id => {
  const card = (await loadMedTopic(id))!;
  const r = renderMed(card, "spread");
  expect(r.partial).toBe(true);
  expect(r.text).not.toMatch(/di truyền|tiếng ồn|tránh tiếp xúc/i);
});
it.each(["cum", "cam-lanh", "sot-xuat-huyet", "viem-gan-b", "tay-chan-mieng"])("trả đúng thông tin lây của %s", async id => {
  const card = (await loadMedTopic(id))!;
  const r = renderMed(card, "spread");
  expect(r.partial).toBe(false);
  expect(r.text).toMatch(/• .*lây/i);
  expect(r.text).toContain("📚");
});
it.each(["benh-lyme", "cham-noi", "coi-xuong", "chay-mau-cam"])("không lặp bài khi thiếu dữ liệu diễn tiến %s", async id => {
  const card = (await loadMedTopic(id))!;
  expect(card.course).toHaveLength(0);
  const r = renderMed(card, "course");
  expect(r.partial).toBe(true);
  expect(r.text).toContain("diễn tiến");
  expect(r.text).not.toMatch(/kiến thức đã kiểm chứng|Về thuốc|Mẹo chăm sóc/);
});

it("phân biệt đi khám và cấp cứu ở hai lượt liền nhau", async () => {
  const r = await chat(["Cúm là gì?", "Khi nào cần đi khám?", "Dấu hiệu cấp cứu là gì?"], { seed: 7 });
  expect(r[1].content).toContain("Nên đi khám");
  expect(r[2].content).toContain("115");
  expect(r[2].content).not.toContain("Nên đi khám");
  expect(r[2].med?.id).toBe("cum");
}, timeout);

it("nhắc lại định nghĩa rồi chuyển bệnh", async () => {
  const r = await chat(["Gout là gì?", "Gout là gì?", "Cảm lạnh là gì?"], { seed: 7 });
  expect(r[0].content).toContain("Triệu chứng thường gặp");
  expect(r[1].content).toContain("Gout");
  expect(r[1].content).not.toMatch(/Triệu chứng thường gặp|Về thuốc/);
  expect(r[2].content).toContain("Triệu chứng thường gặp");
  expect(r[2].med?.id).toBe("cam-lanh");
}, timeout);

it("tôn trọng yêu cầu định nghĩa ngắn", async () => {
  const [r] = await chat(["Giải thích ngắn gọn bệnh gout là gì?"], { seed: 7 });
  expect(r.content).toContain("Gout");
  expect(r.content).not.toMatch(/Về thuốc|Triệu chứng thường gặp/);
}, timeout);

it("hỏi ngày khỏi sau khi hỏi đường lây", async () => {
  const r = await chat(["Cảm lạnh có lây không?", "Bao lâu thì khỏi?"], { seed: 7 });
  expect(r[1].content).toContain("1–2 tuần");
  expect(r[1].content).not.toMatch(/Có lây|vaccine/);
}, timeout);

it("không lấy mốc tái phát làm ngày khỏi", async () => {
  const r = await chat(["Gout là gì?", "Bao lâu thì khỏi?"], { seed: 7 });
  expect(r[1].content).toContain("chưa có mốc");
  expect(r[1].content).not.toContain("60%");
}, timeout);

it("dấu ngoặc trong tên món được đọc như văn bản", async () => {
  const card = (await loadMedTopic("gout"))!;
  expect(() => matchFood(card, "bia", "bia (", "Gout uống bia (được không?")).not.toThrow();
});

it("lấy mốc tự khỏi ở phần giới thiệu nhưng giữ cảnh báo của thẻ", async () => {
  const [r] = await chat(["Thủy đậu bao lâu thì lành?"], { seed: 7 });
  expect(r.content).toContain("1–2 tuần");
  expect(r.content).toContain("phụ nữ mang thai");
  expect(r.content).not.toContain("được bảo vệ suốt đời");
}, timeout);
