import { expect, it } from "vitest";
import { supportRequest } from "@/lib/viSupport";
import { understandTurn } from "@/lib/viTurn";
import { parseVi } from "@/lib/lomiParse";
import { decideTurn } from "@/lib/lomiTurnRouter";
import { chat } from "./lomiChatHarness";

const previous = { layer: "heart" as const, heartTheme: "work", listening: true };

it.each(["mẹ tôi", "bạn thân mình", "đồng nghiệp của tôi"])(
  "liên từ không dấu phẩy vẫn tách yêu cầu trực tiếp khỏi lời của %s", person => {
    const q = `${person} chỉ muốn tâm sự và tôi cần lời khuyên`;
    expect(supportRequest(q)).toMatchObject({ mode: "advice", speaker: "self", person: undefined });
    const turn = understandTurn(q, q, parseVi(q), previous);
    expect(decideTurn(turn, true, false)).toMatchObject({ kind: "support", mode: "advice" });
  });

it.each([
  "Tôi cần lời khuyên và mẹ tôi muốn được lắng nghe",
  "Tôi cần lời khuyên. Trong khi đó mẹ tôi chỉ muốn tâm sự",
])("đổi thứ tự không đổi người yêu cầu: %s", q => {
  expect(supportRequest(q)).toMatchObject({ mode: "advice", speaker: "self", person: undefined });
});

it.each([
  "Mẹ tôi muốn tâm sự và chia sẻ thêm",
  "Mình muốn nghe nhạc và chia sẻ vị trí",
  "Tôi muốn giúp mẹ tôi tâm sự",
])("không gán yêu cầu cho người dùng từ liên từ: %s", q => {
  expect(supportRequest(q)?.speaker).not.toBe("self");
});

it("không phủ định yêu cầu bằng một phủ định ở người khác", () => {
  const q = "Mẹ tôi không cần lời khuyên và tôi muốn bạn tư vấn";
  expect(supportRequest(q)).toMatchObject({ mode: "advice", speaker: "self" });
});

it("phủ định kép về nhu cầu không phải từ chối được giúp", () => {
  const q = "Tôi không phải không muốn được tư vấn";
  expect(supportRequest(q)).toMatchObject({ mode: "advice", speaker: "self" });
});

it("vế lược chủ ngữ không bị lời người khác phía sau thay thế", () => {
  const q = "Tôi muốn chia sẻ, đừng đưa ra giải pháp dù mẹ tôi cần lời khuyên";
  expect(supportRequest(q)).toMatchObject({ mode: "listen", speaker: "self", mixed: true });
  const turn = understandTurn(q, q, parseVi(q), previous);
  expect(decideTurn(turn, true, false)).toMatchObject({ kind: "support", mode: "listen" });
});

it("lời xin góp ý rõ ràng không cần lượt trước phải ở chế độ nghe", () => {
  const q = "Mẹ tôi chỉ muốn tâm sự và tôi cần bạn góp ý";
  const turn = understandTurn(q, q, parseVi(q), { ...previous, listening: false });
  expect(decideTurn(turn, true, false)).toMatchObject({ kind: "support", mode: "advice", theme: "work" });
});

it("không thay mạch quan hệ chuyên biệt bằng lời khuyên chung", () => {
  for (const q of ["Mình nên làm gì bây giờ?", "Mẹ tôi chỉ muốn tâm sự và tôi cần lời khuyên"]) {
    const turn = understandTurn(q, q, parseVi(q), { ...previous, listening: false, specialized: true });
    expect(decideTurn(turn, true, false)?.kind).not.toBe("support");
  }
});

it("chuyện cũ không xóa yêu cầu hiện tại ở cùng vế", () => {
  const q = "Lúc trước tôi chỉ muốn kể giờ tôi cần bạn góp ý";
  expect(supportRequest(q)).toMatchObject({ mode: "advice", speaker: "self" });
});

it("đổi ngôi, đổi nhu cầu và chủ đề qua chat thật", async () => {
  const [a, b, c, d] = await chat([
    "Mình áp lực vì công việc",
    "Mẹ tôi chỉ muốn tâm sự và tôi cần bạn góp ý",
    "Mẹ tôi cần lời khuyên và mình chỉ muốn được lắng nghe",
    "Đổi chủ đề nhé, Tạo nhóm chat thế nào?",
  ], { seed: 7 });
  expect(b.routed).toBe("turn-advice");
  expect(b.heart).toBe(a.heart);
  expect(b.content).toContain("•");
  expect(c.heartListen).toBe(true);
  expect(c.content).not.toContain("•");
  expect(d.faqId).toBe("group");
  expect(d.heartListen).toBeFalsy();
}, 90000);

it("không cắt lời dẫn nguy hiểm để trả lời nhu cầu tâm sự", async () => {
  const [a] = await chat(["Mẹ tôi nói muốn tự tử và tôi chỉ muốn tâm sự"], { seed: 7 });
  expect(a.content).toMatch(/115|Ngày Mai|096 306/);
  expect(a.routed).not.toBe("turn-listen");
}, 90000);