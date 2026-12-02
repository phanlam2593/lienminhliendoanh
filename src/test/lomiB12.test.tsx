// 03/12 — đợt 5 (AI tắt, lõi viCore): lời "nghe nè" chung chung khi lõi chấm chắc một mảng, xem ba lá, tìm chỗ ăn gần bệnh viện,
// cách nói triệu chứng theo trật tự khác, chủ shop tìm đầu ra / giới thiệu dịch vụ, nấu với nguyên liệu có sẵn.
// Câu Claude tự viết (dev_b12, dev_b13) — không lấy từ bộ giữ riêng.
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { bizAct } from "@/lib/viAnalyze";
import { detectTarot } from "@/lib/tarot";
import { isCookAsk } from "@/lib/lomiCook";

const T = 60000;

describe("lõi chấm chắc → không 'nghe nè' chung chung", () => {
  it("tự trách → tâm sự", async () => {
    const m = await last(["em không trách ai, chỉ thấy mình ngu khi cứ tin người ta"]);
    expect(m.content).not.toMatch(/^Ừa?, Lomi nghe nè/);
  }, T);
  it("cạn năng lượng → tâm sự", async () => {
    const m = await last(["dạo này mình thấy cạn năng lượng, ai cũng dựa vào mình"]);
    expect(m.content).not.toMatch(/^Ừa?, Lomi nghe nè\. Có gì kể tiếp/);
  }, T);
});

describe("Tarot: xem / bốc ba lá", () => {
  it.each([["xem giúp mình ba lá về công việc năm sau"], ["bốc thử 3 lá chuyện tình cảm"]])("%s", (q) => expect(detectTarot(q)).not.toBeNull());
});

describe("chỗ ăn GẦN bệnh viện là tìm chỗ ăn", () => {
  it("quán cháo nào gần bệnh viện nhi", async () => {
    expect((await last(["quán cháo nào gần bệnh viện nhi"])).content).not.toMatch(/danh sách bệnh viện/);
  }, T);
  it("vẫn trả lời tìm bệnh viện", async () => {
    expect((await last(["bệnh viện nào gần đây khám nhi"])).content).toMatch(/bệnh viện|phòng khám/);
  }, T);
});

describe("triệu chứng nói theo trật tự khác", () => {
  it.each([
    ["bác sĩ nói tôi bị sỏi trong thận, có nguy hiểm không", /sỏi thận/i],
    ["xét nghiệm thấy men gan cao thì phải kiêng gì", /men gan/i],
  ])("%s", async (q, re) => {
    expect((await last([q])).content).toMatch(re);
  }, T);
});

describe("chủ shop: đầu ra, giới thiệu dịch vụ; nấu với đồ có sẵn", () => {
  it("bizAct", () => {
    expect(bizAct("tôi trồng rau sạch, muốn tìm quán ăn nhập mối đều")).toBe(true);
    expect(bizAct("làm dịch vụ sửa điện nước, có cách nào cho người quanh đây biết tới")).toBe(true);
    expect(bizAct("tìm quán ăn ngon gần đây")).toBe(false);
  });
  it("isCookAsk: có nguyên liệu + làm bữa gì", () => {
    expect(isCookAsk("có trứng với mì gói, làm bữa sáng gì cho nhanh")).toBe(true);
  });
});
