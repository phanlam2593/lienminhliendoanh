// 04/12 — Kir: "thẻ sức khoẻ có nguồn cho triệu chứng hay gặp". Các triệu chứng Lomi còn bí nhiều nhất trong các bộ GPT
// (đau gót chân, ngón tay trắng bệch khi lạnh, nghe tiếng tim đập trong tai, móng có sọc, hay khát nước)
// → thẻ lấy từ trang NHS / Mayo Clinic Claude tự mở đọc (lib/lomiHealthFacts, early: true).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { healthFactEarly } from "@/lib/lomiHealthFacts";

const T = 60000;

describe("thẻ triệu chứng có nguồn", () => {
  it.each([
    ["bắp chân cứ giật giật hoài có sao không", /quá 2 tuần/],
    ["sáng dậy bước xuống giường đau gót chân quá", /viêm cân gan chân/],
    ["đầu ngón tay hay tái nhợt khi rửa nước lạnh", /Raynaud/],
    ["nằm xuống là nghe tiếng tim đập trong tai", /nhịp mạch/],
    ["móng tay có nhiều sọc dọc có sao không", /vô hại/],
    ["dạo này uống bao nhiêu nước vẫn khát", /tiểu đường/],
  ])("%s", (q, re) => {
    const a = healthFactEarly(q);
    expect(a).toMatch(re);
    expect(a).toMatch(/📚 Nguồn: (NHS|Mayo)/);
  });
  it.each([["con tôi co giật mắt trợn ngược sùi bọt mép"], ["nay nghe nhạc bằng tai nghe mới mua sướng ghê"], ["chân bị nứt gót khô quá"], ["món này ăn cay quá"]])(
    "không giành câu khác: %s",
    (q) => expect(healthFactEarly(q) ?? "").not.toMatch(/Đau gót|Raynaud|ù tai|Móng có sọc|Hay khát/),
  );
  it("trong khung chat: là chuyện sức khoẻ, không báo khó thở khi ngón tay tím tái vì lạnh", async () => {
    const m = await last(["trời lạnh mấy ngón tay trắng bệch rồi tím tái"]);
    expect(m.content).toMatch(/Raynaud/);
    expect(m.content).not.toMatch(/khó thở nặng/);
    expect(m.health).toBeTruthy();
  }, T);
  it("'bắt đầu từ đâu' không phải than đau đầu", async () => {
    const m = await last(["định khởi nghiệp bán đồ ăn vặt online, bắt đầu từ đâu"]);
    expect(m.content).not.toMatch(/chuyện ở \*\*đầu\*\*/);
  }, T);
});
