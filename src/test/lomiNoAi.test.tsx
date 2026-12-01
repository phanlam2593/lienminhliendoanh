// 02/12/2026 (B0 — Kir: "tạm tắt AI", mục tiêu Lomi chạy hoàn toàn không cần mô hình AI).
// Công tắc AI (lib/lomiAi) mặc định TẮT. Test này gõ thật qua khung chat ở MỌI tab — kể cả đúng những câu trước đây đi đường AI
// (AI đọc câu trước, AI tâm sự, câu bí → AI, câu lạc chủ đề tab → AI) và đã "đồng ý dùng AI" — rồi kiểm:
//   1) không có lời gọi nào tới edge function AI (lomi-claude, ai-assistant, lomi-understand, lomi-eval) ra tới "mạng";
//   2) không chỗ nào trong code còn định gọi AI rồi mới bị chặn ở aiInvoke (mọi đường đã được khoá ở tầng quyết định);
//   3) Lomi vẫn đáp đủ mọi lượt, không lượt nào mang cờ claude / routed bởi AI.
import { beforeEach, describe, expect, it } from "vitest";
import { chat } from "./lomiChatHarness";
import { LOMI_AI_FUNCTIONS, blockedAiCalls, lomiAiOn, resetBlockedAiCalls } from "@/lib/lomiAi";
import { claudeEligible, routeEligible, talkEligible, tabClaudeEligible } from "@/lib/lomiClaude";

const g = globalThis as { __lomiNet?: string[] };
beforeEach(() => {
  g.__lomiNet = [];
  resetBlockedAiCalls();
});
const aiNet = () => (g.__lomiNet ?? []).filter((n) => LOMI_AI_FUNCTIONS.has(n));

const CASES: { tab?: string; turns: string[] }[] = [
  { tab: "heart", turns: ["dạo này a buồn quá", "ny a bỏ đi rồi", "chắc tại a ko đủ tốt"] },
  { tab: "health", turns: ["con em bi sot 39 do tu sang", "uong gi cho ha"] },
  { tab: "health", turns: ["có cách nào chữa dứt điểm cái vụ kia không"] },
  { tab: "food", turns: ["quán lẩu cho nhóm 6 người ở đà lạt"] },
  { tab: "cook", turns: ["cách nấu canh chua cá lóc"] },
  { tab: "tarot", turns: ["khi nào a mới trúng số"] },
  { tab: "biz", turns: ["quán cf của a vắng khách quá phải làm sao"] },
  { tab: "app", turns: ["sao tui ko nhận được ưu đãi"] },
  { turns: ["hôm qua thấy cái đó lạ lắm, kiểu như lần trước ấy", "ý là vụ đó đó"] },
  { turns: ["giải thích thuyết tương đối giùm"] },
];

describe("B0 — Lomi chạy KHÔNG có AI", () => {
  it("công tắc AI mặc định tắt và mọi điều kiện gọi AI đều trả false", () => {
    expect(lomiAiOn()).toBe(false);
    const risk = null;
    expect(claudeEligible({ stuck: "fallback", question: "có cách nào chữa dứt điểm không", reply: "…", risk })).toBe(false);
    expect(tabClaudeEligible({ tab: "health", sense: true, question: "a mệt mỏi quá trời luôn", risk })).toBe(false);
    expect(talkEligible({ tab: "heart", reply: { role: "assistant", content: "Lomi nghe nè" }, question: "a buồn quá", risk })).toBe(false);
    expect(routeEligible({ tab: "food", typed: "quán lẩu cho nhóm 6 người", risk, danger: false })).toBe(false);
  });

  for (const c of CASES) {
    it(`[${c.tab ?? "tự do"}] ${c.turns[0]}`, async () => {
      const out = await chat(c.turns, { tab: c.tab, talkConsent: "yes", seed: 7 });
      expect(out).toHaveLength(c.turns.length);
      for (const m of out) {
        expect(m.content.trim().length).toBeGreaterThan(0);
        expect((m as { claude?: boolean }).claude).toBeFalsy();
        expect(m.routed ?? "").not.toMatch(/ai/);
      }
      expect(aiNet()).toEqual([]);
      expect(blockedAiCalls()).toEqual([]);
    }, 60000);
  }
});
