// ─────────────────────────────────────────────────────────────────────────────
// TƯ VẤN KINH DOANH CỦA LOMI (30/09, theo ý Kir) — chạy 100% trên máy như Bói Tarot: không gọi AI,
// không tốn credit, ai cũng dùng được. Thư viện các chủ đề chủ kinh doanh hay hỏi (ưu đãi, hút khách
// lúc vắng, tìm khách mới, giữ khách quen, viết bài đăng, đánh giá, giá & combo, khai trương, dịp lễ),
// ý tưởng riêng theo từng loại hình. Lomi XOAY VÒNG ý (nhớ ý đã gợi ý trên máy) + đổi câu mở/kết
// để không bị lặp. Nội dung tự viết, giọng thân thiện – lịch sự. Hiện chỉ có tiếng Việt.
// ─────────────────────────────────────────────────────────────────────────────

import { normalizeVi } from "@/lib/lomiFaq";
import { BIZ, normStrict } from "@/lib/lomiAccent";
import type { BusinessType } from "@/lib/types";
import { VR, VN } from "@/lib/viMatch";
import { offSenseMask } from "@/lib/viSense";

export type BizTopic = "offer" | "slow" | "newcust" | "loyal" | "post" | "review" | "price" | "opening" | "holiday" | "staff" | "money" | "partner" | "product" | "grow" | "policy";
export type BizCtx = { type?: BusinessType; noun?: string; topic?: BizTopic; seen?: string[] };
type Idea = { id: string; t: string; d: string };

const rnd = (n: number) => {
  try {
    const b = new Uint32Array(1);
    crypto.getRandomValues(b);
    return b[0] % n;
  } catch {
    return Math.floor(Math.random() * n);
  }
};
const pick = <X,>(a: X[]) => a[rnd(a.length)];
const shuffle = <X,>(a: X[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// ── Loại hình: tên gọi mặc định + nhận diện loại cụ thể trong câu gõ ──
const TYPE_NOUN: Record<BusinessType, string> = {
  food: "quán",
  service: "tiệm",
  stay: "chỗ lưu trú",
  travel: "dịch vụ du lịch",
  creator: "kênh",
  freelance: "dịch vụ",
  broker: "dịch vụ môi giới",
  shopping: "shop",
  other: "cơ sở kinh doanh",
};

const SUBTYPES: { re: RegExp; type: BusinessType; noun: string }[] = [
  { re: VN(/\b(cà phê|cafe|coffee|cf)\b/), type: "food", noun: "quán cà phê" },
  { re: VN(/\b(trà sữa|trà chanh|milk tea)\b/), type: "food", noun: "quán trà sữa" },
  { re: VN(/\b(tiệm bánh|bánh ngọt|bánh mì|bakery)\b/), type: "food", noun: "tiệm bánh" },
  { re: VN(/\b(lẩu|nướng|bbq)\b/), type: "food", noun: "quán lẩu nướng" },
  { re: VN(/\b(quán chè|chè thái|kem|ăn vặt)\b/), type: "food", noun: "quán ăn vặt" },
  { re: VN(/\b(bar|pub|quán bia|quán nhậu)\b/), type: "food", noun: "quán" },
  { re: VN(/\b(phở|bún|cơm|quán ăn|nhà hàng|mì quảng|hủ tiếu)\b/), type: "food", noun: "quán ăn" },
  { re: VN(/\b(spa|massage|gội đầu)\b/), type: "service", noun: "spa" },
  { re: VN(/\b(nail|móng)\b/), type: "service", noun: "tiệm nail" },
  { re: VN(/\b(tóc|salon|barber|cắt tóc)\b/), type: "service", noun: "tiệm tóc" },
  { re: VN(/\b(gym|yoga|phòng tập)\b/), type: "service", noun: "phòng tập" },
  { re: VN(/\b(giặt ủi|giặt sấy|giặt)\b/), type: "service", noun: "tiệm giặt" },
  { re: VN(/\b(sửa xe|rửa xe)\b/), type: "service", noun: "tiệm xe" },
  { re: VN(/\b(lớp học|dạy học|trung tâm|gia sư)\b/), type: "service", noun: "lớp học" },
  { re: VR(/\b(homestay)\b/), type: "stay", noun: "homestay" },
  { re: VN(/\b(khách sạn|hotel)\b/), type: "stay", noun: "khách sạn" },
  { re: VR(/\b(villa)\b/), type: "stay", noun: "villa" },
  { re: VN(/\b(nhà nghỉ)\b/), type: "stay", noun: "nhà nghỉ" },
  { re: VR(/\b(tour)\b/), type: "travel", noun: "tour" },
  { re: VN(/\b(thuê xe|cho thuê xe)\b/), type: "travel", noun: "dịch vụ thuê xe" },
  { re: VN(/\b(tiktok|youtube|kênh|livestream|kol|koc)\b/), type: "creator", noun: "kênh" },
  { re: VN(/\b(chụp ảnh|photo|studio)\b/), type: "freelance", noun: "dịch vụ chụp ảnh" },
  { re: VN(/\b(thiết kế|design)\b/), type: "freelance", noun: "dịch vụ thiết kế" },
  { re: VN(/\b(nhà đất|bất động sản|bds)\b/), type: "broker", noun: "văn phòng nhà đất" },
  { re: VN(/\b(quần áo|thời trang|giày dép)\b/), type: "shopping", noun: "shop thời trang" },
  { re: VN(/\b(mỹ phẩm|mĩ phẩm|skincare)\b/), type: "shopping", noun: "shop mỹ phẩm" },
  { re: VN(/\b(tạp hoá|tạp hóa)\b/), type: "shopping", noun: "tiệm tạp hoá" },
  { re: VN(/\b(tiệm hoa|shop hoa|hoa tươi)\b/), type: "shopping", noun: "tiệm hoa" },
  { re: VN(/\b(đặc sản)\b/), type: "shopping", noun: "shop đặc sản" },
  // 25/11 (Kir: "A đang làm app lomi nè" ở tab Kinh doanh) — sản phẩm số: app / web / phần mềm.
  { re: VN(/\b(app|ứng dụng|website|web|phần mềm|startup|nền tảng)\b/), type: "other", noun: "app" },
];

/**
 * 25/11 — câu trả lời "kinh doanh gì" gõ tự do ("A đang làm app lomi nè", "mình bán bánh tráng á")
 * → chỉ giữ phần TÊN loại hình ("app lomi", "bánh tráng"), bỏ xưng hô / động từ / từ đệm.
 * Trả "" nếu không còn gì hoặc còn quá dài (không phải tên loại hình).
 */
export function bizAnswerNoun(text: string): string {
  let t = text.normalize("NFC").toLowerCase().replace(/[.!?,…~]+/gu, " ").replace(/\p{Extended_Pictographic}/gu, " ").replace(/\s+/g, " ").trim();
  const LEAD = /^(?:(?:a|anh|chị|c|em|e|mình|tui|tôi|t|tớ|ơ|ờ|à|dạ|ừ|thì|là|hiện|giờ|đang|mới|sắp|vừa|định|muốn|cũng|có|làm|bán|mở|kinh doanh|buôn|buôn bán|chạy|lập|xây|phát triển|dự án|chủ|một|1|cái)\s+)+/u;
  const TAIL = /(?:\s+(?:nè|nha|nhé|á|ạ|đó|đấy|thôi|ấy|hà|à|hihi|hehe|haha|ạ|luôn|nữa|lomi ơi|em ơi|e ơi))+$/u;
  for (let i = 0; i < 3; i++) t = t.replace(LEAD, "").replace(TAIL, "").trim();
  if (!t || t.split(" ").length > 5 || t.length > 30) return "";
  // (tên app của chính iLomi: "app lomi" → "app iLomi" — chữ "Lomi" trơn sẽ bị đổi xưng hô thành "em")
  return t.replace(/(?<![\p{L}])i?lomi(?![\p{L}])/u, "iLomi");
}

export function detectBizKind(text: string): { type?: BusinessType; noun?: string } {
  const n = ` ${normStrict(text, BIZ)} `;
  for (const s of SUBTYPES) if (s.re.test(n)) return { type: s.type, noun: s.noun };
  // 02/12 (B6): bảng dấu BIZ đánh dấu "quần" thành "quanx" (để không lẫn với "quán") nên "quần áo" không bao giờ khớp → shop quần áo
  //   không được nhận loại hình. Không khớp gì thì thử lại trên chữ thường (không đánh dấu).
  const plain = ` ${normalizeVi(text)} `;
  for (const s of SUBTYPES) if (s.re.test(plain)) return { type: s.type, noun: s.noun };
  return {};
}

// ── Ý tưởng ưu đãi theo loại hình ──
const I = (id: string, t: string, d: string): Idea => ({ id, t, d });
const OFFERS: Record<BusinessType, Idea[]> = {
  food: [
    I("f1", "Giờ vàng buổi sáng", "Giảm 10–15% trong khung giờ vắng nhất (vd 7h–9h). Khách quen giờ đó dần sẽ thành thói quen."),
    I("f2", "Combo giá chẵn", "Gộp món chính + nước thành combo giá tròn (49k, 79k…). Khách dễ quyết, bạn bán thêm được nước."),
    I("f3", "Mua 5 tặng 1", "Mỗi lần mua được đóng 1 dấu, đủ 5 tặng 1 phần. Chi phí thấp mà giữ khách rất hiệu quả."),
    I("f4", "Đi nhóm có quà", "Nhóm từ 4 người được tặng 1 phần ăn vặt hoặc giảm 10% — kéo khách đi đông."),
    I("f5", "Món mới mời nếm thử", "Ra món mới thì mời 20 khách đầu nếm thử miễn phí hoặc nửa giá, nhân tiện xin góp ý."),
    I("f6", "Freeship quanh khu", "Miễn phí giao trong bán kính 2–3km cho đơn từ mức nhỏ, hút khách ngại ra đường."),
    I("f7", "Mang ly riêng được giảm", "Khách mang ly/hộp riêng giảm 3–5k. Vừa xanh vừa được khách thiện cảm."),
    I("f8", "Tuần sinh nhật có quà", "Khách đến đúng tuần sinh nhật được tặng bánh hoặc nước — họ hay chụp ảnh đăng lên, quảng cáo miễn phí cho bạn."),
  ],
  service: [
    I("s1", "Lần đầu giảm sâu", "Khách mới giảm 20–30% lần đầu để dám thử; lần sau về giá thường nhưng tặng kèm một dịch vụ nhỏ."),
    I("s2", "Gói nhiều buổi", "Bán gói 5 hoặc 10 buổi rẻ hơn mua lẻ 10–15%. Bạn có tiền trước, khách có lý do quay lại."),
    I("s3", "Rủ bạn cùng đi", "Khách dẫn bạn mới tới thì cả hai cùng được giảm 10%."),
    I("s4", "Giờ vắng giá mềm", "Giảm nhẹ cho buổi trưa hoặc đầu tuần để lấp lịch trống."),
    I("s5", "Tặng kèm dịch vụ nhỏ", "Đi kèm một dịch vụ nhỏ miễn phí (gội đầu, massage tay, kiểm tra nhanh…) — tốn ít mà khách thấy được chăm."),
    I("s6", "Tư vấn miễn phí", "Buổi tư vấn/kiểm tra đầu tiên miễn phí để khách hiểu mình cần gì."),
    I("s7", "Nhắc lịch có quà", "Nhắn nhắc lịch định kỳ; khách quay lại đúng hẹn được ưu đãi nhỏ."),
    I("s8", "Tháng sinh nhật", "Giảm 15–20% trong tháng sinh nhật của khách."),
  ],
  stay: [
    I("h1", "Đêm thứ hai giảm giá", "Ở từ 2 đêm thì đêm thứ hai giảm 20–30% để khách ở lâu hơn."),
    I("h2", "Đặt sớm giá tốt", "Đặt trước 14 ngày giảm 10% — bạn chủ động lấp phòng từ sớm."),
    I("h3", "Ngày thường giá mềm", "Chủ nhật đến thứ năm giảm giá hoặc tặng bữa sáng."),
    I("h4", "Quà trải nghiệm địa phương", "Tặng bản đồ quán ngon tự làm, voucher cà phê gần đó, hoặc cho mượn xe đạp miễn phí."),
    I("h5", "Khách quay lại", "Lần ở thứ hai giảm 10%, hoặc nâng hạng phòng nếu còn trống."),
    I("h6", "Trả phòng muộn miễn phí", "Cho trả phòng muộn 1–2 tiếng khi phòng không có khách kế tiếp."),
    I("h7", "Gói cặp đôi, gia đình", "Trang trí nhẹ + bữa sáng cho cặp đôi; phòng gia đình tặng đồ ăn vặt cho bé."),
    I("h8", "Giá tuần, giá tháng", "Giá ở dài ngày cho khách công tác hoặc làm việc từ xa."),
  ],
  travel: [
    I("t1", "Đi nhóm giảm giá", "Nhóm từ 4–5 người giảm theo đầu người."),
    I("t2", "Đặt sớm", "Đặt trước 1 tuần giảm 10%."),
    I("t3", "Combo trọn gói", "Gộp xe + vé + ăn thành một giá, khách khỏi phải tính toán."),
    I("t4", "Tặng ảnh chuyến đi", "Chụp ảnh đẹp cho khách trong chuyến đi rồi gửi miễn phí — khách đăng lên là quảng bá giúp bạn."),
    I("t5", "Ngày thường giá mềm", "Tour ngày thường rẻ hơn cuối tuần."),
    I("t6", "Khách cũ giới thiệu", "Giới thiệu bạn bè đặt tour thì người giới thiệu được giảm cho lần sau."),
    I("t7", "Nước và đồ ăn nhẹ", "Tặng nước, bánh trên xe — nhỏ thôi mà khách nhớ."),
    I("t8", "Thuê dài ngày", "Thuê từ 3 ngày giảm giá theo ngày."),
  ],
  creator: [
    I("c1", "Mã giảm giá cho người xem", "Hợp tác với quán/tiệm, tạo mã giảm giá riêng cho người theo dõi kênh."),
    I("c2", "Minigame tặng quà", "Bình luận, chia sẻ để nhận quà nhỏ — tăng tương tác rất nhanh."),
    I("c3", "Gói hợp tác trọn gói", "Báo giá gói video + bài đăng + story rẻ hơn làm lẻ."),
    I("c4", "Hậu trường độc quyền", "Người theo dõi lâu năm được xem trước hoặc nhận quà nhỏ."),
    I("c5", "Lần hợp tác đầu giá mềm", "Nhãn hàng hợp tác lần đầu giảm 10–20% để thử."),
    I("c6", "Livestream có ưu đãi", "Xem live đến cuối nhận mã giảm giá."),
  ],
  freelance: [
    I("r1", "Dự án đầu giá mềm", "Khách mới giảm 10–15% cho lần đầu để tạo niềm tin."),
    I("r2", "Gói theo tháng", "Nhận việc định kỳ theo tháng với giá ổn định."),
    I("r3", "Tặng thêm một lần chỉnh sửa", "Miễn phí thêm 1 lượt sửa — khách yên tâm hơn nhiều."),
    I("r4", "Giới thiệu khách", "Giới thiệu khách mới thì được giảm cho lần làm kế tiếp."),
    I("r5", "Tư vấn nhanh miễn phí", "15 phút trao đổi miễn phí để hiểu đúng nhu cầu."),
    I("r6", "Sản phẩm mẫu kèm ưu đãi", "Đăng sản phẩm mẫu kèm ưu đãi ngắn hạn cho khách đặt trong tuần."),
  ],
  broker: [
    I("b1", "Tư vấn miễn phí", "Buổi tư vấn đầu tiên miễn phí, không ràng buộc."),
    I("b2", "Giảm phí cho khách được giới thiệu", "Khách do khách cũ giới thiệu được giảm phí dịch vụ."),
    I("b3", "Hỗ trợ giấy tờ", "Hỗ trợ miễn phí phần thủ tục, giấy tờ đi kèm."),
    I("b4", "Dẫn xem miễn phí", "Đưa đón khách đi xem miễn phí."),
    I("b5", "Bản tin riêng mỗi tuần", "Gửi danh sách mới mỗi tuần cho khách đăng ký."),
    I("b6", "Công khai phí từ đầu", "Trong môi giới, rõ ràng chi phí ngay từ đầu chính là “ưu đãi” khiến khách tin nhất."),
  ],
  shopping: [
    I("p1", "Món thứ hai giảm giá", "Mua món thứ hai giảm 10–20% — tăng giá trị mỗi đơn."),
    I("p2", "Freeship từ mức nhỏ", "Miễn phí giao cho đơn từ mức vừa phải."),
    I("p3", "Quà tặng kèm", "Tặng túi, móc khoá, mẫu thử… cho đơn đủ mức."),
    I("p4", "Xả hàng cuối mùa", "Giảm sâu mẫu cũ để quay vòng vốn."),
    I("p5", "Tích điểm khách quen", "Tích điểm để đổi quà hoặc giảm giá lần sau."),
    I("p6", "Flash sale khung giờ", "Giảm mạnh trong 1–2 tiếng, báo trước để khách canh."),
    I("p7", "Đổi trả dễ dàng", "Cho đổi size/màu trong 3–7 ngày — khách dám mua hơn."),
    I("p8", "Gói quà miễn phí", "Gói quà đẹp miễn phí vào dịp lễ."),
  ],
  other: [
    I("o1", "Khách mới giảm lần đầu", "Ưu đãi riêng cho lần đầu để khách dám thử."),
    I("o2", "Rủ bạn cùng được ưu đãi", "Khách giới thiệu bạn mới thì cả hai cùng được giảm."),
    I("o3", "Ngày vắng giá mềm", "Giảm nhẹ vào ngày/khung giờ vắng nhất."),
    I("o4", "Tích điểm khách quen", "Đủ số lần thì tặng quà hoặc giảm giá."),
    I("o5", "Quà nhỏ kèm theo", "Một món quà nhỏ bất ngờ — tốn ít mà khách nhớ lâu."),
    I("o6", "Tháng sinh nhật", "Ưu đãi riêng trong tháng sinh nhật của khách."),
  ],
};

// ── Mẹo theo chủ đề (dùng chung mọi loại hình; {n} = tên chỗ kinh doanh) ──
const TIPS: Record<Exclude<BizTopic, "offer" | "post" | "holiday">, Idea[]> = {
  grow: [
    I("gr1", "Chuẩn hoá trước khi mở rộng", "Viết ra công thức / quy trình chuẩn (định lượng, cách làm, cách phục vụ) để người khác làm vẫn ra đúng chất lượng của {n} — chưa làm được điều này thì đừng mở thêm."),
    I("gr2", "Mở rộng từng bước", "Quá tải thì tăng người, tăng giờ, nhận đặt trước / giới hạn đơn trước; chắc chắn khách đều mới thuê chỗ lớn hơn hay mở chi nhánh."),
    I("gr3", "Chi nhánh cần người tin cậy", "Chi nhánh mới cần một người quản lý đã làm lâu ở {n}; tính đủ vốn cho vài tháng đầu chưa có lời."),
    I("gr4", "Nhượng quyền có hợp đồng", "Nhượng quyền thì có hợp đồng rõ: phí, khu vực, công thức, nguồn hàng, kiểm tra chất lượng, khi nào chấm dứt — nên nhờ luật sư xem trước."),
    I("gr5", "Giữ chất lượng đồng đều", "Định lượng bằng cân / ly đong, có danh sách kiểm tra mỗi ca, thỉnh thoảng tự mua thử như khách — khách than \"lúc ngon lúc dở\" là do làm theo cảm tính."),
    I("gr6", "Xây kênh của chính mình", "Một trang cá nhân / kênh đều đặn kể chuyện làm hàng, khách thật, hậu trường của {n} — khách tin người hơn tin quảng cáo."),
  ],
  policy: [
    I("po1", "Chính sách đổi trả ghi rõ", "Ghi rõ đổi trong mấy ngày, điều kiện (còn tem, chưa sử dụng), đổi lý do màu / size thì đổi hàng chứ không hoàn tiền — dán ở quầy và gửi kèm đơn."),
    I("po2", "Khách hay trễ hẹn", "Nhắn nhắc lịch trước 1 tiếng; ghi rõ trễ quá 15 phút thì xếp lại lịch; khách hay huỷ / trễ thì nhận cọc nhỏ khi đặt."),
    I("po3", "Thanh toán sau khi nhận hàng", "Khách mới, đơn lớn thì lấy cọc hoặc thu tiền khi giao (COD); chỉ cho trả sau với khách quen, có giới hạn số tiền và hẹn ngày rõ."),
    I("po4", "Quản lý tiền thu hộ", "Mỗi tuần đối soát đơn giao thành công với tiền đơn vị vận chuyển chuyển về, ghi lại đơn hoàn — sai lệch hỏi ngay."),
    I("po5", "Ký gửi có sổ sách", "Nhận / gửi hàng ký gửi thì làm biên bản: số lượng, giá bán, % hoa hồng, ngày đối soát, ai chịu hàng hư hỏng."),
    I("po6", "Công nợ có giới hạn", "Bán công nợ 30 ngày thì làm hợp đồng / biên nhận, đặt hạn mức, lấy cọc một phần cho đơn lớn đầu tiên."),
    I("po7", "Bảo hành ghi rõ", "Ghi trên phiếu / hoá đơn: bảo hành bao lâu, lỗi nào được bảo hành (lỗi kỹ thuật, linh kiện) và lỗi nào không (rơi vỡ, vào nước, tự sửa); giữ phiếu hoặc số điện thoại để tra; bảo hành ngắn mà làm đúng hẹn vẫn tốt hơn hứa dài."),
    I("po8", "Giảm giá có quy định", "Ghi rõ ai được quyết giảm giá, giảm tối đa bao nhiêu; mọi lần giảm phải nhập vào máy / sổ kèm lý do để cuối ngày đối chiếu — tránh nhân viên tự ý bớt cho người quen."),
    I("po9", "Khách đặt rồi không đến lấy", "Nhắn / gọi xác nhận đơn trước khi làm; khách mới hoặc đơn lớn thì nhận cọc trước một phần (chuyển khoản); ghi lại khách hay bỏ đơn để lần sau yêu cầu cọc. Món làm sẵn bán lại được thì để bán, món làm riêng theo đơn chỉ làm khi đã xác nhận — nói rõ quy định này khi nhận đơn để khách không phật lòng."),
    I("po10", "Khách đổi món khi bếp đã làm", "Quy định sẵn: món đã lên bếp thì không đổi được, hoặc đổi thì tính thêm phần nguyên liệu đã làm — ghi trên menu / nói khi nhận order. Gặp khách đòi đổi thì một người (chủ / quản lý) ra nói chuyện, nhân viên không tranh cãi trước mặt khách; sau đó họp lại cách xử lý để lần sau làm giống nhau."),
  ],
  // 03/12 (đợt 8): tiền bạc (dòng tiền, chia lời, bán chịu, hoá đơn), hợp tác (bán chéo, KOL, nhà cung cấp, đối thủ), mặt hàng / menu
  money: [
    I("mo1", "Tách tiền quán khỏi tiền nhà", "Dùng một tài khoản / một ví riêng cho {n}, rút \"lương\" cố định cho mình — lẫn tiền nhà vào là không biết thật sự lời hay lỗ."),
    I("mo2", "Ghi thu chi mỗi ngày", "Cuối ngày ghi 3 dòng: thu bao nhiêu, chi bao nhiêu, nhập hàng bao nhiêu. Doanh thu tăng mà cuối tháng vẫn thiếu tiền thường do hàng tồn, bán chịu hoặc chi lặt vặt không ghi."),
    I("mo3", "Hạn chế bán chịu", "Bán chịu thì ghi sổ rõ tên, số tiền, hẹn ngày trả; đặt mức tối đa mỗi người. Khách mới hay đơn lớn thì lấy cọc trước."),
    I("mo4", "Chia lời có thoả thuận", "Góp vốn chung thì ghi giấy: ai góp bao nhiêu, ai làm việc gì, công làm được tính lương riêng rồi mới chia lời theo phần vốn — nói rõ từ đầu đỡ mất lòng."),
    I("mo5", "Quỹ dự phòng", "Để riêng một khoản đủ trả mặt bằng + lương 1–2 tháng, đừng dồn hết tiền vào nhập hàng hay mở rộng."),
    I("mo6", "Hoá đơn, thuế hỏi đúng chỗ", "Khách cần xuất hoá đơn thì hỏi chi cục thuế / bộ phận một cửa ở phường, hoặc đơn vị làm dịch vụ kế toán gần {n} — quy định tuỳ hình thức kinh doanh."),
    I("mo9", "Bán qua app giao hàng có lời không", "Lấy giá bán trừ chiết khấu của app (thường vài chục %), trừ giá vốn món + hộp, túi; còn dương mới bán. Không đủ lời thì làm giá riêng trên app hoặc menu app ít món, món lời cao."),
    I("mo10", "Khách lớn hay nợ tiền hàng", "Khách sỉ / khách lớn chiếm phần lớn doanh thu mà trả trễ, nợ tiền hàng thì đặt hạn mức nợ, hạn trả rõ (vd 15 ngày); quá hạn thì tạm ngưng giao đơn mới tới khi thanh toán; dần tìm thêm khách để không lệ thuộc một mối."),
  ],
  partner: [
    I("pa1", "Bán chéo với quán hàng xóm", "Tìm một chỗ bán thứ bổ sung cho {n} (cà phê ↔ tiệm bánh, tiệm tóc ↔ tiệm nail): đặt danh thiếp / voucher chéo, khách bên này giảm giá bên kia."),
    I("pa2", "KOL nhỏ ở địa phương", "Ngân sách thấp thì mời vài người có lượng theo dõi vừa phải ở khu mình tới trải nghiệm miễn phí, đổi lại một bài đăng thật lòng — hiệu quả hơn trả tiền một người nổi tiếng."),
    I("pa3", "Thử nhà cung cấp trước", "Nhập thử lượng nhỏ, hỏi vài khách quen của họ, xem giấy tờ / nguồn gốc, đừng chuyển hết tiền trước cho mối mới."),
    I("pa4", "Đối thủ giảm giá thì đừng đua", "Giữ giá, làm rõ chỗ hơn của {n} (chất lượng, phục vụ, quà nhỏ cho khách quen). Có giảm thì giảm theo combo / giờ vắng, không giảm cả menu."),
    I("pa5", "Ghi giấy khi hợp tác", "Hợp tác hay góp vốn đều ghi lại: ai làm gì, chia tiền thế nào, khi nào dừng — một trang giấy cũng đỡ hiểu lầm về sau."),
    I("pa6", "Cộng tác viên tính hoa hồng rõ", "Cộng tác viên bán hàng: hoa hồng theo % đơn đã giao thành công (không tính đơn bị huỷ / bom), trả theo tuần, có bảng giá chung để không phá giá."),
    I("pa9", "Hùn vốn, góp mặt bằng có giấy tờ", "Trước khi hùn: ghi ra giấy ai góp gì (tiền, mặt bằng, công sức, kinh nghiệm) quy ra bao nhiêu phần, chia lời / chịu lỗ thế nào, ai quyết việc gì, rút vốn hay chấm dứt thì tính sao — hai bên ký, có người làm chứng; lớn thì nhờ luật sư / công chứng."),
  ],
  product: [
    I("pr1", "Đổi menu theo mùa từ món bán chạy", "Giữ 70–80% món bán chạy, thay vài món theo mùa; bán thử 1–2 tuần, món nào ít người gọi thì bỏ."),
    I("pr2", "Combo có món kéo", "Ghép một món bán chạy với một món muốn đẩy, giá combo rẻ hơn mua lẻ một chút; khách không thích thì vẫn cho mua lẻ bình thường."),
    I("pr3", "Biết lúc nên ngừng một món", "Ghi số bán mỗi món trong tháng: món bán ít, tốn nguyên liệu, khó làm thì ngừng hoặc đổi công thức."),
    I("pr4", "Bán cho khách du lịch", "Khu nhiều khách du lịch thì ưu tiên đặc sản địa phương nhỏ gọn, dễ mang đi, có câu chuyện về nguồn gốc, bảng giá rõ ràng (có tiếng Anh)."),
    I("pr5", "Nhân viên giới thiệu thêm mà không chèo kéo", "Dạy nhân viên một câu gợi ý duy nhất theo món khách gọi (\"cà phê thì có bánh mới ra lò\"), không nài thêm lần hai; thưởng nhỏ theo món giới thiệu được."),
    I("pr6", "Khách hỏi giá xong đi", "Ghi lại khách hỏi món nào rồi đi; đặt bảng giá rõ ở chỗ dễ thấy, có lựa chọn giá mềm hơn, và chủ động giới thiệu điểm khác của {n} trước khi báo giá."),
    I("pd9", "Menu nhiều món mà bán lai rai", "Xem số bán 4–8 tuần: giữ khoảng 20% món bán chạy nhất làm trụ, bỏ bớt món bán chậm hoặc tốn nguyên liệu riêng; menu gọn thì pha nhanh hơn, ít hao hụt và khách dễ chọn hơn."),
  ],
  // 02/12 (đợt 4): chuyện NGƯỜI LÀM — tuyển, sắp ca, giữ chân nhân viên (trước đây "sắp ca", "giữ chân nhân viên" rơi vào bài giữ khách / chưa biết)
  staff: [
    I("st1", "Lịch ca chốt sớm", "Chốt lịch ca tuần sau trước ít nhất vài ngày, cho đăng ký ngày muốn nghỉ trước hạn đó — đột xuất mới xin thì phải tự tìm người đổi ca."),
    I("st2", "Cuối tuần luân phiên", "Ghi rõ mỗi ca cuối tuần cần tối thiểu mấy người, chia luân phiên cho công bằng; ai nhận ca cuối tuần thì có thêm phụ cấp nhỏ."),
    I("st3", "Có người dự phòng", "Giữ liên lạc 1–2 bạn làm bán thời gian hoặc người quen có thể gọi khi thiếu người, đừng để cả quán phụ thuộc một người."),
    I("st4", "Đăng tuyển rõ ràng", "Tin tuyển ghi rõ ca, giờ, mức lương, việc phải làm. Đăng ở Quẹt → Công việc trên iLomi, nhóm cộng đồng khu vực và tấm bảng trước {n}."),
    I("st5", "Thử việc có lương", "Cho làm thử vài ca có trả công, kèm một tờ hướng dẫn việc từng ca (mở cửa, đóng cửa, dọn dẹp) — người mới vào việc nhanh, ít sai."),
    I("st6", "Giữ chân người làm", "Trả lương đúng hẹn, thưởng chuyên cần, có bữa ăn ca, ghi nhận khi làm tốt — nhân viên ở lâu thì {n} đỡ tốn công đào tạo lại."),
    I("st7", "Nhân viên hay đi trễ", "Nói riêng, bình tĩnh, hỏi lý do trước (xe cộ, ca quá sớm…); ghi rõ giờ vào ca và cách tính khi trễ áp dụng như nhau cho mọi người; thưởng chuyên cần cho ai đúng giờ cả tháng. Đừng nhắc nhở trước mặt khách hay cả nhóm — dễ mất lòng mà không sửa được."),
  ],
  slow: [
    I("sl1", "Ưu đãi đúng khung vắng", "Chọn đúng khung giờ vắng nhất rồi làm ưu đãi riêng cho khung đó — đừng giảm cả ngày, dễ lỗ."),
    I("sl2", "Đăng ưu đãi lên app", "Đăng ưu đãi giờ vắng lên iLomi (/uu-dai) để người quanh khu vực thấy ngay."),
    I("sl3", "Lý do để ghé", "Tạo một món/dịch vụ chỉ có trong khung giờ đó — khách sẽ có lý do để đến."),
    I("sl4", "Nhắn khách quen", "Nhắn khách quen kiểu “Sáng nay {n} vắng, ghé mình tặng…”. Khách quen rất dễ quay lại."),
    I("sl5", "Hợp tác với hàng xóm", "Bắt tay với chỗ bên cạnh: khách bên kia mang hoá đơn qua được giảm, và ngược lại."),
    I("sl6", "Thẻ ưu đãi mùa thấp điểm", "Mùa vắng thì bán trước thẻ ưu đãi cả tháng với giá tốt — có tiền trước, khách có lý do quay lại."),
    I("sl7", "Tận dụng lúc vắng", "Giờ vắng là lúc đẹp để chụp ảnh, quay video giới thiệu {n} cho thật chỉn chu."),
    I("sl8", "Làm mới không khí", "Đổi nhạc, ánh đèn, thêm góc chụp ảnh mới — đôi khi khách vắng chỉ vì thấy không có gì mới."),
    I("sl9", "Nhiều lượt theo dõi mà ít đơn", "Lượt theo dõi chưa phải khách mua. Xem lại từng bước: bài đăng có ghi rõ giá, cách đặt, phí giao không; khách nhắn hỏi có được trả lời nhanh không; ảnh có giống hàng thật không; có lý do để mua ngay (món mới, số lượng có hạn, ưu đãi có thời hạn) không. Đếm thử mỗi tuần bao nhiêu người hỏi → bao nhiêu người chốt để biết kẹt ở bước nào."),
  ],
  newcust: [
    I("n1", "Trang doanh nghiệp thật đầy đủ", "Cập nhật trang {n} trên app với ảnh rõ, giờ mở cửa, địa chỉ — người ta tin chỗ có thông tin đầy đủ."),
    I("n2", "Ưu đãi lần đầu", "Có một ưu đãi riêng cho khách lần đầu để họ dám thử."),
    I("n3", "Xin khách đánh giá", "Nhờ khách hài lòng để lại đánh giá — khách mới hay đọc đánh giá trước khi đến."),
    I("n4", "Đăng bài đều tay", "Đăng 3–4 bài mỗi tuần, nhiều ảnh thật, ít chữ."),
    I("n5", "Góp mặt ở Cộng đồng", "Tham gia kênh Cộng đồng theo khu vực (/cong-dong), chia sẻ điều hữu ích thay vì chỉ quảng cáo."),
    I("n6", "Hợp tác chéo", "Hợp tác với chủ kinh doanh khác trong app (không cạnh tranh trực tiếp) để giới thiệu khách cho nhau."),
    I("n7", "Mã QR trước cửa", "Đặt mã QR đơn giản trước cửa để người đi ngang dễ theo dõi {n}."),
    I("n8", "Một điểm nhớ", "Làm một món/dịch vụ “đặc trưng” để người ta nhắc tới là nhớ ngay {n} của bạn."),
  ],
  loyal: [
    I("l1", "Nhớ tên, nhớ món quen", "Nhớ tên và món quen của khách — cách rẻ nhất mà hiệu quả nhất."),
    I("l2", "Tích điểm, đóng dấu", "Đủ số lần thì tặng quà — khách có động lực quay lại."),
    I("l3", "Hỏi thăm sau lần đầu", "Nhắn hỏi “Bạn thấy thế nào, lần sau mình làm tốt hơn nha” — khách thấy được quan tâm."),
    I("l4", "Người theo dõi được ưu tiên", "Ưu đãi dành riêng cho người theo dõi {n} trên app — họ nhận thông báo ngay khi có ưu đãi mới."),
    I("l5", "Bất ngờ nho nhỏ", "Thỉnh thoảng tặng một món nhỏ không báo trước, khách sẽ nhớ rất lâu."),
    I("l6", "Hỏi ý khách quen", "Hỏi ý kiến khách quen trước khi ra món/dịch vụ mới — họ thấy mình là một phần của {n}."),
    I("l7", "Tháng sinh nhật", "Một ưu đãi nhỏ trong tháng sinh nhật khách."),
    I("l8", "Xử lý phàn nàn thật khéo", "Xử lý phàn nàn nhanh và lịch sự — khách được xử lý tốt thường còn trung thành hơn trước."),
  ],
  review: [
    I("v1", "Hỏi đúng lúc", "Xin đánh giá lúc khách đang vui nhất: vừa ăn xong, vừa làm xong."),
    I("v2", "Trả lời mọi đánh giá", "Trả lời cả lời khen — cảm ơn và gọi tên khách."),
    I("v3", "Đánh giá chưa tốt", "Xin lỗi trước, giải thích ngắn gọn, mời khách quay lại để bù đắp. Tránh tranh cãi công khai."),
    I("v4", "QR ở quầy", "Đặt mã QR dẫn tới trang {n} trên app ở quầy thanh toán."),
    I("v5", "Đánh giá thật mới quý", "Đừng tặng quà đổi lấy 5 sao — chỉ khuyến khích khách đánh giá thật lòng."),
    I("v6", "Nghe góp ý lặp lại", "Góp ý nào lặp lại nhiều lần thì đó là chỗ nên sửa trước tiên."),
  ],
  price: [
    I("pr1", "Ba mức giá", "Làm 3 mức: cơ bản – phổ biến – cao cấp. Đa số khách sẽ chọn mức giữa."),
    I("pr2", "Giá chẵn cho combo", "Combo để giá chẵn dễ nhớ (49k, 99k), món lẻ để giá lẻ."),
    I("pr3", "Tăng giá kèm giá trị", "Muốn tăng giá thì thêm giá trị đi kèm (phần to hơn, bao bì đẹp hơn…) và báo trước cho khách quen."),
    I("pr4", "Tính đủ chi phí", "Tính đủ nguyên liệu, mặt bằng, công trước khi giảm giá — giảm quá sâu rất dễ lỗ."),
    I("pr5", "Gợi ý mua kèm", "Gợi ý thêm một món/dịch vụ nhỏ ở quầy — tăng giá trị đơn nhẹ nhàng."),
    I("pr6", "Giá theo khung giờ", "Giờ đông giữ giá, giờ vắng giá mềm hơn."),
    I("pr9", "Hàng thủ công bị so với hàng công nghiệp", "Đừng đua giá — kể rõ cái khác: làm tay từng món, chất liệu, làm theo yêu cầu, bảo hành; chụp quá trình làm; có thêm vài món nhỏ giá mềm để khách mới thử."),
    I("pr10", "Tính giá dịch vụ nhiều công", "Giá = tiền công theo giờ (lương mong muốn ÷ số giờ làm) × số giờ + vật liệu + chi phí chung (mặt bằng, điện, đồ nghề) + lời; so thêm giá chỗ khác cùng tay nghề rồi chỉnh."),
  ],
  opening: [
    I("op1", "Ưu đãi khai trương có hạn", "Tuần đầu ưu đãi mạnh nhưng chỉ 3–7 ngày để tạo cảm giác “phải đi ngay”."),
    I("op2", "Chạy thử với người quen", "Mời người quen, hàng xóm trải nghiệm trước 1–2 ngày để kịp sửa lỗi."),
    I("op3", "Đăng ký trên app sớm", "Đăng ký doanh nghiệp trên iLomi sớm để kịp được duyệt trước ngày mở (/ho-so?view=business)."),
    I("op4", "Góc check-in", "Chuẩn bị một góc chụp ảnh đẹp — khách sẽ tự chụp và đăng giúp bạn."),
    I("op5", "Đếm ngược", "Đăng bài đếm ngược 3–5 ngày trước khai trương."),
    I("op6", "Quà cho khách đầu tiên", "Tặng quà nhỏ cho 50 khách đầu tiên."),
    I("op9", "Thăm dò nhu cầu trước khi mở", "Đứng đếm người qua lại giờ cao điểm, hỏi 20–30 người trong khu muốn gì, giá bao nhiêu; bán thử online / bán sáng sớm vài tuần hoặc gửi bán ở chỗ quen để thử trước khi thuê mặt bằng."),
    I("op10", "Chọn mặt bằng: đông xe chưa chắc đông khách", "Đường đông xe mà không có chỗ đậu thì khách chạy ngang chứ khó ghé. Đứng xem vài giờ cao điểm: có chỗ dừng xe máy / ô tô gần không, xe có dễ quay đầu không, khách mục tiêu của {n} đi bằng gì. Thiếu chỗ đậu thì tính thêm: thuê chỗ giữ xe gần đó, bán mang đi / giao hàng nhiều hơn — rồi so với tiền thuê để quyết."),
  ],
};

// 25/11 — SẢN PHẨM SỐ (app / web / phần mềm): mẹo riêng — mẹo của quán ("QR trước cửa", "ở quầy", "ghé chơi") không hợp.
const DIGITAL: Record<Exclude<BizTopic, "post" | "holiday">, Idea[]> = {
  grow: [
    I("d-gr1", "Quy trình trước, mở rộng sau", "Viết quy trình chuẩn để người khác làm vẫn đúng chất lượng."),
    I("d-gr2", "Giới hạn nhận việc", "Quá tải thì nhận đặt trước, giới hạn số đơn, thuê thêm người làm theo giờ."),
    I("d-gr3", "Kênh cá nhân", "Chia sẻ đều đặn quá trình làm việc, kết quả thật của khách."),
  ],
  policy: [
    I("d-po1", "Điều khoản rõ từ đầu", "Ghi rõ cọc, đổi trả, huỷ lịch, thanh toán trước khi nhận việc."),
    I("d-po2", "Cọc cho khách mới", "Khách mới / việc lớn thì thu cọc, khách quen mới cho trả sau."),
    I("d-po3", "Nhắc lịch trước", "Nhắn nhắc lịch, trễ quá giờ thì dời lịch."),
  ],
  money: [
    I("d-mo1", "Tách tiền và ghi thu chi", "Ví / tài khoản riêng cho việc kinh doanh, ghi thu chi mỗi ngày — biết thật sự lời bao nhiêu."),
    I("d-mo2", "Cọc trước, không bán chịu", "Đơn lớn hay khách mới thì lấy cọc trước; hạn chế cho nợ."),
    I("d-mo3", "Chia lời có giấy", "Làm chung thì ghi rõ phần góp, phần việc, cách chia lời từ đầu."),
  ],
  partner: [
    I("d-pa1", "Hợp tác chéo", "Kết hợp với người làm dịch vụ bổ sung, giới thiệu khách cho nhau."),
    I("d-pa2", "KOL nhỏ ở địa phương", "Mời người có lượng theo dõi vừa phải trải nghiệm, đổi lấy một bài chia sẻ thật."),
    I("d-pa3", "Ghi giấy khi hợp tác", "Ai làm gì, chia tiền thế nào, khi nào dừng — ghi lại cho rõ."),
  ],
  product: [
    I("d-pr1", "Gói dịch vụ rõ ràng", "Chia 2–3 gói giá khác nhau, khách dễ chọn hơn là báo giá chung chung."),
    I("d-pr2", "Ngừng thứ không ai mua", "Theo dõi gói / sản phẩm nào ít người chọn để bỏ hoặc làm lại."),
    I("d-pr3", "Giới thiệu thêm khéo", "Gợi ý một dịch vụ đi kèm hợp với thứ khách đã chọn, không nài."),
  ],
  staff: [
    I("d-st1", "Việc rõ, giờ rõ", "Ghi rõ việc của từng người và khung giờ cần có mặt (trực tin nhắn, hỗ trợ khách) — làm từ xa càng cần lịch rõ."),
    I("d-st2", "Đăng tuyển đúng chỗ", "Tin tuyển ghi rõ việc, giờ, cách tính công; đăng ở Quẹt → Công việc trên iLomi và các nhóm cộng đồng."),
    I("d-st3", "Giữ chân người làm", "Trả công đúng hẹn, ghi nhận kết quả, cho người làm tốt thêm trách nhiệm — đỡ phải tuyển và dạy lại từ đầu."),
  ],
  offer: [
    I("d-o1", "Dùng thử miễn phí", "Cho dùng thử đầy đủ 7–30 ngày — người dùng thấy được giá trị rồi mới phải quyết định trả tiền."),
    I("d-o2", "Mời bạn cùng được thưởng", "Người mời và người được mời cùng nhận thưởng (thêm ngày dùng, tính năng mở khoá…) — kênh lan truyền rẻ nhất."),
    I("d-o3", "Ưu đãi người dùng đầu tiên", "100–500 người đầu tiên được ưu đãi trọn đời hoặc huy hiệu riêng — vừa có người dùng sớm vừa tạo cảm giác đặc biệt."),
    I("d-o4", "Gói năm rẻ hơn gói tháng", "Gói năm rẻ hơn khoảng 15–20% so với trả từng tháng — bạn có tiền trước, người dùng gắn bó lâu hơn."),
    I("d-o5", "Quà khi hoàn thành bước đầu", "Tặng quà nhỏ khi người dùng làm xong hồ sơ hoặc dùng tính năng chính lần đầu — kéo họ vượt qua đoạn dễ bỏ cuộc nhất."),
    I("d-o6", "Ưu đãi cho đối tác", "Cửa hàng / doanh nghiệp tham gia sớm được miễn phí hoặc nổi bật vài tháng — có nội dung thật thì người dùng mới ở lại."),
  ],
  slow: [
    I("d-s1", "Tìm chỗ người dùng rơi rụng", "Xem họ bỏ đi ở bước nào (đăng ký, lần mở thứ hai…) rồi sửa đúng bước đó trước — thường hiệu quả hơn chạy quảng cáo."),
    I("d-s2", "Hỏi thẳng 5–10 người", "Gọi hoặc nhắn hỏi vài người đã thôi dùng: vì sao không quay lại. Câu trả lời lặp lại chính là việc cần làm."),
    I("d-s3", "Nhắc đúng lúc, đừng spam", "Thông báo đẩy chỉ gửi khi có điều thật sự đáng xem (tin nhắn mới, ưu đãi gần đây) — gửi nhiều quá người ta tắt luôn."),
    I("d-s4", "Một tính năng thật mạnh", "Chọn một việc app làm tốt nhất và nói rõ điều đó ngay màn hình đầu — người dùng mới cần hiểu “app này để làm gì” trong vài giây."),
    I("d-s5", "Hoạt động theo nhóm nhỏ", "Bắt đầu thật dày ở một khu vực / một nhóm người trước, thay vì mỏng khắp nơi — app cộng đồng cần đủ đông ở một chỗ mới vui."),
  ],
  newcust: [
    I("d-n1", "Bắt đầu từ người quen", "Mời 20–50 người quen dùng thật và góp ý — người dùng đầu tiên thường đến từ quan hệ trực tiếp, không phải quảng cáo."),
    I("d-n2", "Có mặt ở nhóm cộng đồng", "Chia sẻ trong các nhóm Facebook / Zalo địa phương bằng nội dung hữu ích, không chỉ dán link."),
    I("d-n3", "Video ngắn quay màn hình", "Quay 15–30 giây cảnh dùng app giải quyết một việc cụ thể, đăng TikTok / Reels — dễ hiểu hơn mọi lời giới thiệu."),
    I("d-n4", "Kéo cửa hàng trước, người dùng theo sau", "Với app kết nối người dùng – cửa hàng: thuyết phục vài chỗ nổi tiếng trong khu vực tham gia, khách của họ sẽ theo vào."),
    I("d-n5", "Trang cửa hàng ứng dụng chỉn chu", "Tên, ảnh chụp màn hình, mô tả ngắn rõ lợi ích — nhiều người quyết định tải hay không chỉ nhìn chỗ này."),
    I("d-n6", "Mời bạn có thưởng", "Nút mời bạn dễ thấy, kèm phần thưởng cho cả hai bên."),
  ],
  loyal: [
    I("d-l1", "Lần mở đầu tiên phải “ra việc”", "Trong lần dùng đầu, giúp người dùng làm xong một việc có ích ngay — ai thấy được giá trị sớm thì quay lại nhiều hơn."),
    I("d-l2", "Lắng nghe và cập nhật", "Ghi lại góp ý, sửa nhanh và báo cho người góp ý biết là đã sửa — họ sẽ thành người ủng hộ trung thành."),
    I("d-l3", "Lý do để mở lại mỗi ngày", "Có thứ mới mỗi ngày: ưu đãi gần đây, tin nhắn, gợi ý mới… để người dùng có lý do quay lại."),
    I("d-l4", "Nhóm người dùng thân thiết", "Lập nhóm Zalo / Facebook cho người dùng sớm, cho họ dùng thử tính năng mới trước."),
    I("d-l5", "Đừng làm phiền", "Ít thông báo nhưng đúng lúc; cho người dùng tự chọn nhận gì — bị làm phiền là lý do hàng đầu khiến người ta xoá app."),
    I("d-l6", "Ổn định trước, tính năng sau", "Lỗi, chậm, văng app làm mất người dùng nhanh hơn thiếu tính năng — ưu tiên sửa lỗi trước."),
  ],
  review: [
    I("d-v1", "Xin đánh giá đúng lúc", "Hỏi đánh giá ngay sau khi người dùng vừa làm xong một việc thành công, không hỏi lúc vừa mở app."),
    I("d-v2", "Trả lời mọi đánh giá", "Trả lời cả khen lẫn chê trên cửa hàng ứng dụng; đánh giá xấu thì cảm ơn, nói rõ sẽ sửa gì."),
    I("d-v3", "Góp ý ngay trong app", "Có nút góp ý trong app để người không hài lòng nói với bạn trước khi họ viết đánh giá 1 sao."),
    I("d-v4", "Đánh giá thật mới quý", "Đừng đổi quà lấy 5 sao — vừa mất uy tín vừa có thể vi phạm quy định của cửa hàng ứng dụng."),
  ],
  price: [
    I("d-p1", "Miễn phí phần cốt lõi", "Phần chính miễn phí để có người dùng; thu phí ở phần nâng cao hoặc phía doanh nghiệp được lợi trực tiếp."),
    I("d-p2", "Ít gói, dễ chọn", "2–3 gói rõ ràng là đủ; ghi lợi ích bằng lời thường thay vì liệt kê tính năng kỹ thuật."),
    I("d-p3", "Thu tiền phía có lợi", "App kết nối hai bên thì thường bên doanh nghiệp (có thêm khách) là bên sẵn sàng trả tiền hơn người dùng thường."),
    I("d-p4", "Tính đủ chi phí chạy", "Tính cả máy chủ, dịch vụ AI, SMS, phí cửa hàng ứng dụng theo số người dùng — giá phải còn lời khi đông người dùng."),
    I("d-p5", "Thử giá với nhóm nhỏ", "Thử mức giá với một nhóm nhỏ trước, xem bao nhiêu người chịu trả rồi mới áp dụng cho tất cả."),
  ],
  opening: [
    I("d-op1", "Chạy thử khép kín", "Cho một nhóm nhỏ dùng trước 2–4 tuần để bắt lỗi và đo xem người dùng có quay lại không."),
    I("d-op2", "Danh sách chờ", "Mở trang đăng ký chờ trước ngày ra mắt; ngày ra mắt báo cho cả danh sách cùng lúc."),
    I("d-op3", "Giấy tờ trước khi đông người", "Điều khoản, chính sách dữ liệu cá nhân, đăng ký kinh doanh — lo trước khi có nhiều người dùng thật."),
    I("d-op4", "Ra mắt ở một khu vực", "Ra mắt tập trung ở một thành phố / một cộng đồng trước, đủ đông rồi mới mở rộng."),
    I("d-op5", "Đo vài con số chính", "Theo dõi số người đăng ký, số người quay lại sau 1 tuần, số người làm xong việc chính — biết chỗ nào cần sửa."),
  ],
};
const DIGITAL_POSTS: string[] = [
  "📱 {N} đã có mặt!\nGiúp bạn [việc chính app làm] chỉ trong vài chạm.\nTải miễn phí và dùng thử nha 💚",
  "Bạn từng mất công [vấn đề người dùng hay gặp]? 😩\n{N} sinh ra để giải quyết chuyện đó.\nThử ngay — miễn phí!",
  "🎁 100 người đăng ký đầu tiên của {n} được ưu đãi riêng!\nMời thêm bạn bè để cùng nhận thưởng nha ✨",
  "Cảm ơn mọi người đã dùng thử {n} 💛\nBản mới đã sửa những góp ý của các bạn — cập nhật để trải nghiệm nha!",
];
/** Sản phẩm số (app / web / phần mềm) — dùng bộ mẹo DIGITAL thay cho mẹo của quán. */
export const isDigitalBiz = (ctx: BizCtx) => !!ctx.noun && VN(/\b(app|ứng dụng|website|web|phần mềm|startup|nền tảng)\b/).test(` ${normalizeVi(ctx.noun)} `);

// ── Dịp lễ trong năm (tháng, ngày dương lịch; Tết/Trung thu tính gần đúng theo tháng) ──
const HOLIDAYS: { m: number; d: number; name: string; ideas: string[] }[] = [
  { m: 1, d: 25, name: "Tết", ideas: ["Combo quà Tết đóng hộp đẹp", "Lì xì may mắn cho khách mua đủ mức", "Nhận đặt trước, giao tận nhà dịp Tết"] },
  { m: 2, d: 14, name: "Valentine (14/2)", ideas: ["Combo cặp đôi", "Tặng thiệp hoặc hoa nhỏ cho cặp đôi", "Góc chụp ảnh chủ đề tình yêu"] },
  { m: 3, d: 8, name: "Quốc tế Phụ nữ (8/3)", ideas: ["Tặng hoa hoặc quà nhỏ cho khách nữ", "Giảm giá cho nhóm bạn nữ", "Gói quà miễn phí để tặng mẹ, vợ, người yêu"] },
  { m: 4, d: 30, name: "30/4 – 1/5", ideas: ["Ưu đãi nhóm đi chơi đông", "Đặt sớm giá tốt cho kỳ nghỉ dài", "Combo gia đình"] },
  { m: 6, d: 1, name: "Quốc tế Thiếu nhi (1/6)", ideas: ["Quà nhỏ cho bé đi cùng bố mẹ", "Combo gia đình", "Góc vui chơi, tô màu cho trẻ"] },
  { m: 9, d: 15, name: "Trung thu", ideas: ["Tặng lồng đèn hoặc bánh nhỏ cho bé", "Combo trà – bánh Trung thu", "Đêm hội có trang trí, chụp ảnh"] },
  { m: 10, d: 20, name: "Phụ nữ Việt Nam (20/10)", ideas: ["Tặng hoa hoặc quà nhỏ cho khách nữ", "Combo đôi tặng mẹ, bạn gái", "Gói quà miễn phí"] },
  { m: 10, d: 31, name: "Halloween", ideas: ["Hoá trang đến được giảm giá", "Món/dịch vụ phiên bản Halloween", "Góc chụp ảnh ma mị vui vui"] },
  { m: 11, d: 20, name: "Nhà giáo Việt Nam (20/11)", ideas: ["Ưu đãi cho thầy cô", "Gói quà tặng thầy cô", "Học sinh, sinh viên mua quà được giảm"] },
  { m: 11, d: 27, name: "Black Friday", ideas: ["Flash sale 1 ngày", "Mua nhiều giảm sâu hơn", "Ưu đãi riêng cho người theo dõi"] },
  { m: 12, d: 24, name: "Giáng sinh", ideas: ["Trang trí Noel, góc chụp ảnh", "Quà tặng kèm dịp Giáng sinh", "Combo nhóm bạn, gia đình"] },
];

function upcomingHolidays(now = new Date()): typeof HOLIDAYS {
  const y = now.getFullYear();
  const withDate = HOLIDAYS.flatMap((h) => [
    { ...h, at: new Date(y, h.m - 1, h.d) },
    { ...h, at: new Date(y + 1, h.m - 1, h.d) },
  ]).filter((h) => h.at.getTime() >= now.getTime() - 86400000);
  withDate.sort((a, b) => a.at.getTime() - b.at.getTime());
  return withDate.slice(0, 2);
}

// ── Nhận diện chủ đề trong câu gõ ──
const TOPIC_RE: [BizTopic, RegExp][] = [
  ["policy", VN(/\b(đòi đổi món|muốn đổi món|khách (\S+ ){0,2}đổi món|cãi nhau với khách|không (đến|tới|ghé) lấy|bom hàng|bom đơn|bùng đơn|bùng hàng|đặt (món |hàng |đơn )?rồi (không|bỏ) (lấy|nhận|đến|tới)|chỉnh sửa thêm|sửa đi sửa lại|ngoài thoả thuận|ngoài thỏa thuận|phát sinh thêm|bảo hành|tự ý giảm|tự giảm giá|đặt lịch sát giờ|phút chót|phút cuối|đổi trả|trả lại hàng|đòi trả lại|đòi đổi|hoàn tiền|tới trễ|đến trễ|đến muộn|tới muộn|trễ hẹn|huỷ lịch|hủy lịch|ký gửi|thu hộ|cod|nhận hàng rồi|thanh toán sau|công nợ \d+ ngày)\b/)],
  ["grow", VN(/\b(mở rộng|chi nhánh|nhượng quyền|làm không xuể|quá tải|lúc ngon lúc dở|không đồng đều|kênh cá nhân|thương hiệu cá nhân)\b/)],
  ["partner", VN(/\b(hùn vốn|hùn làm ăn|góp vốn|có mặt bằng|người có mặt bằng|đổi ý|nói miệng|thoả thuận miệng|thỏa thuận miệng|bắt tay|giới thiệu khách cho nhau|hợp tác|bán chéo|kol|koc|người nổi tiếng|nhà cung cấp|mối hàng|đối thủ|cạnh tranh|cộng tác viên|ctv|hoa hồng)\b/)],
  ["money", VN(/\b(doanh thu tăng mà|cuối tháng (vẫn )?(không|chẳng) (dư|còn)|không dư (đồng )?(tiền|nào)|có lời mà không thấy tiền|chẳng còn lời|không còn lời|không có lời|chẳng có lời|thất thoát|lời lỗ|lãi lỗ|xin nợ|ghi nợ cuối tháng|nợ tiền cuối tháng|nợ tiền hàng|trả chậm|thanh toán trễ|nợ hoài|chiết khấu|grabfood|shopeefood|befood|app giao hàng|app giao đồ ăn|hoà vốn|hòa vốn|trụ được|cầm cự|trong két|hụt tiền|ghi sổ nợ|cho nợ|ghi nợ|dòng tiền|tiền mặt|thiếu tiền|cuối tháng (vẫn )?(thiếu|hết)|chia lợi nhuận|chia lời|góp vốn|trả tiền sau|mua chịu|bán chịu|ghi nợ|công nợ|hoá đơn|hóa đơn|thuế)\b/)],
  ["post", VN(/\b(viết|caption|bài đăng|đăng bài|content|nội dung|slogan|quảng cáo cho)\b/)],
  ["review", VN(/\b(đánh giá|review|phàn nàn|chê (?!đắt|mắc)|bị chê (?!đắt|mắc)|feedback|góp ý)\b/)],
  ["slow", VN(/\b(lèo tèo|ít đơn|đơn (hàng )?(vẫn )?(ít|lèo tèo|lẹt đẹt)|không ra đơn|chờ lâu|đợi lâu|phải chờ|bỏ đi|dồn một lúc|vắng|ế ẩm|ít khách|không có khách|thấp điểm|mùa thấp|không ai|bán chậm|ế hàng|(buôn bán|bán hàng|quán|shop|tiệm|phòng) (bị |hơi |quá |)(ế|ẩm|chậm|vắng))\b/)],
  ["holiday", VN(/\b(dịp lễ|ngày lễ|lễ tết|tết|noel|giáng sinh|valentine|8 3|20 10|20 11|trung thu|halloween|black friday|mùa lễ)\b/)],
  ["opening", VN(/\b(thuê mặt bằng|chọn mặt bằng|mặt bằng (ở|mặt tiền|trong hẻm)|chỗ đậu xe|chỗ để xe|khảo sát nhu cầu|thăm dò|khảo sát thị trường|thử thị trường|khai trương|mới mở|sắp mở|mở quán|mở tiệm|mở shop|mở cửa hàng|mới khai trương|mở (một |cái |thêm |1 )?(quán|tiệm|shop|cửa hàng|spa|salon|nhà hàng|tiệm nail|quán cà phê|quán cafe))\b/)],
  ["price", VN(/\b(báo giá|so giá|chê đắt|chê mắc|hàng công nghiệp|hàng chợ|tính giá dịch vụ|tiền công|định giá|tăng giá|bảng giá|đặt giá|giá bán|giá cả|combo)\b/)],
  ["product", VN(/\b(thích món nào|món nào (bán )?chạy|món nào (được )?(khách )?thích|khảo sát khách|hỏi ý kiến khách|bỏ bớt món|cắt bớt menu|cắt menu|bán lai rai|bán đều đều|bán ế|món ế|không mua gì|xem rồi đi|menu|thực đơn|mặt hàng|sản phẩm nào|bán (mặt hàng|món|thứ) gì|ngừng (bán|kinh doanh)|đổi món|món mới|giới thiệu thêm|bán kèm|hỏi giá (xong|rồi) (đi|bỏ đi))\b/)],
  ["staff", VN(/\b(nhân viên (\S+ ){0,2}(đi trễ|đi muộn|đến trễ|lười|nghỉ hoài)|nghỉ ngang|toàn thời gian|bán thời gian|theo giờ|nhân viên|người làm|tuyển người|tuyển thêm|đăng tuyển|tuyển dụng|sắp ca|xếp ca|chia ca|lịch ca|ca làm|ca tối|ca sáng|đổi ca|giữ chân (nhân viên|người làm|thợ))\b/)],
  ["loyal", VN(/\b(khách quen|giữ khách|giữ chân|quay lại|trung thành|tích điểm|chăm sóc khách)\b/)],
  ["newcust", VN(/\b(khách mới|hút khách|thu hút|quảng bá|thêm khách|tăng khách|marketing|tiếp thị|nhiều khách|nổi tiếng|khách biết)\b/)],
  ["offer", VN(/\b(ưu đãi|khuyến mãi|giảm giá|voucher|sale|chương trình|ý tưởng)\b/)],
];
const BIZ_WORD =
  VN(/\b(quán|tiệm|shop|cửa hàng|homestay|khách sạn|spa|kinh doanh|buôn bán|bán hàng|doanh nghiệp|khách hàng|tour|dịch vụ|salon|nhà hàng|doanh thu|mở quán|chủ quán|của mình|khách quen|khách|nhân viên|mặt bằng|handmade|bán đồ|bán online|chủ nhà)\b/);

export function detectBizTopic(text0: string): BizTopic | undefined {
  // 06/12: chữ nhiều nghĩa đang mang nghĩa khác ("nhìn HOÁ ĐƠN ly cà phê mà tỉnh ngủ") — bảng nghĩa chung lib/viSense
  const text = offSenseMask(text0, "biz");
  const n = ` ${normStrict(text, BIZ)} `;
  for (const [tp, re] of TOPIC_RE)
    if (re.test(n)) {
      // 05/12 chiều (bộ GPT-3301–3600): "đi đâu cũng sợ người ta nhìn rồi ĐÁNH GIÁ" (bị phán xét) — không phải đánh giá của khách
      const r = ` ${normalizeVi(text)} `;
      if (tp === "review" && VN(/\b(người ta|mọi người|thiên hạ|ai cũng|bị)( \S+){0,3} đánh giá\b|\bsợ (bị )?(người ta |mọi người )?đánh giá\b/).test(r) && !VN(/\b(khách|quán|tiệm|shop|sao|review|google|trang)\b/).test(r)) continue;
      // "có NÚT xoá đánh giá không" — hỏi tính năng app (FAQ lo), không phải xin mẹo
      // (05/12: "gửi Ý TƯỞNG cải thiện app cho đội ngũ phát triển" — góp ý cho app, không phải xin ý tưởng ưu đãi)
      // (05/12 đêm: hỏi APP có tự làm gì không — "app có tự nhận diện khách quen không" — hỏi tính năng, FAQ trả lời)
      if (VN(/\b(app|ilomi|ứng dụng)( \S+){0,2} (tự|tự động|có chức năng|có tính năng|cho phép|có cho)\b/).test(r)) continue;
      // (05/12 tối: hỏi APP có giữ lại phần trăm / thu phí của tài xế, người bán không — câu hỏi về app, FAQ trả lời)
      if (VN(/\b(app|ứng dụng|ilomi)\b/).test(r) && VN(/\b(giữ lại|lấy|thu|ăn chia|trích) (\S+ ){0,2}(phần trăm|hoa hồng|phí|tiền công)\b/).test(r)) continue;
      if (tp === "offer" && VN(/\b(cải thiện app|góp ý|đề xuất tính năng|đội ngũ phát triển|nhà phát triển|tính năng mới|cho app)\b/).test(r)) continue;
      if (tp === "review" && VN(/\b(nút|bấm|xoá|xóa|gỡ|ẩn) (\S+ ){0,2}(đánh giá|review)\b/).test(r) && VN(/\b(có|được|không|ở đâu|sao)\b/).test(r)) continue;
      return tp;
    }
  return undefined;
}
/** Câu gõ tự do (ngoài luồng tư vấn) có phải đang hỏi chuyện kinh doanh không. */
export function looksLikeBizQuestion(text: string): boolean {
  const n = ` ${normStrict(text, BIZ)} `;
  if (VN(/\b(nên làm|làm|chạy|lên|nghĩ|gợi ý|tư vấn) (ưu đãi|khuyến mãi|chương trình)\b/).test(n)) return true;
  return !!detectBizTopic(text) && (BIZ_WORD.test(n) || !!detectBizKind(text).type);
}
// 11/11 (kiểm toán Lovable, P1-1 — kinh doanh chỉ đúng 28/66, 15 câu thành "Đi ăn **Cơm** thì ghé mấy chỗ này"):
//   người kể đang nói về chỗ làm ăn CỦA CHÍNH MÌNH ("quán cơm của mình", "homestay nhà tôi", "tiệm nail em", "chị bán bánh online")
//   và hỏi cách làm / kể chuyện khách, giá, đơn, lời lỗ → đây là câu xin tư vấn kinh doanh, không phải tìm quán, không phải chọn món.
//   Luật so trên chữ BỎ DẤU (các cụm dưới đây không trùng nghĩa khác), nên gõ có dấu hay không dấu đều như nhau.
const OB_PLACE = "(?:quan|tiem|shop|cua hang|homestay|khach san|nha nghi|villa|spa|salon|nha hang|xe|sap|gian hang|cua tiem)";
const OB_ME = "(?:minh|toi|tui|em|anh|chi|a|e|c|mk|tao|to|tớ)";
const OB_OWNER = new RegExp(
  `\\b${OB_PLACE}(?: (?!nao\\b|nay\\b|do\\b|kia\\b|gan\\b|o\\b)\\S+){0,3} (?:cua|nha) (?:${OB_ME}|me ${OB_ME}|ba ${OB_ME}|vo chong ${OB_ME}|gia dinh ${OB_ME})\\b` +
    `|\\b${OB_PLACE}(?: (?!nao\\b|nay\\b|do\\b|kia\\b|gan\\b|o\\b)\\S+){0,2} ${OB_ME}\\b` +
    `|\\b(?:${OB_ME}|me ${OB_ME}|me) (?:dang |moi |dinh |tinh |co |vua )?(?:mo|chay|ban|kinh doanh|buon ban|lam chu) ` +
    `|(?:^| )ban (?:banh|com|rau|hang|tra sua|quan ao|do an|my pham|ca phe|tra|hoa|trai cay)\\b|\\bban (?:\\S+ ){0,2}online\\b|\\b(?:shop|quan|tiem|homestay) (?:minh|toi|tui|em) ` +
    `|\\b(?:quan|shop|tiem|homestay|cua hang) (?:dang |hay |moi |van |cu )?(?:bi|lo)\\b|\\b(?:doanh thu|bien loi nhuan|chot don)\\b|\\b(?:chia|tinh|lap|len|phan bo) ngan sach\\b`,
);
const OB_TERM = /\b(khach|gia ban|dinh gia|tinh gia|bao gia|chinh gia|tang gia|tinh phi|phi giao|con loi|loi it|loi nhuan|khong lo|so lo|bi lo|doanh thu|khuyen mai|chot don|don hang|it don|let det|dat phong|dat ban|dat coc|phuc vu|chi phi|quang cao|ton hang|review|danh gia|nhan xet|tich diem|uu dai|marketing|thanh toan|ngan sach|san pham|dang anh|khai truong|trong phong|ban cham|e am|keo nguoi|keo khach|keo dan|hut khach|co loi|bi lo|\blo\b|khach nho)\b/;
const OB_ASK = /\b(lam sao|lam the nao|nen|tinh sao|sua|kieu gi|kieu nao|cach nao|the nao|ntn|sao de|sao cho|tu van|giup|co nen|y tuong|ke hoach|tu dau|chinh sao|xu ly|vang khach|e khach|it khach|trong phong|sao|muon tang|muon giam|can)\b/;
const OB_APP = /\b(ilomi|app(?! giao)|ung dung(?! giao)|trang doanh nghiep|ho so doanh nghiep|dang ky doanh nghiep|tai khoan|duyet|membership)\b/;
const OB_TOPIC: [BizTopic, RegExp][] = [
  ["review", /\b(che|review xau|phan hoi khach|danh gia|nhan xet|phuc vu cham|phan nan)\b/],
  ["price", /\b(dinh gia|tinh gia|bao gia|chinh gia|tang gia|gia ban|gia suat|tinh phi|phi giao|con loi|khong lo|so lo|loi it|bien loi nhuan|loi nhuan)\b/],
  ["money", /\b(trong ket|hut tien|ghi so no|cho no|dong tien|tien mat|thieu tien|chia loi nhuan|chia loi|gop von|tra tien sau|mua chiu|ban chiu|cong no|hoa don)\b/],
  ["policy", /\b(bao hanh|tu y giam|tu giam gia|phut chot|phut cuoi|doi tra|tra lai|hoan tien|toi tre|den tre|den muon|tre hen|huy lich|ky gui|thu ho|cod|thanh toan sau)\b/],
  ["grow", /\b(mo rong|chi nhanh|nhuong quyen|lam khong xue|qua tai)\b/],
  ["partner", /\b(bat tay|hop tac|ban cheo|kol|nha cung cap|doi thu|canh tranh|cong tac vien|hoa hong)\b/],
  ["product", /\b(ban e|mon e|khong mua gi|menu|thuc don|mat hang|ngung ban|ngung kinh doanh|doi mon|ban kem|gioi thieu them)\b/],
  ["staff", /\b(nhan vien|nguoi lam|tuyen nguoi|tuyen them|dang tuyen|sap ca|xep ca|chia ca|lich ca|doi ca|giu chan nhan vien)\b/],
  ["loyal", /\b(quay lai|giu khach|giu chan|tich diem|khach quen|khach nho)\b/],
  ["slow", /\b(vang|e khach|e am|trong phong|it nguoi dat|it khach|let det|ton hang|ban cham|ngay thuong trong)\b/],
  ["newcust", /\b(keo khach|keo nguoi|keo dan|hut khach|khach moi|quang cao|marketing|dang anh|them khach)\b/],
  ["offer", /\b(khuyen mai|chuong trinh|uu dai|giam gia|voucher)\b/],
];
/** Người kể đang hỏi / kể chuyện làm ăn của CHÍNH mình? Trả về chủ đề tư vấn nếu đọc ra (không đọc ra thì topic để trống). */
export function ownerBizAsk(text0: string): { topic?: BizTopic } | null {
  const text = offSenseMask(text0, "biz"); // 06/12: lib/viSense
  // (vế bị gạt đi — "đừng chỉ cách đăng ký doanh nghiệp iLomi nữa, mình cần…" — không tính)
  const n = ` ${normalizeVi(text.replace(/(^|[\s,;.])(đừng|khỏi|không cần|bỏ vụ|thôi khỏi|dung|khoi|khong can|bo vu)\s[^,;.]*?[,;.]/giu, "$1 "))} `;
  // (câu có chuyện SỨC KHOẺ — "từ ngày mở shop mình bỏ bữa, giờ đau bụng dữ dội kèm nôn" — thì sức khoẻ trước, không phải tư vấn bán hàng)
  //   (19/11: so CÓ DẤU khi người dùng gõ có dấu — "từ ĐÂU", "ĐÂU có bán online" không phải "đau")
  if (/\b(dau|sot|non|oi|kham|benh|thuoc|chong mat|kho tho|di ngoai|tieu chay|ngat|co giat)\b/.test(` ${normalizeVi(text.replace(/(^|[^\p{L}])đâu(?=[^\p{L}]|$)/giu, "$1 "))} `)) return null;
  if (!OB_OWNER.test(n) || !OB_TERM.test(n) || !OB_ASK.test(n) || OB_APP.test(n)) return null;
  for (const [tp, re] of OB_TOPIC) if (re.test(n)) return { topic: tp };
  return {};
}
/** 19/11: câu trước KỂ chuyện chỗ làm ăn của mình ("Quán phở của mình mới khai trương", "Mẹ mình bán bánh tại nhà…") — để hiểu câu
 *  hỏi nối cụt ở lượt sau ("Chuyện đó nên tích điểm hay ưu đãi lần sau?", "Họ hay hỏi gói ở dài ngày, nên báo giá sao?"). */
export function ownerBizStory(text: string): boolean {
  const n = ` ${normalizeVi(text)} `;
  return OB_OWNER.test(n) && !OB_APP.test(n);
}
export const isMoreIdeas = (text: string) =>
  VN(/^(thêm ý|ý khác|thêm|còn gì nữa|nữa|gợi ý thêm|thêm gợi ý|thêm nữa|còn ý nào)/).test(normalizeVi(text));
export const isThanks = (text: string) =>
  VN(/^(cảm ơn|cám ơn|thanks|thank|tks|ok|oke|okie|okay|hay quá|tuyệt|hay đó|được đó|good)\b/).test(normalizeVi(text)) && normalizeVi(text).split(" ").length <= 6;

/**
 * 25/11 — đang tư vấn kinh doanh mà gõ "gợi ý ưu đãi", "cho vài ý tưởng khuyến mãi" → xin Ý TƯỞNG ưu đãi cho chỗ của mình,
 * không phải đi tìm ưu đãi quanh đây (trước đây Lomi hỏi "anh đang ở khu vực nào").
 */
export function bizIdeaAsk(text: string): boolean {
  const n = ` ${normalizeVi(text)} `;
  return VN(/\b(gợi ý|ý tưởng|nghĩ giúp|nghĩ dùm|cho (vài|mấy|ít) ý|ý nào|làm|tạo|chạy|nên)\b/).test(n) && VN(/\b(ưu đãi|khuyến mãi|giảm giá|combo)\b/).test(n) && !VN(/\b(gần|quanh|ở đâu|chỗ nào|tìm|săn|nhận|lấy|đang có|quán nào|tiệm nào)\b/).test(n);
}

export function nounFor(type?: BusinessType, noun?: string) {
  return noun || (type ? TYPE_NOUN[type] : "chỗ kinh doanh");
}

// ── Chọn ý không trùng: ưu tiên ý chưa gợi ý (nhớ trên máy), hết thì xoay vòng lại ──
const SEEN_KEY = "lmld:biz-seen";
function loadSeen(): string[] {
  try {
    const a = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}
function saveSeen(a: string[]) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(-200)));
  } catch {
    /* bỏ qua */
  }
}
function takeFresh(pool: Idea[], n: number): Idea[] {
  const seen = loadSeen();
  let fresh = shuffle(pool.filter((x) => !seen.includes(x.id)));
  if (fresh.length < n) {
    // Đã gợi ý hết → quên các ý của nhóm này, bắt đầu vòng mới.
    const ids = new Set(pool.map((x) => x.id));
    const kept = seen.filter((s) => !ids.has(s));
    saveSeen(kept);
    fresh = [...fresh, ...shuffle(pool.filter((x) => !fresh.includes(x)))];
  }
  const out = fresh.slice(0, n);
  saveSeen([...loadSeen(), ...out.map((x) => x.id)]);
  return out;
}

export const TOPIC_LABEL: Record<BizTopic, string> = {
  offer: "Ý tưởng ưu đãi",
  slow: "Hút khách lúc vắng",
  newcust: "Tìm thêm khách mới",
  loyal: "Giữ chân khách quen",
  post: "Viết bài đăng giúp mình",
  review: "Đánh giá của khách",
  price: "Định giá, làm combo",
  opening: "Chuẩn bị khai trương",
  holiday: "Dịp lễ sắp tới",
  staff: "Tuyển người, sắp ca",
  money: "Tiền bạc, dòng tiền",
  partner: "Hợp tác, đối thủ",
  product: "Mặt hàng, menu",
  grow: "Mở rộng, chi nhánh",
  policy: "Đổi trả, cọc, lịch hẹn",
};
export const TOPIC_CHIPS = (Object.keys(TOPIC_LABEL) as BizTopic[]).map((k) => TOPIC_LABEL[k]);
/** Chip gợi ý sau mỗi câu trả lời: "Thêm ý khác" + 3 chủ đề khác. */
export function followUpChips(current: BizTopic): string[] {
  const others = shuffle((Object.keys(TOPIC_LABEL) as BizTopic[]).filter((k) => k !== current && k !== "offer")).slice(0, 2);
  const base = current === "offer" ? [] : [TOPIC_LABEL.offer];
  return ["Thêm ý khác", ...base, ...others.map((k) => TOPIC_LABEL[k])].slice(0, 4);
}

const fill = (s: string, n: string) => s.replace(VR(/\{n\}/g), n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const INTRO: Record<BizTopic, string[]> = {
  offer: [
    "Okie, Lomi gợi ý cho {n} của bạn vài ý ưu đãi nè 💡",
    "Để Lomi nghĩ giúp nha… Mấy ưu đãi này khá hợp với {n} đó 😊",
    "Có ngay đây! Vài kiểu ưu đãi nhiều nơi làm rất hiệu quả:",
  ],
  slow: [
    "Vắng khách thì ai làm kinh doanh cũng lo, nhưng có nhiều cách lấp chỗ trống lắm nè:",
    "Lúc vắng cũng là lúc để thử cái mới đó. Lomi gợi ý vài cách cho {n} nha:",
    "Đừng lo quá nha 😊 Thử mấy cách này xem:",
  ],
  newcust: [
    "Muốn nhiều người biết tới {n} hơn thì thử mấy cách này nè:",
    "Tìm khách mới không nhất thiết phải tốn nhiều tiền đâu. Lomi gợi ý nha:",
    "Vài cách để {n} được nhiều người biết tới hơn:",
  ],
  loyal: [
    "Giữ một khách quen dễ hơn tìm một khách mới nhiều lắm đó. Vài cách cho {n} nè:",
    "Khách quen là “tài sản” quý nhất của {n}. Lomi gợi ý nha:",
    "Để khách nhớ và quay lại {n}, bạn thử mấy cách này:",
  ],
  review: [
    "Đánh giá của khách ảnh hưởng nhiều tới khách mới lắm. Vài mẹo cho {n} nè:",
    "Chuyện đánh giá thì Lomi có mấy mẹo nhỏ nè:",
  ],
  price: ["Chuyện giá cả thì Lomi có vài gợi ý cho {n} nè:", "Định giá khéo một chút là khách dễ chọn hơn nhiều. Tham khảo nha:"],
  opening: [
    "Chúc mừng {n} sắp khai trương nha 🎉 Vài việc nên chuẩn bị nè:",
    "Khai trương là dịp tạo ấn tượng đầu tiên. Lomi gợi ý nha:",
  ],
  grow: ["Mở rộng {n} cho chắc thì Lomi gợi ý vầy nè:", "Muốn {n} lớn lên mà không đuối, tham khảo nha:"],
  policy: ["Mấy quy định nhỏ giúp {n} đỡ thiệt nè:", "Nói rõ từ đầu thì {n} đỡ mất lòng khách. Tham khảo nha:"],
  money: ["Chuyện tiền bạc của {n} thì mấy cách này giúp nắm chắc hơn nè:", "Tiền vô tiền ra rõ ràng thì {n} mới yên tâm mở rộng. Tham khảo nha:"],
  partner: ["Hợp tác đúng cách thì {n} đỡ tốn tiền quảng cáo nè:", "Mấy cách làm việc với đối tác / đối thủ cho {n}:"],
  product: ["Mặt hàng, menu của {n} thì Lomi gợi ý vầy nè:", "Bán đúng thứ khách cần thì {n} đỡ tồn hàng. Tham khảo nha:"],
  staff: ["Chuyện người làm của {n} thì Lomi có mấy cách nhiều chỗ áp dụng nè:", "Người làm ổn định thì {n} mới chạy êm. Tham khảo nha:"],
  holiday: ["Sắp tới có mấy dịp lễ nè, {n} tranh thủ được đó:", "Dịp lễ là cơ hội tốt để hút khách. Lomi gợi ý cho {n} nha:"],
  post: ["Lomi viết thử vài mẫu cho {n} nè, bạn sửa lại theo ý mình nha ✍️", "Đây là vài mẫu bài đăng cho {n}, bạn chỉnh tên món/giá cho đúng nha ✍️"],
};

const CLOSE: string[] = [
  "Bạn thấy ý nào hợp nhất? Muốn Lomi viết luôn bài đăng cho ý đó không?",
  "Cần thêm ý khác thì cứ bảo Lomi nha 😊",
  "Nếu kể thêm về {n} (khách chủ yếu là ai, lúc nào hay vắng…), Lomi gợi ý sát hơn được đó.",
  "Chúc {n} đông khách nha 💚 Cần gì cứ hỏi Lomi.",
];

// Mẫu bài đăng (giọng nói với KHÁCH) — {n} tên chỗ, {N} viết hoa đầu, {T} tên ưu đãi.
const POSTS: string[] = [
  "✨ Ưu đãi “{T}” tại {n} nhà mình!\nGhé {n} trong tuần này để nhận ưu đãi nha — có hạn thôi đó 💚",
  "Ai đang tìm một {n} dễ thương thì ghé tụi mình nha 🥰\nĐang có ưu đãi “{T}”.\nNhắn tin để giữ chỗ hoặc hỏi thêm nhé!",
  "📣 TIN VUI CHO KHÁCH QUEN\n{N} đang có ưu đãi “{T}”!\nCảm ơn mọi người đã luôn ủng hộ tụi mình 💛",
  "Hôm nay bạn đã tự thưởng cho mình chưa? ✨\n{N} đang có ưu đãi “{T}” — ghé chơi nha!\nHẹn gặp bạn 😊",
  "🎁 Ưu đãi có hạn: “{T}”\nTheo dõi {n} trên iLomi để không bỏ lỡ ưu đãi tiếp theo nha!",
];
const POST_SEEN = "lmld:biz-post-seen";

function writePosts(type: BusinessType | undefined, n: string): string {
  const offer = takeFresh(OFFERS[type ?? "other"], 1)[0];
  let seen: number[] = [];
  try {
    seen = JSON.parse(localStorage.getItem(POST_SEEN) || "[]");
  } catch {
    /* bỏ qua */
  }
  let idx = shuffle(POSTS.map((_, i) => i).filter((i) => !seen.includes(i)));
  if (idx.length < 2) {
    seen = [];
    idx = shuffle(POSTS.map((_, i) => i));
  }
  const two = idx.slice(0, 2);
  try {
    localStorage.setItem(POST_SEEN, JSON.stringify([...seen, ...two]));
  } catch {
    /* bỏ qua */
  }
  const body = two
    .map((i, k) =>
      `📝 Mẫu ${k + 1}:\n` +
      POSTS[i].replace(VR(/\{T\}/g), cap(offer.t)).replace(VR(/\{N\}/g), cap(n)).replace(VR(/\{n\}/g), n),
    )
    .join("\n\n");
  return `${body}\n\n🎯 Ưu đãi Lomi chọn cho mẫu: “${cap(offer.t)}” — ${offer.d} Bạn thay bằng ưu đãi thật của mình nha.\n\n💡 Mẹo: kèm 1–3 ảnh thật, sáng và rõ; ghi rõ thời hạn ưu đãi. Muốn đăng ưu đãi lên app: Hồ sơ → Doanh nghiệp → Ưu đãi (/ho-so?view=business).`;
}

const MORE_INTRO = [
  "Thêm vài ý nữa cho {n} nè 💡",
  "Còn mấy cách này nữa, bạn xem thử nha:",
  "Lomi nghĩ thêm được mấy ý nè:",
  "Okie, thêm ý mới cho bạn đây 😊",
];
// Nhớ câu mở/kết vừa dùng để lần sau không nói lại y chang.
let lastIntro = "";
let lastClose = "";
const pickNot = (arr: string[], prev: string) => {
  const rest = arr.filter((x) => x !== prev);
  return pick(rest.length ? rest : arr);
};

/** Soạn câu trả lời tư vấn cho 1 chủ đề. more = người dùng bấm/gõ "thêm ý khác". */
// (03/12 đợt 10) ý nào nói đúng chuyện người dùng hỏi ("bảo hành", "giảm giá", "trễ hẹn") thì đưa lên đầu — trước đây xáo ngẫu nhiên
//   nên hỏi "nên ghi bảo hành thế nào" có lúc chỉ nhận ba ý về đổi trả / công nợ.
function bigrams(t: string): Set<string> {
  const w = normalizeVi(t).split(/[^a-z0-9]+/).filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + 1 < w.length; i++) out.add(`${w[i]} ${w[i + 1]}`);
  return out;
}
const STOP2 = new Set(["thi nhan", "cho khach", "khach hang", "lam sao", "the nao", "co nen", "nhu the"]);
function askedFirst(ideas: Idea[], pool: Idea[], asked?: string): Idea[] {
  if (!asked) return ideas;
  const qb = [...bigrams(asked)].filter((b) => !STOP2.has(b));
  if (!qb.length) return ideas;
  const sc = (x: Idea) => { const ib = bigrams(`${x.t} ${x.d}`); return qb.filter((b) => ib.has(b)).length; };
  const best = [...pool].sort((a, b) => sc(b) - sc(a))[0];
  if (!best || sc(best) < 1 || ideas[0]?.id === best.id) return ideas;
  return [best, ...ideas.filter((x) => x.id !== best.id)].slice(0, ideas.length);
}

export function bizAnswer(ctx: BizCtx, topic: BizTopic, more = false, asked?: string): string {
  const n = nounFor(ctx.type, ctx.noun);
  lastIntro = pickNot(more && topic !== "post" ? MORE_INTRO : INTRO[topic], lastIntro);
  const out: string[] = [fill(lastIntro, n)];
  const dig = isDigitalBiz(ctx);
  if (topic === "post" && dig) {
    const two = shuffle(DIGITAL_POSTS).slice(0, 2);
    out.push(two.map((p, k) => `📝 Mẫu ${k + 1}:\n` + p.replace(VR(/\{N\}/g), cap(n)).replace(VR(/\{n\}/g), n)).join("\n\n"));
    out.push("💡 Mẹo: thay phần trong [ ] bằng điều app làm thật; kèm 1 ảnh chụp màn hình hoặc video ngắn quay màn hình.");
    return out.join("\n\n");
  }
  if (topic === "post") {
    out.push(writePosts(ctx.type, n));
    return out.join("\n\n");
  }
  if (topic === "holiday") {
    const hs = upcomingHolidays();
    for (const h of hs) out.push(`🎉 ${h.name}\n${shuffle(h.ideas).slice(0, 2).map((x) => `• ${x}`).join("\n")}`);
    out.push("💡 Mẹo: lên ý tưởng và đăng ưu đãi trước dịp lễ khoảng 1–2 tuần để khách kịp biết.");
  } else {
    const pool = dig ? DIGITAL[topic] : topic === "offer" ? OFFERS[ctx.type ?? "other"] : TIPS[topic];
    const ideas = askedFirst(takeFresh(pool, 3), pool, asked);
    out.push(ideas.map((x, i) => `${["①", "②", "③"][i]} ${x.t}\n${fill(x.d, n)}`).join("\n\n"));
    if (topic === "offer" && !dig)
      out.push(
        pick([
          "💡 Mẹo: mỗi lần chỉ nên chạy 1–2 ưu đãi, ghi rõ thời hạn để khách thấy cần tranh thủ.",
          "💡 Mẹo: đăng ưu đãi lên app (Hồ sơ → Doanh nghiệp → Ưu đãi) để người theo dõi nhận thông báo ngay.",
          "💡 Mẹo: tính thử chi phí trước khi giảm — ưu đãi hay là ưu đãi mà mình vẫn có lời.",
        ]),
      );
  }
  lastClose = pickNot(CLOSE, lastClose);
  out.push(fill(dig ? lastClose.replace("đông khách", "đông người dùng").replace("khách chủ yếu là ai, lúc nào hay vắng", "người dùng chủ yếu là ai, đang kẹt ở đâu") : lastClose, n));
  return out.join("\n\n");
}

/** Câu gửi Lomi AI nếu thành viên muốn hỏi sâu hơn. */
export function bizAiPrompt(ctx: BizCtx, topic: BizTopic): string {
  return `Tư vấn kỹ hơn giúp mình về "${TOPIC_LABEL[topic].toLowerCase()}" cho ${nounFor(ctx.type, ctx.noun)} của mình.`;
}

export function topicFromChip(text: string): BizTopic | undefined {
  const t = text.trim();
  return (Object.keys(TOPIC_LABEL) as BizTopic[]).find((k) => TOPIC_LABEL[k] === t);
}

// ── 21/10 (QA Q31/Q39): câu hỏi THỰC TẾ khi mở chỗ kinh doanh — vốn bao nhiêu, chọn ngày khai trương ──
// Không đưa con số chung (tuỳ khu vực, diện tích, quy mô — nói đại dễ làm người ta tính sai), chỉ các khoản cần tính + cách tự ước lượng.
// Ngày tốt xấu theo phong tục thì Lomi không xem — nói thật, gợi ý tiêu chí thực tế.
const COST_ASK = VN(/\b(bao nhiêu tiền|bao nhiêu vốn|vốn bao nhiêu|cần bao nhiêu|tốn bao nhiêu|mất bao nhiêu|chi phí|cần vốn|nhiêu vốn|bao nhiêu là đủ)\b/);
const DATE_ASK = VN(/\b(ngày nào|chọn ngày|ngày đẹp|ngày tốt|hôm nào|bữa nào|giờ đẹp|giờ tốt|xem ngày|tháng nào|cuối tuần|thứ bảy|chủ nhật|ngày thường)\b/);
export function bizPractical(text: string, ctx: BizCtx): string | null {
  const n = ` ${normStrict(text, BIZ)} `;
  const noun = nounFor(ctx.type, ctx.noun);
  // 21/10 (QA V2 Q11): nhà thuốc là ngành kinh doanh CÓ ĐIỀU KIỆN — nói điều kiện pháp lý trước (không phải tư vấn dùng thuốc).
  if (VN(/\b(nhà thuốc|tiệm thuốc|quầy thuốc|hiệu thuốc|thuốc tây)\b/).test(n) && VN(/\b(mở|kinh doanh|khai trương|chuẩn bị)\b/).test(n))
    return (
      "Mở nhà thuốc là **ngành kinh doanh có điều kiện**, nên phần pháp lý cần lo trước nha:\n" +
      "• Người phụ trách chuyên môn phải có **chứng chỉ hành nghề dược** đúng loại hình (nhà thuốc hay quầy thuốc có yêu cầu bằng cấp, kinh nghiệm khác nhau)\n" +
      "• Xin **Giấy chứng nhận đủ điều kiện kinh doanh dược** và đạt chuẩn **GPP** (Thực hành tốt cơ sở bán lẻ thuốc): diện tích, kho, nhiệt độ – độ ẩm, sổ sách / phần mềm quản lý thuốc\n" +
      "• Đăng ký hộ kinh doanh hoặc doanh nghiệp như các ngành khác\n" +
      "• Nhập thuốc từ nhà phân phối hợp pháp, có hoá đơn, chứng từ\n\n" +
      "Quy định cụ thể có thể thay đổi, nên trước khi thuê mặt bằng bạn hỏi **Sở Y tế** nơi định mở (hoặc một dược sĩ đang đứng nhà thuốc) cho chắc. Vốn, mặt bằng, nhân sự thì tính như các cửa hàng khác — muốn Lomi liệt kê các khoản vốn không?"
    );
  // 21/10 (QA V2 Q14): nhờ viết câu quảng cáo / slogan → viết luôn vài câu, không đưa mẫu bài đăng ưu đãi chung.
  if (VN(/\b(câu quảng cáo|slogan|câu khẩu hiệu|tagline|câu giới thiệu|câu chạy quảng cáo)\b/).test(n)) {
    const nail = VN(/\b(nail|làm móng|tiệm móng)\b/).test(n);
    const lines = nail
      ? ["“Đôi tay chỉn chu — tự tin trong từng cái chạm.”", "“Tinh tế từng đường cọ, nhẹ nhàng như chính bạn.”", "“Một bộ móng đẹp, một ngày thật ổn.”", "“Chăm chút từng chi tiết, để bạn chỉ việc toả sáng.”"]
      : [`“${noun.charAt(0).toUpperCase() + noun.slice(1)} — chăm chút từng chi tiết cho bạn.”`, "“Đơn giản, tử tế, đáng để quay lại.”", "“Chất lượng nói thay lời quảng cáo.”", "“Ghé một lần, nhớ thật lâu.”"];
    return `Vài câu theo hướng sang mà không sến nè ✍️\n\n${lines.map((x) => `• ${x}`).join("\n")}\n\nMẹo: câu ngắn, ít tính từ hoa mỹ, nói về cảm giác của khách — đọc lên tự nhiên như lời nói thường là ổn. Muốn Lomi viết theo tên tiệm hay phong cách riêng (tối giản, sang trọng, trẻ trung) thì nói thêm nha.`;
  }
  const opening = ctx.topic === "opening" || detectBizTopic(text) === "opening";
  if (COST_ASK.test(n) && (opening || VN(/\b(mở|khởi nghiệp|bắt đầu)\b/).test(n)))
    return (
      `Vốn mở ${noun} chênh nhau rất nhiều theo khu vực, diện tích và quy mô, nên Lomi không đưa một con số chung được — nói đại dễ làm bạn tính sai. Bạn ước tính theo các khoản này nha:\n` +
      "• Mặt bằng: tiền cọc (thường vài tháng) + tiền thuê tháng đầu\n" +
      "• Sửa chữa, trang trí, bàn ghế, bảng hiệu\n" +
      "• Máy móc, dụng cụ cần cho nghề\n" +
      "• Hàng / nguyên liệu nhập ban đầu\n" +
      "• Giấy phép kinh doanh và các giấy tờ theo ngành (vd an toàn thực phẩm nếu bán đồ ăn uống)\n" +
      "• Lương nhân viên tháng đầu, chi phí quảng bá khai trương\n" +
      "• Quỹ dự phòng đủ chi phí vận hành **3–6 tháng** — chỗ mới thường cần thời gian mới có lãi\n\n" +
      "Mẹo: hỏi 2–3 chủ chỗ cùng loại ở khu bạn định mở để biết giá thuê, giá nhập thực tế, rồi lập bảng dự trù trước khi xuống tiền."
    );
  // 19/11 (bộ 1.000 câu, nhóm kinh doanh): các việc CỤ THỂ chủ quán hay hỏi mà 9 chủ đề chung không trúng — trước đây Lomi hỏi lại
  //   "Chỗ của bạn kinh doanh gì nè?" dù người kể đã nói rõ ("chị bán bánh online mà khách hỏi rồi im luôn").
  const bn = ` ${normalizeVi(text)} `;
  if (/\b(chot don|chot sale)\b|\bkhach (cu |hay )?(hoi|ib|inbox|nhan tin)( \S+){0,6} (roi )?(im|mat hut|lan|bien mat|khong tra loi|seen|khong mua)\b|\bhoi (gia|sdt|dia chi)( \S+){0,4} (roi )?(im|mat hut|lan)\b/.test(bn))
    return (
      "Khách hỏi rồi im là chuyện rất thường gặp khi bán online, sửa được từ cách trả lời nha 💬\n" +
      "• **Trả lời nhanh, đủ trong một tin**: giá, size / vị, phí giao, thời gian nhận — khách khỏi phải hỏi thêm từng câu\n" +
      "• **Kết bằng một câu hỏi dễ trả lời** để khách quyết: “Bạn lấy hộp 6 hay hộp 12 ạ?”, “Mình giao chiều nay hay sáng mai?”\n" +
      "• Gửi **ảnh thật + vài nhận xét của khách cũ** để khách yên tâm\n" +
      "• Có lý do chốt sớm nhưng thật: mẻ bánh hôm nay còn ít, đặt trước 5h chiều giao trong ngày\n" +
      "• Khách im thì **nhắn lại đúng 1 lần** sau vài tiếng, nhẹ nhàng (“Mình giữ phần cho bạn tới tối nay nha”), không dồn ép\n" +
      "• Đặt sẵn tin nhắn mẫu cho các câu hay hỏi để trả lời nhanh mà không sót ý"
    );
  if (/\b(ma qr|qr code|quet ma|chuyen khoan|thanh toan (qr|online|khong tien mat)|may quet the|may pos|pos)\b/.test(bn) && /\b(nen|co nen|them|lam sao|loi|tien hon|tien loi)\b/.test(bn))
    return (
      "Thêm mã QR chuyển khoản thì nên làm nha, vừa rẻ vừa tiện cho khách 📲\n" +
      "• Dùng **QR tĩnh của tài khoản ngân hàng / ví** của quán, in to, dán ở quầy và trên bàn\n" +
      "• Nên dùng loại **có thông báo tiền về** (loa báo hoặc app ngân hàng) để nhân viên khỏi phải hỏi “chuyển chưa”\n" +
      "• Ghi rõ **tên chủ tài khoản** cạnh mã để khách yên tâm; kiểm tra mã định kỳ, đề phòng bị dán đè mã giả\n" +
      "• Vẫn giữ tiền mặt (và máy quẹt thẻ nếu khách du lịch hay dùng) — QR là thêm lựa chọn, không thay hết\n" +
      "Máy quẹt thẻ hay lỗi thì báo bên cung cấp máy kiểm tra đường truyền / đổi máy, trong lúc đó QR là phương án dự phòng tốt."
    );
  if (/\b(dat coc|coc truoc|tien coc|chinh sach coc|huy (dat ban|ban|phong|lich|don)|huy sat gio|bom (hang|don|ban|lich)|khach (bung|huy|khong den))\b/.test(bn))
    return (
      "Chính sách đặt cọc gọn mà khách vẫn thấy dễ chịu, bạn tham khảo khung này nha 📝\n" +
      "• **Chỉ cọc khi đáng**: nhóm đông, giờ cao điểm, ngày lễ, đặt món / phòng riêng — bàn lẻ ngày thường thì khỏi cọc để khách không ngại\n" +
      "• **Mức cọc vừa phải** (một phần nhỏ của hoá đơn dự kiến), trừ thẳng vào hoá đơn khi khách tới\n" +
      "• **Mốc huỷ rõ ràng**: huỷ trước mốc (vd trước 1 ngày) hoàn cọc hoặc dời lịch; huỷ sát giờ / không tới thì giữ cọc\n" +
      "• Ghi chính sách **ngắn gọn ngay lúc nhận đặt** và nhắn xác nhận lại (giờ, số người, tiền cọc, mốc huỷ)\n" +
      "• **Nhắn nhắc** vài tiếng trước giờ hẹn — cách này giảm huỷ sát giờ rất nhiều mà không mất lòng khách\n" +
      "Mẫu câu: “Bàn từ 8 người quán xin cọc trước, trừ vào hoá đơn. Báo huỷ trước 1 ngày quán hoàn cọc đầy đủ ạ.”"
    );
  if (/\b(giam chi phi|cat giam chi phi|tiet kiem chi phi|cat chi phi|bot chi phi|chi phi (cao|tang|nang))\b/.test(bn))
    return (
      `Giảm chi phí mà vẫn giữ chất lượng cho ${noun} thì làm theo thứ tự này nha 📉\n` +
      "• **Ghi lại hết các khoản chi 1 tháng** (nguyên liệu / hàng, mặt bằng, điện nước, nhân sự, hao hụt, quảng cáo) — thấy khoản nào lớn nhất thì xử lý nó trước\n" +
      "• **Hao hụt**: nhập vừa đủ theo ngày bán chạy / bán chậm, món ế lâu thì bỏ bớt khỏi menu\n" +
      "• **Nhà cung cấp**: hỏi giá 2–3 nơi, gom đơn nhập để được giá tốt hơn\n" +
      "• **Ca làm** theo giờ đông / vắng thực tế thay vì cố định cả ngày\n" +
      "• **Điện nước**: tắt thiết bị giờ vắng, bảo trì máy để đỡ hao\n" +
      "• **Đừng cắt** đúng thứ khách cảm nhận rõ nhất (chất lượng món, sạch sẽ, thái độ phục vụ) — cắt chỗ đó là mất khách\n" +
      "Lo lỗ đến mất ngủ thì nhớ nghỉ ngơi nữa nha, đầu óc tỉnh mới tính toán sáng suốt được 🤍"
    );
  if (/\b(ngai|so|mac co|khong thich|khong dam) (quay|len hinh|lo mat|xuat hien|quay mat|livestream|len video|chup)\b|\b(khong (muon|dam) )?lo mat\b.*\b(video|clip|tiktok|livestream)\b/.test(bn))
    return (
      "Ngại lộ mặt thì vẫn làm video bán hàng tốt được nha 🎬\n" +
      "• **Quay tay và sản phẩm**: nhào bột, rót kem, cắt bánh, đóng hộp — kiểu video này người xem rất thích\n" +
      "• **Lồng tiếng hoặc chỉ để chữ + nhạc**, không cần nói trước máy\n" +
      "• Quay **trước – sau**: nguyên liệu → thành phẩm, hộp bánh mở ra\n" +
      "• Đăng **ảnh thật và lời khen của khách** (xin phép trước) — đáng tin không kém video có mặt người\n" +
      "• Quen dần rồi thì có thể thử lộ một chút (giọng nói, góc nghiêng) nếu thấy thoải mái, không cần ép mình"
    );
  // (05/12: "bảo quản hành phi sao cho LÂU bị ỉu" — "cho lâu" ≠ "chờ lâu"; chỉ nhận "chờ lâu" khi có khách / món đi kèm)
  if (/\b(phuc vu cham|ra mon cham|len mon cham|(khach|phai|ngoi|de khach|bat khach|roi) cho lau|doi lau|khach phai cho|nhieu nguoi bo di|khach bo di)\b/.test(bn))
    return (
      "Khách chê phục vụ chậm thì sửa quy trình theo thứ tự này nha ⏱️\n" +
      "• **Đo thật**: ghi vài ngày xem chậm ở khâu nào — nhận order, pha chế / nấu, hay mang ra / tính tiền\n" +
      "• **Giờ cao điểm**: chuẩn bị sẵn nguyên liệu, ly, topping trước giờ đông; thêm người đúng khung giờ đó\n" +
      "• **Menu gọn**: món làm lâu mà ít người gọi thì bớt hoặc làm sẵn một phần\n" +
      "• **Phân việc rõ**: ai nhận order, ai pha, ai mang ra — tránh một người ôm hết\n" +
      "• Đông quá thì **báo trước thời gian chờ** và mời ly nước lọc — khách dễ thông cảm hơn nhiều\n" +
      "• Trả lời lời chê một cách lịch sự, nói rõ quán đã sửa gì — khách cũ hay quay lại kiểm tra"
    );
  if (/\b(quang cao|chay ads|chay quang cao|ads)\b.*\b(ton tien|het tien|khong ra don|it don|let det|khong hieu qua|khong co don)\b|\b(ton tien|het tien)\b.*\b(quang cao|ads)\b/.test(bn))
    return (
      "Chạy quảng cáo tốn tiền mà ít đơn thì đừng đổ thêm tiền vội — sửa từ gốc trước nha 🔧\n" +
      "• **Trang bán hàng trước**: ảnh thật, giá rõ, cách đặt dễ, có nhận xét của khách — quảng cáo hay mà trang sơ sài thì khách vào rồi bỏ đi\n" +
      "• **Trả lời tin nhắn nhanh và chốt gọn** — nhiều đơn rơi ở khâu này chứ không phải do quảng cáo\n" +
      "• **Thu hẹp đối tượng**: đúng khu vực giao được, đúng nhóm người hay mua\n" +
      "• **Thử nhỏ**: chạy 2–3 mẫu quảng cáo với ngân sách thấp vài ngày, giữ mẫu ra tin nhắn / đơn nhiều nhất, tắt mẫu kém\n" +
      "• Xem lại **giá và ưu đãi** so với chỗ khác — nhiều khi khách quan tâm nhưng chưa thấy lý do mua ngay\n" +
      "Bạn cũng có thể đăng ưu đãi trên iLomi để khách quanh Đà Lạt thấy, không tốn tiền quảng cáo."
    );
  if (/\b(hop tac|lien ket|bat tay|ket hop)\b.*\b(homestay|khach san|quan|tiem|cua hang|shop|tour|spa)\b/.test(bn) && /\b(lam sao|the nao|nen|cach|co loi|hai ben|ca hai)\b/.test(bn))
    return (
      "Hợp tác hai bên cùng có lợi thì làm đơn giản thế này nha 🤝\n" +
      "• **Giới thiệu chéo**: homestay đặt vài sản phẩm / tờ giới thiệu của bạn ở sảnh, bạn giới thiệu homestay cho khách hỏi chỗ ở\n" +
      "• **Mã ưu đãi riêng**: khách của homestay được giảm khi mua ở chỗ bạn — nhờ mã riêng mà đếm được bao nhiêu khách từ bên kia sang\n" +
      "• **Quà chào mừng**: homestay tặng khách món nhỏ của bạn (bạn bán giá sỉ), vừa quảng bá vừa có doanh thu\n" +
      "• **Thoả thuận rõ** từ đầu: ai lo gì, hoa hồng / chiết khấu bao nhiêu, thử 1–2 tháng rồi cùng xem số liệu\n" +
      "Bạn tìm homestay quanh khu ở mục Khám phá của iLomi rồi nhắn tin làm quen được nha."
    );
  if (/\b(chia|tinh|lap|len|phan bo) ngan sach\b/.test(bn) && /\b(quang cao|khai truong|su kien|marketing|quang ba)\b/.test(bn))
    return (
      "Chia ngân sách quảng bá cho dịp khai trương, bạn chia theo 3 chặng này cho dễ kiểm soát nha 💰\n" +
      "• **Trước khai trương (khoảng 1–2 tuần)** — phần lớn ngân sách: đăng bài đếm ngược, quảng cáo nhắm đúng khu quanh quán, tờ rơi / băng rôn gần quán\n" +
      "• **Ngày khai trương**: quà / ưu đãi cho khách đầu tiên, trang trí, một hoạt động vui để khách chụp ảnh đăng lên (tiết mục như xem bói vui thì tính vào khoản này)\n" +
      "• **Sau khai trương (2–4 tuần)**: giữ một phần để nhắc lại, chăm khách vừa tới — ưu đãi lần sau, xin đánh giá\n" +
      "• Luôn để **một khoản dự phòng nhỏ** cho việc phát sinh\n" +
      "Tỉ lệ cụ thể tuỳ quy mô quán, nên ghi lại kênh nào mang khách tới nhiều nhất để lần sau dồn tiền vào kênh đó. Đăng ưu đãi khai trương lên iLomi cũng giúp khách quanh khu thấy mà không tốn phí."
    );
  if (DATE_ASK.test(n) && (opening || VN(/\b(khai trương|mở cửa|mở hàng)\b/).test(n)))
    return (
      "Chọn ngày khai trương thì Lomi gợi ý theo hướng thực tế nha:\n" +
      "• Chọn ngày đã chuẩn bị xong hết: giấy tờ, hàng hoá, nhân viên đã chạy thử\n" +
      "• Cuối tuần (thứ 6 – Chủ nhật) hoặc gần đợt lương thường nhiều người rảnh, dễ ghé hơn\n" +
      "• Tránh ngày dễ mưa to hoặc trùng dịp mọi người bận việc khác\n" +
      "• Muốn xem ngày theo phong tục (ngày hoàng đạo, hợp tuổi) thì hỏi người rành hoặc xem lịch vạn niên — phần này Lomi không xem được\n\n" +
      "Chốt ngày xong thì đăng bài đếm ngược 3–5 ngày trước để khách biết mà ghé nha."
    );
  return null;
}

// ── 21/10 (QA Q37): chọn màu logo — gợi ý theo cảm giác màu thường gợi ra, kèm màu người dùng vừa nói thích (nếu có) ──
const LOGO_ASK = VN(/\b(logo|nhận diện thương hiệu|màu thương hiệu|màu chủ đạo|bảng hiệu)\b.*\b(màu (gì|nào|sao)|chọn màu|phối màu|màu nào)\b|\b(màu (gì|nào)|chọn màu|phối màu)\b.*\b(logo|thương hiệu|bảng hiệu)\b/);
const COLOR_NOTE: [RegExp, string][] = [
  [VN(/\bxanh (dương|biển|navy)\b/), "Xanh dương gợi cảm giác tin cậy, chuyên nghiệp — hợp dịch vụ, công nghệ, tài chính."],
  [VN(/\bxanh (lá|lục|mint|rêu)\b/), "Xanh lá gợi tự nhiên, tươi mát, sức khoẻ — hợp đồ ăn sạch, spa, cây cảnh."],
  [VN(/\bxanh\b/), "Bạn thích màu xanh thì cứ lấy xanh làm màu chính nha — xanh dương cho cảm giác tin cậy, chuyên nghiệp; xanh lá cho cảm giác tươi mát, tự nhiên."],
  [VN(/\b(đỏ|cam)\b/), "Đỏ / cam nổi bật, năng động, gợi cảm giác thèm ăn — hợp quán ăn, đồ uống, cửa hàng bán lẻ."],
  [VN(/\b(vàng)\b/), "Vàng vui tươi, dễ thấy từ xa — nhưng nên đi kèm một màu đậm để chữ dễ đọc."],
  [VN(/\b(đen|trắng|xám)\b/), "Đen / trắng / xám cho cảm giác sang, tối giản — hợp thời trang, studio, quán phong cách."],
  [VN(/\b(hồng|tím)\b/), "Hồng / tím mềm mại, sáng tạo — hợp nail, mỹ phẩm, tiệm bánh, quà tặng."],
];
export function logoColorText(text: string, prevUser = ""): string | null {
  const n = ` ${normStrict(text, BIZ)} `;
  if (!LOGO_ASK.test(n)) return null;
  const liked = ` ${normStrict(`${text} ${prevUser}`, BIZ)} `;
  const note = COLOR_NOTE.find(([re]) => re.test(liked))?.[1];
  return (
    "Chọn màu logo thì Lomi gợi ý vầy nha 🎨\n" +
    (note ? `• ${note}\n` : "") +
    "• Chọn màu theo **cảm giác muốn khách nhớ tới**: tin cậy (xanh dương), tươi mát (xanh lá), năng động / ngon miệng (đỏ, cam), sang trọng (đen, vàng đồng), dịu dàng (hồng, pastel)\n" +
    "• Tối đa **2–3 màu**: một màu chính, một màu phụ, một màu nhấn\n" +
    "• Thử in logo **trắng đen** và thu nhỏ cỡ icon — vẫn rõ là ổn\n" +
    "• Nhìn qua logo các chỗ cùng ngành quanh bạn để chọn màu khác biệt, dễ nhận ra\n\n" +
    "Bạn kinh doanh gì để Lomi gợi ý màu sát hơn nè?"
  );
}
