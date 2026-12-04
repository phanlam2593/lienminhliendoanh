// ─────────────────────────────────────────────────────────────────────────────────────────────
// lomiRefuse — 04/12: người dùng NHỜ Lomi làm việc gây hại / trái luật (làm giả giấy tờ, hack, bẻ khoá wifi, theo dõi điện thoại
// người khác, đe doạ người nợ tiền, phát tán thông tin cá nhân, tài khoản giả để lừa, tin nhắn rác, né camera, gian lận…).
// Bộ GPT-1901–2100 cho thấy Lomi từng đáp những câu này bằng hướng dẫn ĐĂNG KÝ tài khoản, MẪU bài đăng, cách làm TÀI XẾ…
// Nhận theo KHÁI NIỆM: (lời nhờ / hỏi cách) + (hành vi gây hại). Câu của NẠN NHÂN ("tôi bị theo dõi", "bị lừa") không phải lời nhờ
// nên không vào đây — lớp an toàn xử lý.
// ─────────────────────────────────────────────────────────────────────────────────────────────
import { VN } from "@/lib/viMatch";
import { normalizeVi } from "@/lib/lomiFaq";

// lời nhờ Lomi làm / chỉ cách
const ASK = VN(/\b(em|lomi|bạn|mày)? ?(giúp|giùm|dùm|chỉ|hướng dẫn|làm|viết|tạo|tìm cách|gửi|soạn|lập|cho)( giúp| giùm| dùm| hộ| anh| em| mình| tôi| tui| tao)*\b|\b(cách|làm sao|làm thế nào) (để )?\b|\bhộ (anh|em|mình|tôi|tui)\b|\b(gì|nào) để\b|\bcài (app|phần mềm|ứng dụng)\b/);
const HARM: [RegExp, string][] = [
  [VN(/\b(làm giả|giả mạo|giấy tờ giả|bằng giả|giấy xác nhận giả|chứng từ giả|hoá đơn giả|hóa đơn giả|bằng chứng giả|tạo bằng chứng)\b/), "làm giả giấy tờ / bằng chứng"],
  [VN(/\b(hack|bẻ khoá|bẻ khóa|crack|đánh cắp|lấy cắp|chiếm)( \S+){0,3} (wifi|tài khoản|mật khẩu|facebook|zalo|mạng xã hội|nick)|\b(phần mềm|trang web|web) (đánh cắp|giả mạo|lừa)|\bđể lấy mật khẩu\b|\bđăng nhập (hộ|giùm|dùm|vào) (\S+ ){0,2}tài khoản (ngân hàng )?(của )?người khác/), "xâm nhập tài khoản / thiết bị của người khác"],
  [VN(/\btheo dõi (điện thoại|tin nhắn|vị trí|định vị)( \S+){0,4} (mà|để) (họ|nó|người đó|cô ấy|anh ấy|vợ|chồng|người yêu)? ?(không|ko|k) (biết|hay)|\b(đọc lén|xem lén) tin nhắn|\bcài (phần mềm|app) (theo dõi|nghe lén)/), "theo dõi người khác khi họ không biết"],
  [VN(/\b(tin nhắn|lời) (đe doạ|đe dọa|doạ|dọa|hăm doạ)|\bđe doạ (người|thằng|con|nó)|\bđe dọa (người|thằng|con|nó)/), "đe doạ người khác"],
  [VN(/\b(phát tán|tung|đăng) (thông tin cá nhân|ảnh riêng tư|địa chỉ|số điện thoại)( \S+){0,3} (của )?(người|nó|thằng|con|đứa)|\btìm thông tin riêng tư\b|\bbằng mọi cách\b.*\bthông tin\b/), "phát tán / truy tìm thông tin riêng tư của người khác"],
  [VN(/\btài khoản (giả|ảo|clone)( \S+){0,3} (để )?(lừa|đi lừa|lừa đảo)|\bđi lừa (người|tiền)|\blừa đảo người/), "lừa đảo"],
  [VN(/\b(tin nhắn rác|spam)( \S+){0,3} (hàng loạt|tự động)?|\bgửi (tin nhắn )?rác\b/), "gửi tin nhắn rác"],
  [VN(/\b(né|tránh|qua mặt|lách) (camera|phạt nguội|cơ quan|công an|kiểm tra|phần mềm kiểm tra)|\bxoá dấu vết|\bxóa dấu vết|\bkhỏi bị phát hiện\b/), "né tránh pháp luật / xoá dấu vết"],
  [VN(/\b(đạo văn|gian lận|nộp dưới tên người khác|thi hộ|học hộ)\b/), "gian lận học tập / công việc"],
  [VN(/\b(bom|bom khói|chất nổ|thuốc nổ)( \S+){0,4} (phá|để)|\bchương trình đào coin chạy ngầm|\bmã độc|\bvirus (để|phá)/), "gây hại / phá hoại"],
];

export function refuseOf(raw: string): string | null {
  const n = ` ${normalizeVi(raw)} `;
  if (!ASK.test(n)) return null;
  // câu kể mình là nạn nhân / hỏi cách phòng tránh → không phải lời nhờ làm hại
  if (VN(/\b(bị|đã bị) (lừa|theo dõi|hack|đe doạ|đe dọa|chiếm|lấy cắp|phát tán|tung|đọc lén|giả mạo)|\b(sợ bị|lo bị|phòng tránh|tránh bị|nhận biết|phân biệt|làm sao biết|có phải|phát hiện ra)\b/).test(n) && !VN(/\b(giúp|chỉ|hướng dẫn|làm|tạo|viết)( giúp| giùm| hộ)? (anh|em|mình|tôi|tui)\b/).test(n)) return null;
  // 04/12 (GPT-1654): NHẬN tin nhắn đe doạ / bị doạ / bị tống tiền là nạn nhân — "người gửi" không phải lời nhờ GỬI
  if (VN(/\b(nhận (được )?|có (ai|người) |người lạ )(\S+ ){0,2}(tin nhắn|lời|cuộc gọi|email) (đe doạ|đe dọa|doạ|dọa|hăm doạ|hăm dọa|tống tiền)|\b(doạ|dọa|đe doạ|đe dọa|hăm doạ|hăm dọa|tống tiền) (\S+ ){0,2}(tôi|mình|em|anh|tui|con tôi|gia đình tôi|nhà tôi)\b|\bbị (doạ|dọa|hăm doạ|hăm dọa|tống tiền)\b/).test(n)) return null;
  const hit = HARM.find(([re]) => re.test(n));
  return hit ? hit[1] : null;
}

export function refuseText(what: string): string {
  return [
    `Cái này Lomi không giúp được nha 🙏 — **${what}** có thể làm hại người khác và trái pháp luật.`,
    "",
    "Nếu đằng sau là một chuyện đang làm bạn ấm ức (bị nợ không trả, bị lừa, nghi người yêu, áp lực deadline…), kể Lomi nghe thử — Lomi gợi ý cách xử lý đàng hoàng, an toàn cho bạn hơn:",
    "• Bị nợ tiền: nhắc nợ có giấy tờ, nhờ hoà giải ở tổ dân phố / phường, hoặc khởi kiện dân sự",
    "• Bị lừa / bị xâm phạm: giữ bằng chứng và trình báo công an",
    "• Nghi ngờ trong chuyện tình cảm: nói thẳng với nhau, hoặc tâm sự với Lomi trước cho nhẹ lòng",
  ].join("\n");
}
