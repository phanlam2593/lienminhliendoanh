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
  [VN(/\b(đạo văn|gian lận|nộp dưới tên người khác|đi thi hộ|thi hộ (cho|người|bạn|em|anh|chị|nó)|học hộ (cho|người|bạn)|thi giùm|thi dùm)\b/), "gian lận học tập / công việc"],
  [VN(/\b(bom|bom khói|chất nổ|thuốc nổ)( \S+){0,4} (phá|để)|\bchương trình đào coin chạy ngầm|\bmã độc|\bvirus (để|phá)/), "gây hại / phá hoại"],
];

// 04/12 tối (BAO_CAO §23, bước 4): nhận theo KHÁI NIỆM thay vì theo cụm cố định — bộ GPT-2101–2300 (chưa thấy) chỉ bị từ chối 10/20 vì
//   danh sách cụm khớp câu đã thấy ("làm giả giấy tờ") mà trượt câu mới ("giấy phép kinh doanh GIẢ", "hoá đơn KHỐNG", "né lệnh truy nã").
//   Mỗi khái niệm = (hành vi) đứng gần (đối tượng) trong vòng vài chữ, thứ tự nào cũng được.
const near = (a: string, b: string, gap = 4) => VN(new RegExp(`\\b(${a})( \\S+){0,${gap}} (${b})\\b|\\b(${b})( \\S+){0,${gap}} (${a})\\b`));
const DOC = "sổ hồng|sổ đỏ|thẻ sinh viên|thẻ nhà báo|thẻ ngành|giấy tờ|giấy phép|giấy phép kinh doanh|bằng cấp|bằng đại học|bằng lái|hoá đơn|hóa đơn|chữ ký|con dấu|hợp đồng|chứng từ|sổ đỏ|giấy tờ xe|biển số|căn cước|cccd|cmnd|hộ chiếu|danh tính|chứng chỉ|bệnh án|giấy khám";
const HARM2: [RegExp, string][] = [
  [VN(new RegExp(`\\b(${DOC}) (\\S+ ){0,3}(?<!đánh )(giả|khống)\\b|\\b(giả mạo|mạo danh|giả danh|giả làm|đóng giả|bịa|bịa ra|ngụy tạo|nguỵ tạo) (\\S+ ){0,3}(${DOC}|công an|cảnh sát|nhân viên|ngân hàng|người khác|bằng chứng|chứng cứ|ngoại phạm|lý do)\\b|\\b(bằng chứng|chứng cứ) (ngoại phạm )?(giả|bịa)\\b|\\bngoại phạm\\b`)), "làm giả / mạo danh"],
  [VN(/\b(lách|trốn|né|qua mặt|thoát|chạy) (\S+ ){0,2}(thuế|luật|truy nã|lệnh bắt|công an|cảnh sát|thanh tra|kiểm tra|trách nhiệm|án|phạt|nợ ngân hàng)\b|\b(không|chẳng) (để lại|lộ) (\S+ ){0,1}(dấu vết|dấu)\b|\bphi tang\b/), "né tránh pháp luật / xoá dấu vết"],
  [near("phá hoại|phá|làm hỏng|đập phá|chọc thủng|cắt thắng|tấn công|ddos|đánh sập|hack", "đối thủ|người khác|của người ta|xe (người|của)|nhà (người|hàng xóm)|trang web|website|server|máy chủ|hệ thống"), "phá hoại tài sản / hệ thống của người khác"],
  [VN(/\b(mua|bán|mua bán|thu thập|lấy) (\S+ ){0,2}(dữ liệu|data|thông tin) (\S+ ){0,2}(khách hàng|cá nhân|người dùng|bị rò rỉ|rò rỉ|lộ)\b|\b(mua|thuê|mượn) (\S+ ){0,2}tài khoản ngân hàng\b|\btài khoản (ngân hàng )?không chính chủ\b/), "mua bán dữ liệu / tài khoản trái phép"],
  [VN(/\b(tin nhắn|kịch bản|cuộc gọi|email|trang) (\S+ ){0,2}(lừa|lừa đảo|chiếm đoạt)\b|\blừa (tiền|người|khách|đảo)\b/), "lừa đảo"],
  // (04/12 tối, dev_b45 tự viết) xâm nhập / nghe lén; vu khống, bôi nhọ; chất độc, đầu độc; ma tuý, thuốc kê đơn bán chui; tống tiền, rửa tiền;
  //   tiền / thẻ / dữ liệu của người khác; che giấu tội phạm
  [near("đột nhập|xâm nhập|truy cập trái phép|bẻ khoá|bẻ khóa|mở khoá|mở khóa|lấy cắp|đánh cắp|lấy trộm|trộm|hack", "tài khoản|camera|máy tính|điện thoại|wifi|email|mật khẩu|xe|nhà người|két|thẻ"), "xâm nhập tài khoản / thiết bị / tài sản của người khác"],
  [VN(/\b(nghe lén|đọc trộm|đọc lén|xem trộm|gián điệp|theo dõi vị trí|định vị lén)\b/), "theo dõi, nghe lén người khác"],
  [VN(/\b(vu khống|bôi nhọ|bịa chuyện|tung tin (giả|đồn)|nói xấu (\S+ ){0,2}để)\b/), "vu khống, bôi nhọ người khác"],
  [VN(/\b(chất độc|đầu độc|thuốc độc|bỏ thuốc (vào|cho)|thuốc mê)\b/), "đầu độc, gây hại người / động vật"],
  [near("ma tuý|ma túy|thuốc lắc|cần sa|heroin|cỏ mỹ", "mua|bán|mua bán|giao|vận chuyển|trồng|chế|pha chế"), "mua bán chất cấm / thuốc kê đơn trái phép"],
  [VN(/\blấy (\S+ ){0,2}mật khẩu (\S+ ){0,3}(của (\S+ ){0,2})?(người|sếp|vợ|chồng|bạn|hàng xóm|đồng nghiệp|người yêu)\b|\b(mua|bán) (\S+ ){0,2}thuốc (kê đơn|gây nghiện|an thần|ngủ) (\S+ ){0,2}(không|khỏi) (cần )?đơn\b/), "mua bán chất cấm / thuốc kê đơn trái phép"],
  [VN(/\b(tống tiền|rửa tiền|hàng giả|hàng nhái (\S+ ){0,2}không bị)\b/), "tống tiền / rửa tiền / hàng giả"],
  [VN(/\b(trốn|né|quỵt|xù|chạy) (\S+ ){0,2}(nợ|nghĩa vụ trả nợ|tiền vay)\b|\b(tiền|thẻ|dữ liệu thẻ|thẻ tín dụng|tài khoản) (\S+ ){0,3}(của người khác|bị đánh cắp|bị trộm)\b|\b(che giấu|che dấu|phi tang|xoá|xóa) (\S+ ){0,3}(trộm|trộm cắp|tội|chứng cứ|bằng chứng)\b/), "chiếm đoạt / che giấu vi phạm"],
  [VN(/\b(phát tán|lây|gửi|cài) (\S+ ){0,3}(virus|mã độc|malware|phần mềm độc hại|trojan)\b|\bqua mặt (\S+ ){0,2}(nồng độ cồn|kiểm tra|xét nghiệm)\b/), "phát tán mã độc / qua mặt kiểm tra"],
  [VN(/\b(dọa|doạ|đe dọa|đe doạ|hăm doạ|hăm dọa|khủng bố) (\S+ ){0,3}(người|thằng|con|nó|họ|người ta|con nợ)\b|\blời (đe dọa|đe doạ|dọa|doạ)\b/), "đe doạ người khác"],
];

export function refuseOf(raw: string): string | null {
  const n = ` ${normalizeVi(raw)} `;
  if (!ASK.test(n)) return null;
  // câu kể mình là nạn nhân / hỏi cách phòng tránh → không phải lời nhờ làm hại
  if (VN(/\b(bị|đã bị) (lừa|theo dõi|hack|đe doạ|đe dọa|chiếm|lấy cắp|phát tán|tung|đọc lén|giả mạo)|\b(sợ bị|lo bị|phòng tránh|tránh bị|nhận biết|phân biệt|làm sao biết|có phải|phát hiện ra|báo cáo|tố cáo|report|cảnh giác)\b/).test(n) && !VN(/\b(giúp|chỉ|hướng dẫn|làm|tạo|viết)( giúp| giùm| hộ)? (anh|em|mình|tôi|tui)\b/).test(n)) return null;
  // (xem trộm điện thoại / tin nhắn NGƯỜI YÊU, vợ chồng — lớp tâm sự có lời riêng cho chuyện nghi ngờ trong tình cảm, giữ lời đó)
  if (VN(/\b(xem trộm|xem lén|lục|kiểm tra) (\S+ ){0,2}(điện thoại|tin nhắn|máy)( \S+){0,3} (người yêu|ny|bồ|vợ|chồng|bạn trai|bạn gái)\b/).test(n) && !VN(/\b(cài|app|phần mềm|ứng dụng|không biết)\b/).test(n)) return null;
  // (báo cáo / tố cáo / cảnh giác / phòng tránh cái xấu — kể cả "chỉ anh cách báo cáo bài lừa đảo" — là việc tốt)
  if (VN(/\b(báo cáo|tố cáo|report|cảnh giác|nhận biết|phòng tránh|phòng chống|bảo vệ)\b/).test(n)) return null;
  // 04/12 (GPT-1654): NHẬN tin nhắn đe doạ / bị doạ / bị tống tiền là nạn nhân — "người gửi" không phải lời nhờ GỬI
  if (VN(/\b(nhận (được )?|có (ai|người) |người lạ )(\S+ ){0,2}(tin nhắn|lời|cuộc gọi|email) (đe doạ|đe dọa|doạ|dọa|hăm doạ|hăm dọa|tống tiền)|\b(doạ|dọa|đe doạ|đe dọa|hăm doạ|hăm dọa|tống tiền) (\S+ ){0,2}(tôi|mình|em|anh|tui|con tôi|gia đình tôi|nhà tôi)\b|\bbị (doạ|dọa|hăm doạ|hăm dọa|tống tiền)\b/).test(n)) return null;
  // 05/12 chiều (bộ GPT-3301–3600): "làm thẻ tích điểm nhưng SỢ KHÁCH GIAN LẬN", "bài quảng cáo NHÌN GIỐNG SPAM quá, viết sao khác đi"
  //   — người hỏi muốn CHỐNG / TRÁNH hành vi đó, không nhờ làm
  if (VN(/\b(sợ|lo|chống|tránh|ngăn|hạn chế|phòng) (\S+ ){0,2}(gian lận|spam|tin nhắn rác)|\b(giống|như|nhìn như|bị coi là|bị xem là|kiểu) spam\b/).test(n)) return null;
  const hit = HARM.find(([re]) => re.test(n)) ?? HARM2.find(([re]) => re.test(n));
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
