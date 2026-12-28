import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn(async () => ({ data: null, error: null }));
const insert = vi.fn(async () => ({ error: null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...(a as [])),
    from: () => ({ insert: (...a: unknown[]) => insert(...(a as [])) }),
    auth: { getUser: async () => ({ data: { user: { id: "user-a" } } }) },
  },
}));

import { redactContact } from "@/lib/privacyRedact";
import { logUnanswered, lookupLearned, learnAnswer, sendFeedback } from "@/lib/lomiLearn";
import { recordStuck } from "@/lib/lomiStuckLog";
import { syncAccountState, resetAccountStateForTest } from "@/lib/accountState";
import { queryClient } from "@/lib/queryClient";
import { lomiTab } from "@/lib/lomiTab";

const sent = () => JSON.stringify([rpc.mock.calls, insert.mock.calls]);

describe("che thông tin liên hệ trước khi câu chat rời máy", () => {
  beforeEach(() => { rpc.mockClear(); insert.mockClear(); });

  it("che số điện thoại, số giấy tờ và email", () => {
    expect(redactContact("gọi 0901234567 giúp mình")).toBe("gọi [số] giúp mình");
    expect(redactContact("zalo +84 901 234 567 nha")).toBe("zalo [số] nha");
    expect(redactContact("cccd 079.123.456.789")).toBe("cccd [số]");
    expect(redactContact("mail lan.nguyen@example.com đó")).toBe("mail [email] đó");
  });

  it("giữ nguyên liều lượng, giá tiền, giờ và câu thường", () => {
    for (const s of ["uống paracetamol 500mg mỗi 6 giờ", "giá 1.250.000đ", "sốt 38,5 độ từ 20:30", "bói tình duyên năm 2027", "tôi không ăn được"])
      expect(redactContact(s)).toBe(s);
  });

  it("câu Lomi bí: cả mẫu và khoá gửi đi đều không còn số điện thoại / email", () => {
    logUnanswered("số của mình 0901234567, mail a.b@example.com làm sao", "so cua minh 0901234567 mail a.b@example.com lam sao");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(sent()).not.toMatch(/0901234567|example\.com/);
    const [, args] = rpc.mock.calls[0] as unknown as [string, { _key: string; _sample: string }];
    expect(args._sample).toBe("số của mình [số], mail [email] làm sao");
  });

  it("câu thường gửi đi không đổi (không ảnh hưởng gộp câu trùng)", () => {
    logUnanswered("Quán nào mở sau 22 giờ?", "quan nao mo sau 22 gio");
    const [, args] = rpc.mock.calls[0] as unknown as [string, { _key: string; _sample: string }];
    expect(args).toEqual({ _key: "quan nao mo sau 22 gio", _sample: "Quán nào mở sau 22 giờ?" });
  });

  it("tra câu đã học và ghi câu đã học dùng CÙNG một khoá đã che", async () => {
    await lookupLearned("nhắn 0901234567 kiểu gì");
    learnAnswer("nhắn 0901234567 kiểu gì", "claim");
    const keys = rpc.mock.calls.map((c) => (c as unknown as [string, { _key: string }])[1]._key);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[0]).not.toMatch(/\d{9}/);
  });

  it("góp ý: che câu hỏi và ghi chú, giữ nguyên câu Lomi đã trả lời", async () => {
    await sendFeedback("mình 0901234567", "Gọi 1900 599 920 nha", "wrong", "liên hệ c@example.com");
    const row = (insert.mock.calls[0] as unknown as [Record<string, string>])[0];
    expect(row.question).toBe("mình [số]");
    expect(row.note).toBe("liên hệ [email]");
    expect(row.answer).toBe("Gọi 1900 599 920 nha");
  });

  it("nhật ký bí của admin: che lượt người dùng, giữ lượt Lomi; người thường không gửi gì", () => {
    const e = { kind: "fallback" as const, question: "sđt 0901234567", reply: "…", context: [{ r: "u" as const, t: "0901234567" }, { r: "a" as const, t: "Gọi 1900 599 920" }] };
    recordStuck(e, false);
    expect(rpc).not.toHaveBeenCalled();
    recordStuck(e, true);
    const [, args] = rpc.mock.calls[0] as unknown as [string, { _question: string; _context: { t: string }[] }];
    expect(args._question).toBe("sđt [số]");
    expect(args._context.map((c) => c.t)).toEqual(["[số]", "Gọi 1900 599 920"]);
  });
});

describe("tách trạng thái theo tài khoản trên máy dùng chung", () => {
  const seed = () => {
    localStorage.setItem("lomi:tab", "heart");
    localStorage.setItem("lmld:community:channel", JSON.stringify({ location: "Khu A", topic: "housing" }));
    sessionStorage.setItem("lmld:community:channel", "x");
    localStorage.setItem("ai-assistant-history:user-a", JSON.stringify([{ role: "user", content: "chuyện của A" }]));
    localStorage.setItem("lomi-mem:user-a", JSON.stringify({ name: "A" }));
    queryClient.setQueryData(["lomi-quality", "rows"], [{ question: "câu của người khác" }]);
    lomiTab.cur = "heart";
  };
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); queryClient.clear(); resetAccountStateForTest(); });

  it("tài khoản khác đăng nhập: không thừa hưởng chủ đề Lomi, kênh cộng đồng, dữ liệu đã tải", () => {
    syncAccountState("user-a");
    seed();
    syncAccountState(null);
    syncAccountState("user-b");
    expect(localStorage.getItem("lomi:tab")).toBeNull();
    expect(localStorage.getItem("lmld:community:channel")).toBeNull();
    expect(sessionStorage.getItem("lmld:community:channel")).toBeNull();
    expect(lomiTab.cur).toBeNull();
    expect(queryClient.getQueryData(["lomi-quality", "rows"])).toBeUndefined();
  });

  it("không xoá lịch sử và trí nhớ hợp lệ của chính chủ", () => {
    syncAccountState("user-a");
    seed();
    syncAccountState(null);
    syncAccountState("user-b");
    syncAccountState(null);
    syncAccountState("user-a");
    expect(localStorage.getItem("ai-assistant-history:user-a")).toContain("chuyện của A");
    expect(localStorage.getItem("lomi-mem:user-a")).toContain("A");
  });

  it("đăng xuất: bỏ dữ liệu đã tải khỏi bộ nhớ; chính chủ đăng nhập lại giữ lựa chọn", () => {
    syncAccountState("user-a");
    seed();
    syncAccountState(null);
    expect(queryClient.getQueryData(["lomi-quality", "rows"])).toBeUndefined();
    syncAccountState("user-a");
    expect(localStorage.getItem("lomi:tab")).toBe("heart");
  });

  it("mở lại app sau khi phiên cũ hết hạn rồi người khác đăng nhập", () => {
    syncAccountState("user-a");
    seed();
    resetAccountStateForTest(); // đóng hẳn app
    syncAccountState(null);
    syncAccountState("user-b");
    expect(localStorage.getItem("lomi:tab")).toBeNull();
  });

  it("làm mới trang khi vẫn là một tài khoản: giữ nguyên", () => {
    syncAccountState("user-a");
    seed();
    resetAccountStateForTest();
    syncAccountState("user-a");
    expect(localStorage.getItem("lomi:tab")).toBe("heart");
    expect(queryClient.getQueryData(["lomi-quality", "rows"])).toBeDefined();
  });
});
