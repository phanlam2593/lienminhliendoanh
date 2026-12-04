// 04/12 — Kir: "mẹo nấu ăn dùng cho nhiều món" (luộc, hấp, kho, chiên, xào, nướng, ướp, rã đông, bảo quản…).
// Trước: 6/32 câu dev (dev_b43) — phần lớn "Lomi chưa biết"; "luộc gà da vàng" còn bị đọc thành bệnh VÀNG DA.
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { cookTip } from "@/lib/lomiCookTips";

const T = 60000;

describe("mẹo kỹ thuật nấu chung", () => {
  it.each([
    ["hấp gà sao cho thịt không bị khô", "tech-steam"],
    ["luộc gà da vàng giòn không bị nứt da", "tech-boil-meat"],
    ["đồ chiên hay bị ngấm dầu là do đâu", "tech-fry"],
    ["chiên khoai tây giòn như ngoài tiệm", "tech-fry"],
    ["thịt nướng cháy ngoài mà trong còn sống", "tech-roast"],
    ["kho cá sao cho thấm mà không nát", "tech-braise"],
    ["xào mực sao cho giòn không dai", "tech-stirfry"],
    ["ướp thịt qua đêm để ngoài được không", "tech-marinate"],
    ["ninh xương bị đục nước là sao", "tech-broth"],
    ["rã đông thịt nhanh mà an toàn", "tech-thaw"],
    ["nấu cơm bị nhão thì cứu sao", "tech-rice"],
    ["nấu đậu đen lâu mềm quá", "tech-beans"],
    ["bảo quản dâu tây được lâu", "tech-store"],
    ["chần rau là làm sao", "tech-blanch"],
  ])("%s → %s", (q, id) => expect(cookTip(q)?.id).toBe(id));
  it("mẹo riêng từng món vẫn thắng mẹo chung", () => {
    expect(cookTip("thịt kho bị khô quắt")?.id).toBe("braise");
    expect(cookTip("chiên cá bị dính chảo")?.id).toBe("fish-stick");
    expect(cookTip("nấu cháo bằng nồi cơm điện tỉ lệ gạo nước sao")?.id).toBe("porridge");
  });
  it.each([
    ["luộc gà da vàng giòn không bị nứt da", /Luộc thịt/],
    ["ướp thịt qua đêm để ngoài được không", /tủ mát|ngăn mát/],
    ["thịt đông đá lấy ra để ngoài cho tan được không", /Rã đông/],
    ["thịt tươi để tủ mát được mấy ngày", /1–2 ngày/],
  ])("trong khung chat: %s", async (q, re) => {
    const m = await last([q], { tab: "food" });
    expect(m.content).toMatch(re);
    expect(m.content).not.toMatch(/vàng da \/ vàng mắt|Đồ ăn thừa/);
  }, T);
});
