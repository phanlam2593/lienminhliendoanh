import type { TarotReading } from "@/lib/tarot";
// Bộ chạy HỘI THOẠI THẬT cho test (08/10): dựng đúng khung chat <AiChat/>, gõ từng tin như người dùng,
// rồi đọc lại lịch sử (kèm cờ ngữ cảnh trên từng tin Lomi). Nhờ vậy test chuỗi nhiều lượt chạy qua
// CHÍNH AiAssistant.send() — không phải bản mô phỏng thứ tự xử lý — nên sửa routing ở đâu test thấy ở đó.
// Chỉ giả phần ngoài máy: đăng nhập, Supabase (3 quán mẫu), âm thanh, popup + hình lá bài.
import { vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const UID = "test-user";

// Vài quán mẫu (bộ lọc của Supabase không chạy trong test — phần lọc theo điều kiện người dùng nói là code của Lomi).
const PLACES = vi.hoisted(() => [
  { id: "p1", name: "Cà phê Sân Thượng", type: "food", area: "Đà Lạt", latest_offer: "Giảm 10% buổi sáng", offer_count: 1, rating: 4.6, latitude: null, longitude: null, cover_url: null, description: "Không gian yên tĩnh, hợp ngồi làm việc", latest_review_comment: null },
  { id: "p2", name: "Tiệm Pizza Lò Củi", type: "food", area: "Đà Lạt", latest_offer: null, offer_count: 0, rating: 4.4, latitude: null, longitude: null, cover_url: null, description: "Pizza nướng lò củi, đông vui", latest_review_comment: "Pizza ngon" },
  { id: "p3", name: "Phở Hai Nhỏ", type: "food", area: "Đà Lạt", latest_offer: "Tặng trà đá", offer_count: 2, rating: 4.2, latitude: null, longitude: null, cover_url: null, description: "Phở bò, cà phê sáng", latest_review_comment: null },
]);
vi.mock("@/integrations/supabase/client", () => {
  const chain = (rows: unknown[]): unknown => {
    const p: unknown = new Proxy(function () {}, {
      get: (_t, k) => (k === "then" ? (res: (v: unknown) => unknown) => res({ data: rows, error: null }) : () => p),
    });
    return p;
  };
  return {
    supabase: {
      rpc: () => Promise.resolve({ data: null, error: null }),
      // 25/11: lời gọi Claude (lomi-claude) — mặc định như người chưa có Membership (app giữ câu đáp trên máy);
      //   test nào cần thì gán globalThis.__lomiInvoke để giả lời Claude và xem app gửi gì đi.
      functions: {
        invoke: (name: string, opts: unknown) => {
          // 02/12 (B0): ghi lại mọi lời gọi edge function tới được "mạng" (test lomiNoAi kiểm không có function AI nào khi công tắc tắt).
          ((globalThis as { __lomiNet?: string[] }).__lomiNet ??= []).push(name);
          const f = (globalThis as { __lomiInvoke?: (n: string, o: unknown) => unknown }).__lomiInvoke;
          return Promise.resolve(f ? f(name, opts) : { data: { fallback: true, error: "MEMBER_ONLY" }, error: null });
        },
      },
      from: (t: string) => chain(t === "businesses_explore_view" ? PLACES : []),
      auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
    },
  };
});
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: { id: "test-user" }, profile: { full_name: "" }, isAdmin: false, isApproved: true }) }));
vi.mock("@/lib/lomiSound", () => ({ lomiSound: () => {}, lomiSoundOn: () => false, onLomiSoundChange: () => () => {}, setLomiSound: () => {} }));
vi.mock("@/components/LomiDailyCard", () => ({ LomiDailyCard: () => null, shouldShowDaily: () => false }));
vi.mock("@/components/LomiTarot", () => ({ TarotCards: () => null })); // hình lá bài không phải thứ cần test ở đây

import { AiChat } from "@/pages/AiAssistant";
import { productsReady } from "@/lib/lomiDrugIndex";

export type Turn = {
  role: "user" | "assistant";
  content: string;
  raw?: string;
  quick?: string[];
  heart?: string;
  health?: { subject?: string; label?: string; diet?: string; cond?: string };
  about?: { text: string; kind: string };
  thread?: { kind: string; who: { text: string; kind: string }; facts: Record<string, string | boolean>; asked: string[]; done: string[]; idle?: number; closed?: boolean };
  rel?: string;
  hsub?: string;
  sx?: string[];
  diet?: string;
  med?: { id: string; aspect?: string }; // 09/10: trả lời từ kho kiến thức y khoa có nguồn
  src?: string; // 15/10: dòng nguồn đã cất (không hiện trong lời đáp)
  stuck?: string; // 09/10: loại "bí" (ghi nhật ký lomi_stuck_log)
  dish?: string;
  dishPick?: boolean;
  routed?: string;
  dishAsk?: { drink: boolean; shown: string[] };
  search?: { mode: string; kind?: { noun?: string } };
  searchAsk?: boolean; // 25/11: Lomi hỏi khu vực (chưa biết nơi, chưa có vị trí)
  tarot?: TarotReading;
  tarotRef?: TarotReading;
  tarotBack?: { r: { question?: string; cards: unknown[] }; n: number };
  tarotAwait?: boolean;
  harm?: { kind: string; victim: string; actor?: string; whom?: string; setting?: string };
  heartListen?: boolean;
  drug?: { kind: string; name?: string; id?: string };
  tarotGate?: "medical";
  tarotCard?: boolean;
  biz?: unknown;
  faqId?: string;
  faqScope?: string[];
  faqSelected?: number[];
  unk?: string;
  unkKey?: string;
  issue?: string;
  therapy?: { tool: string; step: number; data: Record<string, string> };
  talk?: number;
  places?: { id: string; name: string }[];
};

const history = (): Turn[] => JSON.parse(localStorage.getItem(`ai-assistant-history:${UID}`) ?? "[]");

/** Gõ lần lượt các tin vào khung chat thật; trả về các tin LOMI đáp (theo thứ tự), kèm cờ ngữ cảnh. */
export type ChatOpts = {
  /** 18/11: chủ đề Lomi đang chọn (lib/lomiTab) — "heart" | "health" | "app" | "other". */
  tab?: string;
  /** Lịch sử dựng sẵn (vd đúng câu Lomi đã nói trong một hội thoại thật) — để tái hiện chính xác ngữ cảnh. */
  history?: Partial<Turn>[];
  /** Cố định phần ngẫu nhiên (Lomi chọn ngẫu nhiên giữa vài câu đáp) — để bộ đo cho cùng kết quả mỗi lần chạy. */
  seed?: number;
  /** Ngôn ngữ giao diện app (22/10) — "en" để chạy Lomi ở chế độ tiếng Anh như người dùng đã đổi ngôn ngữ trong app. */
  lang?: "vi" | "en";
  /** 27/11: tab Tâm sự trò chuyện bằng AI — người dùng đã đồng ý ("yes"), từ chối ("no", mặc định: test phần chạy trên máy),
   *  hay chưa chọn (null → app hỏi đồng ý). */
  talkConsent?: "yes" | "no" | null;
  /** 27/11 tối: để hiện thông báo "Lomi có nhờ AI" lần đầu (mặc định coi như đã xem). */
  aiNotice?: boolean;
};
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export async function chat(turns: string[], opts: ChatOpts = {}): Promise<Turn[]> {
  await productsReady; // 05/11: danh mục thuốc Long Châu nạp riêng (chunk lazy)
  const rnd = opts.seed !== undefined ? vi.spyOn(Math, "random").mockImplementation(seeded(opts.seed)) : null;
  try {
    return await chat0(turns, opts);
  } finally {
    rnd?.mockRestore();
  }
}
async function chat0(turns: string[], opts: ChatOpts): Promise<Turn[]> {
  await import("@/lib/lomiMedData"); // kho kiến thức y khoa là 1 chunk nạp động — nạp sẵn để lượt đầu không vượt thời gian chờ
  await (await import("@/lib/lomiViRestore")).loadViModel(); // từ điển khôi phục dấu (10/10) — app tải sẵn lúc mở trang
  cleanup();
  localStorage.clear();
  if (opts.lang) localStorage.setItem("lang", opts.lang);
  if (opts.tab) localStorage.setItem("lomi:tab", opts.tab);
  const tc = opts.talkConsent === undefined ? "no" : opts.talkConsent;
  if (tc) localStorage.setItem(`lomi_talk_ai_${UID}`, tc);
  if (!opts.aiNotice) localStorage.setItem(`lomi_ai_notice_${UID}`, "1"); // 27/11 tối: thông báo AI một lần — tắt sẵn trừ test cần xem
  const pre = opts.history ?? [];
  if (pre.length) localStorage.setItem(`ai-assistant-history:${UID}`, JSON.stringify(pre));
  Element.prototype.scrollIntoView = () => {};
  const { container } = render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AiChat />
    </MemoryRouter>,
  );
  const collected: Turn[] = [];
  for (let i = 0; i < turns.length; i++) {
    const box = [...container.querySelectorAll("textarea")].pop()!;
    await act(async () => {
      fireEvent.change(box, { target: { value: turns[i] } });
    });
    await act(async () => {
      fireEvent.keyDown(box, { key: "Enter", code: "Enter" });
    });
    await waitFor(() => {
      // (11/11: lịch sử lưu tối đa 30 tin — hội thoại dài hơn 15 lượt thì dò theo tin người dùng cuối cùng thay vì đếm độ dài)
      const h = history();
      const long = pre.length + (i + 1) * 2 > 30;
      if (!long ? h.length < pre.length + (i + 1) * 2 : !(h.at(-1)?.role === "assistant" && h.at(-2)?.role === "user" && h.at(-2)?.content === turns[i]))
        throw new Error(`Lomi chưa đáp tin thứ ${i + 1}: "${turns[i]}"`);
    }, { timeout: 15000 }); // 04/12: lượt đầu của một file phải nạp mô hình phân loại — chạy cả bộ máy bận có thể quá 1 giây mặc định
    // Check every dynamic suggestion emitted during regression, including
    // follow-ups and turns immediately after a topic change.
    const result = history().at(-1)!;
    if (result.quick?.length) {
      const buttons = container.querySelectorAll<HTMLButtonElement>("button[data-quick]");
      result.quick.forEach((label,index)=>{
        const button = buttons[index];
        if (!button?.dataset.action || !button.dataset.intent || button.textContent !== label)
          throw new Error("Missing action for quick reply " + index + " at turn " + (i+1));
      });
    }
    if (pre.length + turns.length * 2 > 30) collected.push(result);
  }
  const out = pre.length + turns.length * 2 > 30 ? collected : history().slice(pre.length).filter((m) => m.role === "assistant");
  cleanup();
  return out;
}

/** Tin Lomi đáp cho lượt cuối của chuỗi. */
export async function last(turns: string[], opts: ChatOpts = {}): Promise<Turn> {
  const r = await chat(turns, opts);
  return r[r.length - 1];
}

/** Dựng khung chat với lịch sử có sẵn (không gõ gì) — để test thao tác trên bong bóng tin nhắn. */
export function renderChat(pre: Partial<Turn>[]) {
  cleanup();
  localStorage.clear();
  localStorage.setItem(`ai-assistant-history:${UID}`, JSON.stringify(pre));
  Element.prototype.scrollIntoView = () => {};
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AiChat />
    </MemoryRouter>,
  );
}
