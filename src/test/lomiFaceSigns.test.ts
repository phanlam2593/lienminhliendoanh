import { it, expect } from "vitest";
import { localSymptomReply as read } from "@/lib/lomiLocalSymptoms";

for (const side of ["trái", "phải"]) {
  for (const [site, sign] of [["tai", "ù"], ["mắt", "xốn"], ["răng cửa", "ê buốt"]]) {
    it.each(["mình", "em", "tui", "anh", "chị", "tôi"])(
      `${site} ${side} – ${sign} với %s ở cả hai trật tự`, who => {
        for (const q of [
          `${site} bên ${side} của ${who} thỉnh thoảng lại ${sign}`,
          `${who} cứ thấy ${sign} ở ${site} bên ${side}`,
        ]) {
          const answer = read(q)?.content;
          expect(answer, q).toContain(sign);
          expect(answer, q).toContain("bên " + side);
        }
      },
    );
  }
}

it.each([
  "Ù tai nghe kém đột ngột",
  "Ù tai chóng mặt quay cuồng",
  "Tai phải của mình cứ ù, bỗng giảm thính lực",
  "Xốn ở mắt trái và nhìn mờ",
  "Mũi em ra máu rất nhiều",
  "Lỗ mũi bên phải máu chảy ra rất nhiều",
  "Răng cửa bên trái của tôi đau, sưng cổ",
])("cấp cứu – %s", q => {
  expect(read(q)?.urgent).toBe(true);
});
