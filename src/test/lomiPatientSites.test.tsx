import { expect, it } from "vitest";
import { multiPatientReply as reply, selectPatient } from "@/lib/lomiMultiPatient";
import { chat } from "./lomiChatHarness";

for (const [name, role] of [["mẹ tôi","mẹ"],["bố mình","bố"],["chị gái em","chị gái"]]) {
  for (const link of [", còn ", " trong khi ", " và ", ", còn riêng "]) {
    for (const reverse of [false,true]) {
      const parts = [name + " bị xốn mắt bên phải", "tôi bị ù tai trái"];
      const q = (reverse ? parts.reverse() : parts).join(link);
      it(q, () => {
        const rows = reply(q)?.patients;
        expect(rows).toHaveLength(2);
        expect(selectPatient(name, rows!)?.localSymptom).toMatchObject({site:"eye",side:"phải"});
        expect(selectPatient("tôi", rows!)?.localSymptom).toMatchObject({site:"ear",side:"trái"});
      });
    }
  }
}
for (const sign of ["xốn mắt và nhìn mờ", "ù tai đột ngột nghe kém", "đau răng kèm sưng cổ"]) {
  for (const q of ["tôi ho, mẹ tôi " + sign, "mẹ tôi " + sign + ", còn tôi ho"]) {
    it(q, () => {
      const a = reply(q);
      expect(a?.patients[0].role).toBe("mẹ");
      expect(a?.content.split("**Bạn**")[0]).toMatch(/cấp cứu|115/);
    });
  }
}
it.each(["tôi ù tai trái, mẹ tôi cộm mắt phải", "mẹ tôi cộm mắt phải còn tôi ù tai trái"])("chat %s",async q=>{
  const [a] = await chat([q],{seed:7});
  expect(a.content).toMatch(/Mẹ bạn.*cộm mắt phải/);
  expect(a.content).toMatch(/Bạn.*ù tai trái/);
},120000);

it.each(["còn về", "về phần", "riêng", "nhưng riêng", "và riêng"])("lời khuyên theo người – %s", link => {
  const a = reply(`tôi ù tai phải ${link} mẹ tôi xốn mắt trái`);
  const lines = a?.content.split("\n\n");
  expect(lines?.[0]).toMatch(/Bạn.*tai mũi họng/);
  expect(lines?.[0]).not.toContain("chuyên khoa mắt");
  expect(lines?.[1]).toMatch(/Mẹ bạn.*chuyên khoa mắt/);
  expect(lines?.[1]).not.toContain("tai mũi họng");
});
it.each(["tôi xốn mắt và ù tai", "mẹ tôi ù tai, còn riêng bên trái bị đau", "tôi xốn mắt, mẹ tôi không bị ù tai"])("không thêm bệnh nhân – %s", q => {
  expect(reply(q)).toBeUndefined();
});
