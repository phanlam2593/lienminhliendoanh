// ─────────────────────────────────────────────────────────────────────────────
// 06/12/2026 — CHỮ NHIỀU NGHĨA (dữ liệu, chạy trên máy, không AI).
//
// Trước đây mỗi lớp tự vá khi một chữ bị bắt nhầm nghĩa ("gọi điện" → hướng dẫn gọi trong app dù đang kể mẹ gọi; "hoá đơn" → tư vấn
// thuế dù chỉ đang than ly cà phê đắt; "quản lý" → chuyện bị sếp la dù đang tính thuê người quản lý quán). File này gom lại thành
// MỘT bảng: mỗi chữ có các nghĩa, mỗi nghĩa thuộc một MẢNG (app / biz / life) và có các từ ngữ cảnh đi kèm.
// Lớp nào chỉ phục vụ một mảng (FAQ = app, tư vấn kinh doanh = biz, tâm sự = life) gọi offSenseMask(text, mảng) trước khi dò từ khoá:
// chữ nào trong câu RÕ RÀNG đang mang nghĩa của mảng khác (có từ ngữ cảnh của nghĩa đó, không có của mảng mình) thì bị che đi.
// Không đủ ngữ cảnh → giữ nguyên như cũ (không đoán).
// Dữ liệu nghĩa tham khảo danh sách ChatGPT gợi ý (06/12), đã lọc lại theo các lớp của Lomi.
// Chỉ đọc chữ CÓ DẤU (câu không dấu đã được nhờ gõ lại có dấu ở AiAssistant).
// ─────────────────────────────────────────────────────────────────────────────

import { dropCorrected } from "@/lib/viMatch";

export type SenseDomain = "app" | "biz" | "life";
type Sense = { dom: SenseDomain; cue: RegExp };
type Poly = { word: RegExp; senses: Sense[] };

const W = (s: string) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, "giu");
const C = (s: string) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, "iu");

// Người trong đời sống (không phải người dùng khác trên app)
const KIN = "mẹ|má|bố|ba|cha|vợ|chồng|con|bà|ông|cháu|anh trai|chị gái|em gái|em trai|người yêu|bạn trai|bạn gái|người nhà|người thân|bạn thân|đồng nghiệp|sếp|hàng xóm";

export const POLY: Poly[] = [
  {
    // gọi điện: gọi trong app ↔ gọi điện thoại ngoài đời
    word: W("gọi điện|gọi thoại|gọi video|cuộc gọi|bắt máy|nghe máy|gọi lại cho"),
    senses: [
      { dom: "app", cue: C("app|ilomi|ứng dụng|khung chat|trong chat|nút|bấm|biểu tượng|mic|micro|camera|online|nhật ký cuộc gọi|chặn|tắt tiếng|cuộc trò chuyện") },
      { dom: "life", cue: C(`${KIN}|khách|người lạ|số lạ|nhà mạng|ngân hàng|công an|tổng đài`) },
    ],
  },
  {
    // hoá đơn: chứng từ / thuế của chỗ kinh doanh ↔ tiền mình trả khi đi ăn uống, tiền điện nước
    word: W("hoá đơn|hóa đơn|bill"),
    senses: [
      { dom: "biz", cue: C("xuất|vat|thuế|kê khai|kế toán|chứng từ|điện tử|mã số thuế|khách (cần|lấy|đòi|xin|yêu cầu)|quán (tôi|mình|em|tui)|tiệm (tôi|mình|em|tui)|cửa hàng (tôi|mình|em)|doanh nghiệp") },
      { dom: "life", cue: C("uống|ăn xong|đi ăn|nhìn|tỉnh ngủ|xót|giật mình|đắt|chát|tiền điện|tiền nước|đi chợ|siêu thị|hết hồn|choáng") },
    ],
  },
  {
    // quản lý: người quản lý CỦA MÌNH ở chỗ làm (chuyện với sếp) ↔ thuê / giao người quản lý quán của mình
    word: W("quản lý|quản lí"),
    senses: [
      { dom: "life", cue: C("bị|la|mắng|chửi|chèn ép|soi|ghét|trù|quản lý (của )?(tôi|em|mình|tui)|ở công ty|chỗ làm") },
      { dom: "biz", cue: C("quán|tiệm|cửa hàng|ca tối|ca sáng|lương|trả lương|nhân viên|thuê|tuyển|phụ trách|chia phần trăm|lương cứng") },
    ],
  },
  {
    // đổi món: khách đòi đổi món ở quán ↔ nhà mình muốn đổi bữa
    word: W("đổi món"),
    senses: [
      { dom: "biz", cue: C("khách|order|phục vụ|lên món|món lên|quán|tiệm") },
      { dom: "life", cue: C("bữa tối|bữa trưa|bữa sáng|tối nay|trưa nay|cả nhà|nhà tôi|nhà mình|ngán|thực đơn|gợi ý|nấu gì|ăn gì") },
    ],
  },
  {
    // theo dõi: theo dõi tài khoản trên app ↔ theo dõi sức khoẻ, con nhỏ, đơn hàng
    word: W("theo dõi"),
    senses: [
      { dom: "app", cue: C("app|ilomi|trang|hồ sơ|bài đăng|follow|người theo dõi|lượt theo dõi|thông báo") },
      { dom: "life", cue: C("sức khoẻ|sức khỏe|huyết áp|nhiệt độ|triệu chứng|bé|cân nặng|đường huyết|ở nhà|vết thương") },
    ],
  },
  {
    // đăng bài: hỏi cách đăng / duyệt trên app ↔ nhờ viết nội dung bài cho chỗ kinh doanh
    word: W("đăng bài|bài đăng|nội dung"),
    senses: [
      { dom: "app", cue: C("duyệt|chờ duyệt|quản trị viên|admin|ở đâu|nút|bấm|xoá|xóa|sửa|ẩn|ghim|được không|có phải") },
      { dom: "biz", cue: C("viết|soạn|mẫu|caption|ý tưởng|câu chữ|hay hơn|thu hút") },
    ],
  },
];

/** Mảng mà chữ nhiều nghĩa này đang mang trong câu, hoặc null nếu không đủ ngữ cảnh / ngang nhau. */
function winner(p: Poly, t: string): SenseDomain | null {
  const scored = p.senses.map((s) => ({ dom: s.dom, n: (t.match(new RegExp(s.cue.source, "giu")) ?? []).length }));
  scored.sort((a, b) => b.n - a.n);
  if (!scored[0].n || (scored[1] && scored[1].n === scored[0].n)) return null;
  return scored[0].dom;
}

/** Chữ nhiều nghĩa trong câu đang mang nghĩa của MẢNG KHÁC `dom` (đủ ngữ cảnh) — danh sách chữ khớp. */
export function offSenseWords(text: string, dom: SenseDomain): string[] {
  // (phần người dùng đính chính "chứ không phải …" không tính làm ngữ cảnh — viMatch.dropCorrected)
  const t = ` ${dropCorrected(text).toLowerCase()} `;
  const out: string[] = [];
  for (const p of POLY) {
    const m = t.match(p.word);
    if (!m) continue;
    // ngữ cảnh xét trên câu đã bỏ chính chữ đó (cue không tự khớp vào chữ nhiều nghĩa)
    const ctx = t.replace(p.word, " ");
    const w = winner(p, ctx);
    if (w && w !== dom && p.senses.some((s) => s.dom === dom)) out.push(...m);
  }
  return out;
}

/** Che các chữ nhiều nghĩa đang mang nghĩa của mảng khác — để lớp chỉ phục vụ mảng `dom` không bắt nhầm. Không đổi gì thì trả lại nguyên câu. */
export function offSenseMask(text: string, dom: SenseDomain): string {
  const words = offSenseWords(text, dom);
  if (!words.length) return text;
  let s = text.normalize("NFC");
  for (const p of POLY) if (words.some((w) => new RegExp(p.word.source, "iu").test(w))) s = s.replace(p.word, " ");
  return s.replace(/\s+/g, " ").trim();
}
