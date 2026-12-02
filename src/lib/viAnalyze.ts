// ─────────────────────────────────────────────────────────────────────────────
// B1 (02/12/2026) — ĐỌC CẤU TRÚC CÂU DÙNG CHUNG cho các lớp của Lomi (chạy trên máy, không AI).
//
// Đo B0 (scripts/lomi-audit/b0/BAO_CAO_B0.md): lỗi "hiểu sai mà vẫn tự tin" đến nhiều nhất từ NGỮ PHÁP — lớp nào thấy từ khoá
// của mình là nhận câu, bỏ qua câu đó nói về AI, ĐỘNG TỪ CHÍNH là gì, vế nào là ý chính:
//   "quán bạn tôi đông khách"            → khen người dùng            (chủ ngữ là người khác)
//   "làm thêm ở quán trà sữa lương thấp"  → tìm quán trà sữa           (động từ chính: đi làm, không phải đi uống)
//   "tính bán bánh mì ở chợ"              → tìm quán / chưa biết       (động từ chính: buôn bán)
//   "thấy bạn bè ai cũng đi Đà Lạt chơi"  → tìm chỗ chơi               (kể chuyện người khác, không nhờ tìm)
//   "bụng hơi đau chút, chủ yếu là buồn…" → thẻ đau bụng               (ý chính ở vế sau)
//   "mẹ không bị cao huyết áp, chỉ hay chóng mặt" → thẻ cao huyết áp   (bệnh bị PHỦ ĐỊNH)
//
// File này KHÔNG thêm câu mẫu cho từng câu. Nó đọc các NHÓM TỪ ĐÓNG của tiếng Việt (người thân + đại từ sở hữu, động từ buôn bán,
// động từ đi làm, từ chuyển ý chính, từ giảm nhẹ, cặp phủ định – đối lập "không … chỉ / mà …") và trả về:
//   otherOwner()  chủ ngữ / chủ sở hữu là NGƯỜI KHÁC ("chị tôi", "quán bạn em", "nhà hàng anh họ mình")
//   bizAct()      người nói định / đang BUÔN BÁN, mở quán, kinh doanh — câu về kinh doanh, không phải tìm chỗ ăn chơi
//   workerAt()    người nói ĐI LÀM ở quán / tiệm — chuyện công việc
//   reportOther() kể chuyện người khác đi chơi / ăn uống, không có lời nhờ tìm
//   focusOf()     câu nên đọc theo vế nào: bỏ vế phụ đã giảm nhẹ trước từ chuyển ý chính, bỏ phần bị phủ định trước "chỉ / mà"
// Tất cả là hàm thuần (chuỗi vào → kết quả), so trên chữ đã normalizeVi (VN tự so dạng có dấu khi biết), nên gõ có dấu hay không đều đọc.
// ─────────────────────────────────────────────────────────────────────────────
import { normalizeVi } from "@/lib/lomiFaq";
import { VN } from "@/lib/viMatch";

const n0 = (raw: string) => ` ${normalizeVi(raw.normalize("NFC"))} `;

// Người thân / người quen + đại từ của người nói ("chị tôi", "bạn em", "anh họ mình", "ba của tui")
const KIN = "con trai|con gái|con|vợ|chồng|ba|bố|mẹ|má|anh trai|anh họ|chị gái|chị họ|em gái|em trai|em họ|anh|chị|em|bạn thân|bạn|đứa bạn|người yêu|bồ|ông|bà|cô|dì|chú|bác|cậu|mợ|thím|cháu|sếp|đồng nghiệp|hàng xóm|người quen";
const MINE = "tôi|tui|mình|em|anh|chị|tao|tớ|t|e|a";
const OWNED = "quán|tiệm|shop|cửa hàng|nhà hàng|công ty|cơ sở|xưởng|sạp|quầy|homestay|khách sạn|nhà|xe|con|việc";
const OTHER_RE = VN(new RegExp(`\\b(?:(?:${OWNED}) (?:của )?)?(${KIN}) (?:của )?(?:${MINE})\\b`));

/** Chủ ngữ / chủ sở hữu ở ĐẦU câu là người khác ("tiệm của chị tôi vừa khai trương", "quán bạn em đông khách"). null = không thấy. */
export function otherOwner(raw: string): string | null {
  const n = n0(raw);
  const m = OTHER_RE.exec(n);
  if (!m) return null;
  // phải nằm ở phần đầu câu (chủ ngữ), không phải bổ ngữ cuối câu ("mình đi ăn với bạn tôi")
  const before = n.slice(0, m.index).trim().split(" ").filter(Boolean);
  if (before.length > 2) return null;
  // "em tôi" / "anh mình" kiểu tự xưng lặp ("em em", "anh anh") không tính; "bạn tôi" là người khác
  return m[0].trim();
}

// Người nói BUÔN BÁN: định / muốn / đang + mở quán, bán, kinh doanh; khởi nghiệp; nhập hàng; buôn
const BIZ_RE = VN(/\b((tính|định|muốn|đang|sắp|sẽ|nên|mới|cần|để|chuẩn bị|dự định|tự) (mở|bán|kinh doanh|buôn bán|buôn|mở bán|bán thêm|làm ăn)|khởi nghiệp|kinh doanh|buôn bán|nhập hàng|lấy hàng|mở (quán|tiệm|shop|cửa hàng|nhà hàng|sạp|xe|quầy|homestay|cơ sở)|làm chủ (quán|tiệm|shop)|bán (online|hàng online|trên mạng)|bán hàng|(shop|tiệm|quán|cửa hàng|sạp)( online)? (của )?(mình|em|tôi|tui|anh|chị|e|a)( \S+){0,3} (có |được )?(nhiều|thêm|tăng|đông) (đơn|khách)|(tăng|kéo|thêm|có thêm) (đơn|khách)( hàng)?|(mình|em|tôi|tui|chị|anh|nhà mình|e|mk)( đang| có| hay| chuyên)? (bán|buôn|kinh doanh)( \S+){1,3} (online|trên mạng|tại nhà|ở nhà|ở chợ|qua mạng)|chạy quảng cáo|quảng cáo (facebook|fb|tiktok|zalo|google|online)|định giá|giá bán|tính giá bán|hàng tồn|tồn kho|giữ chân khách|chốt đơn|tăng doanh thu|doanh thu|doanh số|lợi nhuận|sàn (thương mại|tmđt|shopee|lazada|tiktok shop)|(bán|mở shop) (trên|ở) sàn|sàn nào)\b/);
// Câu vẫn là TÌM CHỖ dù có chữ "bán": "quán nào bán phở ngon", "chỗ nào bán áo mưa", "mua … ở đâu"
const SEEK_RE = VN(/\b(tìm|kiếm|gợi ý|chỉ (mình|em|tui|tôi|giùm|giúp)|ở đâu (bán|có)|chỗ nào|quán nào|tiệm nào|nơi nào|đâu bán|mua ở đâu|gần đây|gần nhất|quanh đây)\b/);
/** Người nói đang nói chuyện KINH DOANH của mình (mở quán, bán hàng, khởi nghiệp, nhập hàng) — không phải nhờ tìm chỗ ăn chơi. */
export function bizAct(raw: string): boolean {
  const n = n0(raw);
  if (!BIZ_RE.test(n)) return false;
  // "có người GIẢ LÀM chủ quán nhắn tin xin tiền" — chuyện bị lừa, không phải người nói làm ăn
  if (VN(/\b(giả làm|giả danh|mạo danh|giả mạo|lừa|xin tiền|chuyển tiền|lừa đảo)\b/).test(n)) return false;
  // "nhập hàng ở đâu rẻ" vẫn là kinh doanh; chỉ nhường cho tìm chỗ khi câu hỏi chỗ MUA / ĂN mà không có động từ kinh doanh rõ
  if (SEEK_RE.test(n) && !VN(/\b(khởi nghiệp|kinh doanh|nhập hàng|lấy hàng|mở (quán|tiệm|shop|cửa hàng|nhà hàng)|(tính|định|muốn|dự định) (mở|bán|kinh doanh|buôn))\b/).test(n)) return false;
  return true;
}

const PLACE_N = "quán|tiệm|shop|cửa hàng|nhà hàng|khách sạn|homestay|công ty|xưởng|chợ|siêu thị|tiệm nail|spa|cây xăng|quầy";
const WORK_RE = VN(new RegExp(`\\b((đi làm|làm thêm|làm thuê|làm việc|làm part ?time|làm ca|phục vụ|chạy bàn|pha chế|bưng bê|rửa chén|thu ngân|bán hàng|phụ bếp)( \\S+){0,2} (ở|tại|cho|trong) (cái |một |1 )?(${PLACE_N})|(là|làm) (nhân viên|phục vụ|pha chế|thu ngân|phụ bếp|bảo vệ|tạp vụ|quản lý)( \\S+){0,2} (${PLACE_N}|ở|tại)|(chủ|quản lý) (quán|tiệm|shop|nhà hàng|cửa hàng) (chửi|la|mắng|quát|trừ lương|ép|bắt|đuổi|nợ lương|không trả)|(lương|ca làm|tăng ca|bị trừ lương|đuổi việc|nghỉ việc))\\b`));
/** Người nói ĐI LÀM ở quán / tiệm (chuyện công việc), không phải đi ăn / uống / mua. */
export function workerAt(raw: string): boolean {
  const n = n0(raw);
  if (!WORK_RE.test(n)) return false;
  // "lương" đứng một mình chỉ tính khi có quán / tiệm trong câu (chuyện đi làm ở đó)
  if (!VN(new RegExp(`\\b(${PLACE_N})\\b`)).test(n) && !VN(/\b(nhân viên|phục vụ|pha chế|thu ngân|phụ bếp|chạy bàn)\b/).test(n)) return false;
  return true;
}

const OTHERS = "người ta|ai cũng|ai nấy|bạn bè|tụi bạn|đám bạn|mọi người|đứa bạn|bạn (mình|em|tôi|tui|anh|chị)|đồng nghiệp|hàng xóm|họ";
const REPORT_RE = VN(new RegExp(`\\b(thấy |nghe |xem )?(${OTHERS})( \\S+){0,3} (đi|khoe|đăng|check in|ăn|uống|đi chơi|đi du lịch|du lịch|về)\\b`));
/** Kể chuyện NGƯỜI KHÁC đi chơi / ăn uống / khoe ("thấy bạn bè ai cũng đi Đà Lạt chơi") mà không nhờ tìm chỗ. */
export function reportOther(raw: string): boolean {
  const n = n0(raw);
  if (!REPORT_RE.test(n)) return false;
  if (SEEK_RE.test(n) || VN(/\b(đi đâu|ăn gì|uống gì|ở đâu|chỗ nào|nào ngon|nào đẹp|nào vui|rủ (mình|em|tui|tôi)|cho (mình|em|tui|tôi) đi)\b/).test(n)) return false;
  return true;
}

/** Không được nhận câu là "tìm chỗ ăn / uống / chơi" (dùng ở lib/lomiSearch.detectSearch). */
export function notPlaceSeek(raw: string): boolean {
  return bizAct(raw) || workerAt(raw) || reportOther(raw) || feelingStory(raw) || appIntent(raw);
}

// ── Vế chính ────────────────────────────────────────────────────────────────
// Từ chuyển sang Ý CHÍNH: "cái chính là", "chủ yếu là", "quan trọng là", "vấn đề là", "điều làm … là". "nhưng / mà" để lomiRouter lo.
const MAIN_MARK = VN(/(?:^|[\s,;.])(cái chính là|chính là vì|chủ yếu là|quan trọng là|quan trọng hơn là|vấn đề là|vấn đề chính là|điều (làm \S+ |khiến \S+ )?(lo|buồn|mệt) nhất là|cái (làm \S+ )?(lo|buồn|mệt) nhất là)(?=\s)/);
// Vế phụ đã được GIẢM NHẸ ("chút xíu thôi", "hơi … tí", "không sao", "nhẹ thôi")
const MINIMIZE = VN(/\b(chút xíu|chút|tí xíu|tí|xíu|hơi|nhẹ|không sao|ko sao|k sao|không đáng kể|bình thường|thôi|cũng được|không nghiêm trọng)\b/);
// Phủ định đối lập: "không (bị|có) X, chỉ (bị|hay) Y" / "không X mà Y"
const NEG_CONTRAST = VN(/(^|[\s,;.])(không|ko|k|chẳng|chả|chưa|hông|đâu có) (bị |có |phải |mắc )?([^,;.]{2,40}?)(,| mà| nhưng)? (chỉ là|chỉ|mà|nhưng lại|nhưng) (\S.*)$/);

export type Focus = { text: string; why: "main" | "neg"; /** phần bị phủ định (why "neg") — nơi gọi kiểm nó có đúng là thứ lớp khác sắp giành câu không */ negated?: string };
/**
 * Câu nên được đọc theo phần nào. null = đọc cả câu như cũ.
 *  • "đau lưng chút xíu thôi, cái chính là chia tay xong buồn quá" → "chia tay xong buồn quá" (why "main")
 *  • "mẹ không bị cao huyết áp, chỉ hay chóng mặt" → "mẹ hay chóng mặt" (why "neg")
 * Chỉ cắt khi phần bỏ đi đã được người nói GIẢM NHẸ hoặc PHỦ ĐỊNH rõ — "đau bụng dữ lắm, nhưng cái chính là…" giữ cả câu.
 */
export function focusOf(raw: string): Focus | null {
  const t = raw.normalize("NFC").trim();
  const n = n0(t).trim();
  const words = n.split(" ").length;
  if (words < 5 || words > 60) return null;
  const mm = MAIN_MARK.exec(` ${n} `);
  if (mm) {
    const cut = mm.index + mm[0].length; // vị trí trong ` ${n} `
    const sub = ` ${n} `.slice(0, mm.index);
    const main = ` ${n} `.slice(cut).trim();
    if (main.split(" ").length >= 2 && MINIMIZE.test(` ${sub} `)) return { text: tailOf(t, main.split(" ").length), why: "main" };
  }
  const nc = NEG_CONTRAST.exec(n);
  if (nc) {
    const negated = nc[4] ?? "";
    const rest = (nc[nc.length - 1] ?? "").trim();
    // phần bị phủ định phải là một "thứ" ngắn (bệnh, triệu chứng, chuyện) — không phải cả một mệnh đề có chủ ngữ riêng
    // "không PHẢI X mà Y" / "không X do / vì …" là sửa NGUYÊN NHÂN hay cách hiểu, không phải chối một bệnh → giữ cả câu.
    const correction = (nc[3] ?? "").trim() === "phai" || VN(/\b(do|vì|tại|bởi)\b/).test(` ${negated} `);
    if (!correction && negated.split(" ").length <= 5 && rest.split(" ").length >= 2) {
      const head = n.slice(0, nc.index + (nc[1] ? nc[1].length : 0)).trim();
      const subj = head.split(" ").length <= 3 ? head : "";
      const restT = tailOf(t, rest.split(" ").length);
      return { text: `${subj ? `${headOf(t, subj.split(" ").length)} ` : ""}${restT}`.trim(), why: "neg", negated: negated.trim() };
    }
  }
  return null;
}

// Lấy N chữ cuối / đầu của câu GỐC (giữ dấu, giữ cách gõ) — normalizeVi giữ nguyên số chữ nên đếm chữ là khớp.
function tailOf(t: string, k: number): string {
  const ws = t.replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter(Boolean);
  return ws.slice(Math.max(0, ws.length - k)).join(" ");
}
function headOf(t: string, k: number): string {
  const ws = t.replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter(Boolean);
  return ws.slice(0, k).join(" ");
}

/** Cụm chủ sở hữu là người khác, lấy đúng chữ người dùng gõ (giữ dấu) — "tiệm của chị tôi" → "chị tôi". */
export function otherOwnerText(raw: string): string | null {
  const o = otherOwner(raw);
  if (!o) return null;
  const ws = raw.normalize("NFC").replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter(Boolean);
  const nw = normalizeVi(raw.normalize("NFC")).split(" ");
  const ow = o.split(" ");
  for (let i = 0; i + ow.length <= nw.length; i++) {
    if (ow.every((w, k) => nw[i + k] === w)) {
      // bỏ phần "quán / tiệm (của)" phía trước, chỉ giữ người: "chị tôi", "bạn em", "anh họ mình"
      const seg = ws.slice(i, i + ow.length);
      const segN = nw.slice(i, i + ow.length);
      const kinAt = segN.findIndex((w, k) => k > 0 && !["cua", "hang", "ty", "so", "hang", "ang"].includes(w) && k >= segN.length - 3);
      return seg.slice(Math.max(0, kinAt < 0 ? 0 : kinAt)).join(" ").replace(/^của\s+/iu, "");
    }
  }
  return null;
}
// Tin VUI về chỗ làm ăn / việc của người khác
export const GOOD_BIZ_NEWS = VN(/\b(khai trương|đông khách|đắt hàng|đắt khách|bán chạy|lên báo|được khen|thành công|ký được|trúng thầu|lời to|có lãi|mở thêm chi nhánh|thăng chức|(thi )?đậu (đại học|tốt nghiệp|phỏng vấn|visa|công chức|cấp 3|vào lớp)|đỗ (đại học|tốt nghiệp)|trúng (số|tuyển|giải|thưởng))\b/);
// chuyện KHÔNG vui đi kèm ("đậu xe vào chân… sưng tím", "khai trương mà bị phạt") → không phải tin vui
const BAD_NEWS = VN(/\b(sưng|đau|té|ngã|tai nạn|bị thương|chảy máu|bị phạt|bị đóng cửa|phá sản|lỗ|vỡ nợ|cháy|mất|chết|ế|vắng)\b/);
export function otherGoodNews(raw: string): boolean {
  const n = n0(raw);
  return !!otherOwner(raw) && GOOD_BIZ_NEWS.test(n) && !BAD_NEWS.test(n);
}

// ── Mỉa mai / nói ngược (B5) ─────────────────────────────────────────────────
// Chữ KHEN đi cùng chuyện XẤU ("vui ghê, sinh nhật mà không ai nhớ 🙂", "giỏi ghê ha, làm cả tháng được khen đúng một câu") hoặc giọng
// cam chịu kèm mặt cười gượng ("haha không sao đâu, quen rồi 🙃") — câu nói ngược, người nói đang buồn / bực, không phải đang vui.
const POS_W = VN(/\b(vui|tuyệt|tuyệt vời|giỏi|hay|sướng|đỉnh|hạnh phúc|may mắn|tốt số|xịn|hên)( (ghê|thật|quá|lắm|thiệt|dữ|ha|nhỉ|hen|luôn))*\b/);
const NEG_EVT = VN(/\b(không ai|chẳng ai|chả ai|bị (đá|bỏ|mắng|chửi|lừa|đuổi|trừ lương|phạt|cắm sừng|bỏ rơi|quên)|lại (bị|thua|trượt|rớt|mất|hỏng|trễ|hết)|lần thứ (hai|ba|bốn|2|3|4|n)|mất (việc|tiền|ví|xe|điện thoại)|thua sạch|trượt|thi rớt|quên mất|đúng một (câu|lời)|tạm được|chẳng được gì|không được gì|công cốc)\b/);
const RESIGNED = VN(/\b(không sao đâu|có sao đâu|chả sao|quen rồi|kệ đi|kệ nó|thôi kệ|có gì đâu)\b/);
const FAKE_SMILE = /🙂|🙃|🙄|😒|😑/u;
export function ironic(raw: string): boolean {
  const n = n0(raw);
  if (POS_W.test(n) && NEG_EVT.test(n)) return true;
  return RESIGNED.test(n) && FAKE_SMILE.test(raw);
}

// ── Ngữ cảnh APP và câu kể cảm xúc tại một chỗ (B3) ───────────────────────────
// Câu nói rõ là chuyện TRONG APP iLomi ("tạo trang cho tiệm của mình TRÊN APP", "mục khám phá", "mã PIN", "chưa được duyệt") —
// lớp kinh doanh (mẹo cho "app của bạn"), tìm quán không được giành.
const APP_CTX = VN(/\b((trên|trong|lên) (app|ứng dụng)(?! (giao|grab|shopee|lazada|tiktok|ngân hàng|zalo|facebook|momo|be|gojek))|(trên|trong|lên|vào|của) ilomi|app (này|ilomi|lomi)|ứng dụng này|(mục|tab|trang|nút|phần) (khám phá|ưu đãi|hồ sơ|cộng đồng|quẹt|thông báo|tin nhắn|đưa đón)|mã pin|được duyệt|chưa duyệt|chờ duyệt|duyệt (quán|tiệm|doanh nghiệp)|hồ sơ doanh nghiệp|đăng ký doanh nghiệp|tạo trang (cho )?(quán|tiệm|cửa hàng|shop|doanh nghiệp))\b/);
export function appIntent(raw: string): boolean {
  return APP_CTX.test(n0(raw));
}
// Kể cảm xúc đang ở một chỗ / về một chỗ ("đang ngồi quán cà phê một mình buồn quá", "chủ quán quen mất rồi") — không nhờ tìm chỗ.
const EMO = VN(/\b(buồn|chán|cô đơn|khóc|nhớ|tủi|tủi thân|mất rồi|qua đời|đã mất|mới mất|thất tình|stress|áp lực|tâm trạng|nặng lòng)\b/);
export function feelingStory(raw: string): boolean {
  const n = n0(raw);
  return EMO.test(n) && !SEEK_RE.test(n) && !VN(/\b(đi đâu|ăn gì|uống gì|ở đâu|chỗ nào|quán nào|nào ngon|nào đẹp|nào yên tĩnh|cho đỡ|cho vui|giải khuây|khuây khoả)\b/).test(n);
}
