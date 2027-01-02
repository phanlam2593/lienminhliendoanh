import { expect, it } from "vitest";
import { localSymptomReply as read } from "@/lib/lomiLocalSymptoms";
import { chat } from "./lomiChatHarness";

for (const [site, sign] of [["mắt", "cộm"], ["tai", "ù"], ["răng hàm", "ê buốt"]]) {
  for (const [side, other] of [["trái", "phải"], ["phải", "trái"]]) {
    const active = `${site} bên ${side} bị ${sign}`;
    const denied = `${site} bên ${other} không bị ${sign}`;
    it.each([
      `${denied}, nhưng ${active}`,
      `${active}, còn ${denied}`,
      `${site} bên ${other} bình thường, chỉ ${active}`,
      `${site} bên ${other} không sao, ${site} ${side} cứ ${sign}`,
      `${denied}, chỉ bên ${side} bị ${sign}`,
    ])("%s", q => {
      expect(read(q)?.localSymptom?.side).toBe(side);
      expect(read(q)?.content).toContain(sign);
    });
    it("chat " + active, async () => {
      const [a] = await chat([`${denied}, nhưng ${active}`], {seed: 7});
      expect(a.content).toContain("bên " + side);
      expect(a.content).toContain(sign);
    }, 120000);
  }
}

it.each(["ù tai phải làm gì", "cộm mắt phải đi khám không", "đau răng phải xử lý sao"])(
  "không hiểu động từ thành bên phải – %s", q => {
    const a = read(q);
    expect(a).toBeDefined();
    expect(a?.localSymptom?.side).toBeUndefined();
  },
);
it.each([
  "Mắt bên trái bình thường, chỉ mắt phải bị cộm và nhìn mờ",
  "Tai bên phải không sao, chỉ bên trái bị ù và đột nhiên nghe kém",
  "Răng bên trái không đau, nhưng răng bên phải đau và sưng cổ",
])("không bỏ sót cảnh báo – %s", q => {
  expect(read(q)?.urgent).toBe(true);
});
