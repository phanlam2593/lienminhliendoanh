// ─────────────────────────────────────────────────────────────────────────────
// TRÍ NHỚ CỦA LOMI (30/09, theo ý Kir) — Lomi nhớ vài điều người dùng TỰ KỂ để trò chuyện liền mạch:
// tên gọi, hoàn cảnh (đang tìm việc, vừa thất tình, đang ốm, sắp thi…), loại hình kinh doanh.
// Chỉ lưu trên máy người dùng (localStorage theo tài khoản), hoàn cảnh tự hết hạn sau 45 ngày.
// Người dùng hỏi "Lomi nhớ gì về mình?" để xem, "quên hết đi" để xoá.
// ─────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { detectAddr, explicitAddr, type Addr } from "@/lib/lomiAddress";
import type { BizCtx } from "@/lib/bizAdvisor";
import { VR, VN } from "@/lib/viMatch";

export type Sit = "jobless" | "working" | "heartbroken" | "single" | "inlove" | "sick" | "student";
export type LomiMem = { name?: string; sits?: Partial<Record<Sit, number>>; biz?: Pick<BizCtx, "type" | "noun">; addr?: Addr; addrLocked?: boolean };

const KEY = (uid: string) => `lomi-mem:${uid}`;
const TTL = 45 * 86400000;

export function loadMem(uid: string): LomiMem {
  try {
    const m = JSON.parse(localStorage.getItem(KEY(uid)) ?? "{}") as LomiMem;
    if (m.sits) for (const k of Object.keys(m.sits) as Sit[]) if (Date.now() - (m.sits[k] ?? 0) > TTL) delete m.sits[k];
    return m;
  } catch {
    return {};
  }
}
export function saveMem(uid: string, m: LomiMem) {
  try {
    localStorage.setItem(KEY(uid), JSON.stringify(m));
  } catch {
    /* bỏ qua */
  }
}
export function clearMem(uid: string) {
  try {
    localStorage.removeItem(KEY(uid));
  } catch {
    /* bỏ qua */
  }
}

const SIT_RE: [Sit, RegExp][] = [
  ["jobless", VN(/\b(thất nghiệp|mất việc|đang tìm việc|nghỉ việc rồi|bị đuổi việc|chưa có việc|không có việc|đang kiếm việc)\b/)],
  ["working", VN(/\b(mới có việc|đã có việc|(đang|mới) đi làm(?! (răng|giấy|hồ sơ|thủ tục|căn cước|hộ chiếu|xét nghiệm|tóc|móng|đẹp|thẻ|lại|về)\b)|vừa có việc)\b/)],
  ["heartbroken", VN(/\b(thất tình|vừa chia tay|bị đá|bị bỏ rồi|chia tay rồi|bị người yêu bỏ|mới chia tay)\b/)],
  ["single", VN(/\b(độc thân|đang ế|fa|chưa có người yêu|không có người yêu)\b/)],
  ["inlove", VN(/\b(có người yêu rồi|đang yêu|mới có người yêu|đang hẹn hò)\b/)],
  ["sick", VN(/\b(đang ốm|bị ốm|bị bệnh|đang bệnh|bị sốt|bị cảm(?! nắng (một |1 )?(anh|chị|em|cô|cậu|bạn|người|ai|nhỏ|đứa|thằng|crush|ông|gái|trai))|đang điều trị)\b/)],
  ["student", VN(/\b(sinh viên|học sinh|đang ôn thi|sắp thi|đang đi học|mùa thi)\b/)],
];
const CONFLICT: Partial<Record<Sit, Sit[]>> = {
  working: ["jobless"],
  jobless: ["working"],
  inlove: ["single", "heartbroken"],
  single: ["inlove"],
  heartbroken: ["inlove"],
};
export const SIT_PHRASE: Record<Sit, string> = {
  jobless: "mình đang thất nghiệp, đang tìm việc",
  working: "mình đang đi làm",
  heartbroken: "mình vừa thất tình",
  single: "mình đang độc thân",
  inlove: "mình đang có người yêu",
  sick: "mình đang bị ốm",
  student: "mình đang đi học, sắp thi",
};
const SIT_LABEL: Record<Sit, string> = {
  jobless: "đang tìm việc",
  working: "đang đi làm",
  heartbroken: "vừa trải qua chuyện buồn trong tình cảm",
  single: "đang độc thân",
  inlove: "đang có người thương",
  sick: "đang không khoẻ",
  student: "đang đi học / ôn thi",
};

const SELF = VN(/(^| )(mình|tôi|tui|em|anh|chị|tớ|t|tao|bố mày|nay|đang|vừa|mới|bị|hiện)( |$)/);
const NAME_BAD = new Set(["gì", "gi", "là", "chi", "đó", "ai", "nè", "nha", "đi"]);

/** Đọc câu người dùng → cập nhật trí nhớ. Trả về tên mới (nếu vừa giới thiệu) và hoàn cảnh mới thêm. */
export function learnFromText(uid: string, raw: string): { mem: LomiMem; newName?: string; newSits: Sit[] } {
  const mem = loadMem(uid);
  const newSits: Sit[] = [];
  let newName: string | undefined;
  const m =
    raw.match(VR(/(?:^|\s)(?:mình|tôi|tui|em|anh|chị|tớ|t)\s+tên(?:\s+là)?\s+([\p{L}]+(?:\s+[\p{L}]+)?)/iu)) ??
    raw.match(VR(/(?:gọi|kêu)\s+(?:mình|tôi|tui|em|anh|chị|tớ)\s+là\s+([\p{L}]+(?:\s+[\p{L}]+)?)/iu));
  if (m) {
    const words = m[1].split(/\s+/).filter((w) => !NAME_BAD.has(w.toLowerCase()));
    const nm = words
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
    if (nm && nm.length <= 20) {
      mem.name = nm;
      newName = nm;
    }
  }
  const n = ` ${normalizeVi(raw)} `;
  if (SELF.test(n) || n.trim().split(" ").length <= 4) {
    for (const [s, re] of SIT_RE)
      if (re.test(n)) {
        mem.sits = mem.sits ?? {};
        if (!mem.sits[s]) newSits.push(s);
        mem.sits[s] = Date.now();
        for (const c of CONFLICT[s] ?? []) delete mem.sits[c];
      }
  }
  if (newName || newSits.length) saveMem(uid, mem);
  return { mem, newName, newSits };
}

export function rememberBiz(uid: string, biz: Pick<BizCtx, "type" | "noun">) {
  if (!biz.type) return;
  const mem = loadMem(uid);
  mem.biz = { type: biz.type, noun: biz.noun };
  saveMem(uid, mem);
}
export function forgetBiz(uid: string) {
  const mem = loadMem(uid);
  delete mem.biz;
  saveMem(uid, mem);
}

/** Câu mô tả hoàn cảnh để ghép vào ngữ cảnh bói Tarot khi câu hỏi chung chung. */
export function situationContext(mem: LomiMem): string {
  return (Object.keys(mem.sits ?? {}) as Sit[]).map((s) => SIT_PHRASE[s]).join(", ");
}

export function isAskMemory(text: string) {
  // (05/12: hỏi NGƯỜI KHÁC có nhớ mình không — "tarot xem người yêu cũ có đang nhớ em không" — không phải hỏi trí nhớ của Lomi)
  if (VN(/\b(người yêu|người yêu cũ|người cũ|người ấy|người ta|anh ấy|cô ấy|chị ấy|ảnh|ổng|bả|crush|bạn trai|bạn gái|vợ|chồng|ny|ex|tarot|bói|lá bài)\b/).test(normalizeVi(text))) return false;
  return VN(/\b(nhớ gì về (mình|tôi|tui|em|anh)|biết gì về (mình|tôi|tui|em|anh)|(còn |có )?nhớ (mình|tôi|tui|em|anh)( là ai)? (không|ko|k|hông|hong|hem)|nhớ tên (mình|tôi|tui|em|anh)|tên (mình|tôi|tui|em|anh) là gì)\b/).test(
    normalizeVi(text),
  );
}
export function isForgetMemory(text: string) {
  return VN(/\b(quên hết đi|quên hết nha|xoá trí nhớ|đừng nhớ nữa|quên mình đi|quên tôi đi|xoá hết trí nhớ)\b/).test(normalizeVi(text));
}
export function memorySummary(mem: LomiMem, bizNoun?: string): string {
  const lines: string[] = [];
  if (mem.name) lines.push(`• Bạn tên ${mem.name}`);
  for (const s of Object.keys(mem.sits ?? {}) as Sit[]) lines.push(`• Bạn ${SIT_LABEL[s]}`);
  if (mem.biz?.type) lines.push(`• Bạn kinh doanh ${bizNoun ?? "một chỗ kinh doanh"}`);
  if (!lines.length)
    return "Lomi chưa nhớ gì nhiều về bạn nè 😊 Bạn cứ kể, kiểu “mình tên Lan”, “mình đang tìm việc” hay “mình bán cà phê” — Lomi sẽ nhớ để trò chuyện hợp với bạn hơn.";
  return `Lomi nhớ mấy điều bạn từng kể nè 😊\n${lines.join("\n")}\n\nLomi chỉ lưu trên máy của bạn thôi. Muốn Lomi quên hết thì gõ “quên hết đi” nha.`;
}

/** Phản hồi ngắn khi người dùng vừa kể hoàn cảnh (nếu không có luồng nào khác trả lời). */
export const SIT_REPLY: Record<Sit, { text: string; quick: string[] }> = {
  jobless: {
    text: "Lomi nghe rồi nè 🫂 Giai đoạn tìm việc nhiều áp lực lắm, nhưng đó chỉ là một khúc quanh thôi, không nói lên giá trị của bạn đâu. Lomi nhớ rồi — cần gì cứ hỏi nha.",
    quick: ["Bói xem bao giờ mình có việc làm", "Hôm nay ăn gì? 🎲"],
  },
  working: {
    text: "Yayy, chúc mừng bạn nha 🎉 Lomi nhớ rồi! Chúc công việc mới thật suôn sẻ.",
    quick: ["Bói xem công việc mới thế nào", "Hôm nay ăn gì? 🎲"],
  },
  heartbroken: {
    text: "Lomi gửi bạn một cái ôm thật chặt 🫂 Chuyện buồn cần thời gian để lành, cứ cho phép mình buồn một chút nha. Lomi ở đây nếu bạn muốn kể.",
    quick: ["Bói xem khi nào có người yêu mới", "Bói một lá cho hôm nay"],
  },
  single: {
    text: "Độc thân cũng có cái vui riêng đó 😄 Lomi nhớ rồi nha. Muốn làm quen bạn mới thì thử mục Làm quen trên Quẹt (/quet) xem!",
    quick: ["Bói xem khi nào có người yêu mới", "Quẹt là gì, dùng thế nào?"],
  },
  inlove: {
    text: "Ui, dễ thương quá 💞 Lomi nhớ rồi nha, chúc hai bạn thật hạnh phúc!",
    quick: ["Bói xem tình cảm sắp tới thế nào", "Hôm nay ăn gì? 🎲"],
  },
  sick: {
    text: "Thương bạn ghê 🥺 Nghỉ ngơi nhiều, uống đủ nước và làm đúng lời bác sĩ dặn nha. Nếu thấy nặng hơn thì đi khám liền đó. Lomi mong bạn mau khoẻ!",
    quick: ["Bói một lá cho hôm nay"],
  },
  student: {
    text: "Cố lên nha 📚 Nhớ ngủ đủ giấc, học theo từng phiên ngắn là nhớ bài lâu hơn đó. Lomi nhớ rồi — chúc bạn thi tốt!",
    quick: ["Bói xem kỳ thi sắp tới thế nào", "Bói một lá cho hôm nay"],
  },
};

/** Tên gọi: ưu tiên tên người dùng tự nói với Lomi, không có thì lấy ĐỦ họ tên trong hồ sơ
 *  (30/09 theo ý Kir: cắt chữ cuối dễ ra "Hello Trị" với tên như "Ban Quản Trị"). */
export function displayName(mem: LomiMem, fullName?: string | null): string | undefined {
  if (mem.name) return mem.name;
  const full = (fullName ?? "").trim().replace(/\s+/g, " ");
  return full && full.length <= 40 ? full : undefined;
}

/** Ghi nhớ cách người dùng tự xưng (anh / chị / em / bạn) để Lomi xưng hô đối xứng — lib/lomiAddress.
 *  Người dùng nói rõ ("gọi tui là anh nha") → khoá; đã khoá thì câu bình thường không đổi được nữa.
 *  Trả về explicit = true khi vừa đổi theo yêu cầu rõ ràng (để Lomi xác nhận lại). */
export function learnAddr(uid: string, raw: string, hint: { force?: Addr; fallback?: Addr; /** đang kể chuyện tình cảm — đại từ lạ trong câu nhiều khả năng là người kia, không phải người nói */ hold?: boolean } = {}): { addr?: Addr; explicit?: Addr } {
  const m = loadMem(uid);
  const ex = explicitAddr(raw);
  if (ex) {
    m.addr = ex;
    m.addrLocked = true;
    saveMem(uid, m);
    return { addr: ex, explicit: ex };
  }
  // hint (09/10) từ lớp đọc cấu trúc câu (lib/lomiParse):
  //  • force: "e / em" trong câu này là GỌI Lomi ("e ăn tối chưa", "chúc e ngủ ngon") chứ không phải người dùng tự xưng em
  //    → dùng kết luận đó thay cho phép đoán theo "e + động từ";
  //  • fallback: chủ ngữ câu là người nói tự xưng anh / chị với một động từ phép đoán cũ không biết ("a cưới", "chị nghỉ phép").
  let a = m.addrLocked ? null : (hint.force ?? detectAddr(raw) ?? hint.fallback ?? null);
  // 12/10 — GIỮ xưng hô ổn định: đã biết người dùng xưng anh / chị / em thì một câu có đại từ khác đi với động từ chưa đủ để đổi —
  // người xưng "em" kể "a không nhắn cho e 3 ngày rồi" là đang nói về NGƯỜI YÊU; người xưng "anh" kể "e không trả lời a" cũng vậy.
  // Chỉ đổi khi câu KHÔNG còn chữ tự xưng cũ và chữ tự xưng mới đứng đầu câu (hoặc người dùng nói rõ — explicitAddr ở trên).
  const KNOWN: Record<string, RegExp> = { anh: VN(/(?<![\p{L}])(a|anh)(?![\p{L}])/iu), chị: VR(/(?<![\p{L}])(c|chị)(?![\p{L}])/iu), em: VR(/(?<![\p{L}])(e|em)(?![\p{L}])/iu) };
  if (a && m.addr && KNOWN[m.addr] && KNOWN[a] && a !== m.addr) {
    const hasOld = KNOWN[m.addr].test(raw);
    // (10/10: cho phép từ chỉ thời gian đứng trước — "hôm nay a vui lắm", "dạo này e mệt")
    const TIME0 = "(?:(?:hôm nay|hôm qua|bữa nay|nay|tối nay|tối qua|sáng nay|trưa nay|chiều nay|giờ|bây giờ|dạo này|mấy nay|mới|vừa|rồi|thật ra|thiệt ra)\\s+)?";
    const startsNew = VR(new RegExp(`^\\s*${TIME0}${a === "anh" ? "(a|anh)" : a === "chị" ? "(c|chị)" : "(e|em)"}(?![\\p{L}])`, "iu")).test(raw);
    if (hasOld || !startsNew || hint.hold) a = null;
  }
  // "bạn-em" (chỉ biết người dùng gọi Lomi là em) không ghi đè cách xưng rõ hơn đã biết (anh/chị).
  if (a && a !== m.addr && !(a === "bạn-em" && (m.addr === "anh" || m.addr === "chị"))) {
    m.addr = a;
    saveMem(uid, m);
  }
  return { addr: m.addr };
}
