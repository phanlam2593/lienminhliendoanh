// ─────────────────────────────────────────────────────────────────────────────
// CÔNG TẮC AI CỦA LOMI (02/12/2026 — B0, Kir: "Lomi chưa có người dùng, e cứ tạm tắt đi"; mục tiêu cuối: Lomi chạy hoàn toàn
// không cần mô hình AI nào).
//
// MỘT chỗ duy nhất quyết định Lomi có được gọi AI hay không. Mọi lời gọi tới edge function AI của Lomi đều phải đi qua aiInvoke():
//   • lomi-claude      — AI đọc câu trước (mode "route"), AI tâm sự (mode "talk"), câu Lomi bí → AI (Anthropic / Groq / Gemini / OpenRouter)
//   • ai-assistant     — chế độ "Lomi AI" cũ (Gemini / cổng AI của Lovable; AI_ENABLED trong AiAssistant.tsx vẫn = false)
//   • lomi-understand  — mô hình e5 hiểu nghĩa câu trên máy chủ (embedding)
//   • lomi-eval        — chấm điểm bằng AI (chỉ script đo gọi, app không gọi)
// Code AI vẫn giữ nguyên; công tắc TẮT thì aiInvoke() trả { error: "AI_OFF" } ngay, không gửi gì ra mạng.
//
// Mặc định: TẮT. Bật lại khi dựng app với biến môi trường VITE_LOMI_AI=on (hoặc setLomiAi(true) trong test phần AI).
// Test src/test/lomiNoAi.test.tsx chạy nhiều hội thoại qua khung chat thật và hỏng nếu có lời gọi AI nào lọt qua khi tắt.
// ─────────────────────────────────────────────────────────────────────────────
export const LOMI_AI_FUNCTIONS: ReadonlySet<string> = new Set(["lomi-claude", "ai-assistant", "lomi-understand", "lomi-eval"]);

let on = import.meta.env.VITE_LOMI_AI === "on";

export const lomiAiOn = (): boolean => on;
/** Dùng trong test (bật để test phần AI, tắt để đo Lomi trên máy). */
export function setLomiAi(v: boolean): void {
  on = v;
}

/** Số lần có chỗ trong code định gọi AI lúc công tắc đang TẮT (đã bị chặn) — test dùng để bắt đường gọi chưa được khoá ở tầng trên. */
let blocked: string[] = [];
export const blockedAiCalls = (): readonly string[] => blocked;
export function resetBlockedAiCalls(): void {
  blocked = [];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- giữ đúng kiểu supabase.functions.invoke trả về (data: any) để chỗ gọi cũ không phải sửa
type InvokeResult = { data: any; error: { message: string } | null };

/** Gọi edge function AI của Lomi — chỉ khi công tắc đang BẬT. */
export async function aiInvoke(name: string, opts: { body: unknown }): Promise<InvokeResult> {
  if (!LOMI_AI_FUNCTIONS.has(name)) throw new Error(`aiInvoke: "${name}" không phải function AI của Lomi`);
  if (!on) {
    blocked.push(name);
    return { data: { error: "AI_OFF" }, error: null };
  }
  // (nạp lười: file này không kéo client Supabase vào các lớp thuần như lib/lomiClaude)
  const { supabase } = await import("@/integrations/supabase/client");
  return (await supabase.functions.invoke(name, opts)) as InvokeResult;
}
