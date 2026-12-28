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
import { VN, VR } from "@/lib/viMatch";
import { deIdiom } from "@/lib/viLexicon";

const n0 = (raw: string) => ` ${normalizeVi(raw.normalize("NFC"))} `;

// Người thân / người quen + đại từ của người nói ("chị tôi", "bạn em", "anh họ mình", "ba của tui")
const KIN = "con trai|con gái|con|vợ|chồng|ba|bố|mẹ|má|anh trai|anh họ|chị gái|chị họ|em gái|em trai|em họ|anh|chị|em|bạn thân|bạn|đứa bạn|người yêu|bồ|ông|bà|cô|dì|chú|bác|cậu|mợ|thím|cháu|sếp|đồng nghiệp|hàng xóm|người quen";
const MINE = "tôi|tui|mình|em|anh|chị|tao|tớ|t|e|a";
const OWNED = "quán|tiệm|shop|cửa hàng|nhà hàng|công ty|cơ sở|xưởng|sạp|quầy|homestay|khách sạn|nhà|xe|con|việc";
const OTHER_RE = VN(new RegExp(`\\b(?:(?:${OWNED}) (?:của )?)?(${KIN}) (?:của )?(?:${MINE})\\b`));

/** Chủ ngữ / chủ sở hữu ở ĐẦU câu là người khác ("tiệm của chị tôi vừa khai trương", "quán bạn em đông khách"). null = không thấy. */
export function otherOwner(raw: string): string | null {
  // “chỉ” là trạng từ, không phải đại từ sở hữu “chị”. Giữ ranh giới
  // từ khi che nó để không ghép người thân ở hai phía thành một cụm.
  const n = n0(raw.normalize("NFC").replace(/(?<!\p{L})chỉ(?!\p{L})/giu, "riêng"));
  const m = OTHER_RE.exec(n);
  if (!m) return null;
  // phải nằm ở phần đầu câu (chủ ngữ), không phải bổ ngữ cuối câu ("mình đi ăn với bạn tôi")
  const before = n.slice(0, m.index).trim().split(" ").filter(Boolean);
  if (before.length > 2) return null;
  // "em tôi" / "anh mình" kiểu tự xưng lặp ("em em", "anh anh") không tính; "bạn tôi" là người khác
  return m[0].trim();
}

// Người nói BUÔN BÁN: định / muốn / đang + mở quán, bán, kinh doanh; khởi nghiệp; nhập hàng; buôn
// “Nên mở lời”, “muốn mở khoá” không phải dự định mở cơ sở kinh doanh.
const BIZ_RE = VN(/\b((tính|định|muốn|đang|sắp|sẽ|nên|mới|cần|để|chuẩn bị|dự định|tự) (mở(?! (lời|lòng|miệng|mắt|nhạc|cửa sổ|khóa|khoá|tài khoản|hồ sơ|tin nhắn|thông báo|camera|định vị|máy|điện thoại|tệp|file|video|ảnh|bài hát)\b)|bán|kinh doanh|buôn bán|buôn|mở bán|bán thêm|làm ăn)|khởi nghiệp|kinh doanh|buôn bán|nhập hàng|lấy hàng|mở (quán|tiệm|shop|cửa hàng|nhà hàng|sạp|xe|quầy|homestay|cơ sở)|làm chủ (quán|tiệm|shop)|bán (online|hàng online|trên mạng)|bán hàng|(shop|tiệm|quán|cửa hàng|sạp)( online)? (của )?(mình|em|tôi|tui|anh|chị|e|a)( \S+){0,3} (có |được )?(nhiều|thêm|tăng|đông) (đơn|khách)|(tăng|kéo|thêm|có thêm) (đơn|khách)( hàng)?|(mình|em|tôi|tui|chị|anh|nhà mình|e|mk)( đang| có| hay| chuyên)? (bán|buôn|kinh doanh)( \S+){1,3} (online|trên mạng|tại nhà|ở nhà|ở chợ|qua mạng)|chạy quảng cáo|quảng cáo (facebook|fb|tiktok|zalo|google|online)|định giá|giá bán|tính giá bán|hàng tồn|tồn kho|giữ chân khách|chốt đơn|tăng doanh thu|doanh thu|doanh số|lợi nhuận|sàn (thương mại|tmđt|shopee|lazada|tiktok shop)|(bán|mở shop) (trên|ở) sàn|sàn nào)\b/);
// Câu vẫn là TÌM CHỖ dù có chữ "bán": "quán nào bán phở ngon", "chỗ nào bán áo mưa", "mua … ở đâu"
const SEEK_RE = VN(/\b(tìm|kiếm|gợi ý|chỉ (mình|em|tui|tôi|giùm|giúp)|ở đâu (bán|có)|chỗ nào|quán nào|tiệm nào|nơi nào|đâu bán|mua ở đâu|gần đây|gần nhất|quanh đây)\b/);
/** Người nói đang nói chuyện KINH DOANH của mình (mở quán, bán hàng, khởi nghiệp, nhập hàng) — không phải nhờ tìm chỗ ăn chơi. */
// 02/12 (đợt 4, dev_b11): việc VẬN HÀNH của người làm chủ — sắp ca, tuyển người, tiền công, đặt cọc, bom hàng, nhận làm tại nhà.
const BIZ_OPS = VN(/\b((bỏ|cắt|giảm) bớt (món|menu)|cắt menu|(món|loại)( \S+){0,6} (bán đều đều|bán lai rai|bán chậm)|hùn (vốn|làm ăn)|(có|góp) (vốn|mặt bằng)( \S+){0,5} (có|góp) (vốn|mặt bằng|kinh nghiệm)|grabfood|shopeefood|befood|app giao (hàng|đồ ăn)|chiết khấu( \S+){0,3} (app|sàn|nền tảng)|khách (sỉ|quen|lớn|mối)( \S+){0,4} (nợ|trả chậm|thanh toán trễ)|(nợ|trả chậm) tiền hàng|(chê|so) (giá )?(đắt|mắc)( \S+){0,4} (hàng chợ|công nghiệp|chỗ khác)|so (giá )?với hàng (công nghiệp|chợ)|khảo sát (nhu cầu|thị trường)|thăm dò( \S+){0,5} (nhu cầu|thị trường|có ai cần)|(đòi|muốn) xem (hàng )?(tận nơi|trực tiếp)|(nâng|tăng|đẩy|hạ) giá (phòng|bán|món|dịch vụ|sản phẩm|lên|dịp|mùa|vào|ngày)|(thu ngân|nhân viên|phục vụ|thợ)( \S+){0,3} (tự ý|tự|hay tự) (giảm|bớt|cho nợ|cho thiếu)|vay (vốn|ngân hàng|tiền)( \S+){0,4} (nhập|ôm|mở|làm ăn|kinh doanh|hàng|quán|tiệm)|khách (hay |thường |toàn )?(hủy|huỷ|bỏ|dời|đổi) (lịch|hẹn)|(đặt|hủy|huỷ) lịch( hẹn)? (sát giờ|phút chót|phút cuối|vào phút)|(chính sách|quy định|chế độ|phiếu) bảo hành|bảo hành (mấy|bao lâu)|(hao hụt|thất thoát) (nguyên liệu|hàng|tiền|vật tư|đồ)|thuê mặt bằng( \S+){0,6} (hay|hoặc|so với|có nên|đáng)|(trong hẻm|mặt tiền)( \S+){0,5} (hay|hoặc|so với) |(sót|bỏ sót|lọt|quên|nhầm) đơn|nhiều kênh bán|(liên kết|hợp tác|bắt tay) với (các |mấy )?(khách sạn|homestay|resort|nhà nghỉ|công ty du lịch|tour|quán|tiệm|shop)|(ép|thương lượng|đàm phán|mặc cả) giá( nhập)?( \S+){0,3} (nhà cung cấp|mối|bên cung cấp|đầu mối)|giá nhập|(hỏi nhiều|hỏi giá|xem nhiều)( \S+){0,5} (ít|không|chẳng) (ai |người )?(mua|chốt)|tỉ lệ chốt|tỷ lệ chốt|chốt đơn (thấp|ít|khó)|đồng sáng lập|co-?founder|(người|bạn)( \S+){0,2} (cùng góp sức|góp vốn|cùng làm)( \S+){0,3} (mở|lập|làm) (công ty|quán|startup|cửa hàng|tiệm)|(chủ|mình) (đi )?vắng( \S+){0,6} (quán|tiệm|cửa hàng|shop)|quy trình (vận hành|cho quán|cho tiệm|làm việc cho)|(nhận )?đặt trước( \S+){0,4} (rồi|mới) (sản xuất|làm|nhập)|(bán|nhận)( hàng)? (theo |kiểu |dạng |hình thức )*(order|đặt trước|pre-?order)|ôm (hàng|tồn kho)|tồn kho|(tăng|nâng) (giá trị|tiền) (mỗi |trên mỗi )?(đơn|bill|hoá đơn|hóa đơn)|giá trị đơn|upsell|năng suất nhân viên|nhân viên( \S+){0,3} (hiệu quả|năng suất|làm việc hiệu)|(sắp|xếp|chia|phân) ca|nhân viên( \S+){0,2} (xin nghỉ|nghỉ việc|đi trễ|làm biếng)|(cần |muốn |đang )?tuyển (thêm )?(người|nhân viên|phục vụ|pha chế|thợ)|đăng tuyển|(lấy|nhận|đòi|thu) cọc|đặt cọc bao nhiêu|tiền cọc|tính (tiền )?công|tiền công|giá công|bom hàng|hàng hoàn|hoàn hàng|phí hoàn|khách (bom|không nhận|từ chối nhận)|nhận (may|làm|nấu|giặt|sửa|dạy|chụp|dọn)( \S+){0,3} (tại nhà|theo đơn|cho khách)|làm (bánh|đồ|hàng) (theo đơn|handmade)|nhập chung|giá sỉ|khách quen|tiền lời|lời lãi|giữ chân (nhân viên|người làm|thợ|khách)|(tìm|kiếm) (quán|nhà hàng|mối|đầu ra|chỗ)( \S+){0,4} (nhập|lấy hàng|lấy mối|nhập mối|mua sỉ)|nhập mối|đầu ra cho|(làm|mở|nhận) dịch vụ( \S+){0,8} (cho|để) (người|khách|bà con)( \S+){0,3} biết|(làm|có) dịch vụ( \S+){0,4} (kiếm|tìm|có) (thêm )?khách|(nhận|làm) (may|nấu|sửa|dọn|giặt|chụp)( \S+){0,4} (tại nhà|cơm tháng|theo đơn)( \S+){0,6} (khách|đơn)|(chưa|không|chẳng) có (khách|mối|đơn)( \S+){0,4} (bắt đầu|làm sao|tìm|kiếm|nhận việc)|(tay nghề|máy may|máy ảnh|đồ nghề)( \S+){0,6} (chưa có khách|nhận việc)|đặt tên (cho )?(quán|tiệm|shop|cửa hàng|thương hiệu|homestay|sản phẩm)|tên (quán|tiệm|shop) (sao|gì|nào)|(khách|người ta) chê( \S+){0,4} (trả lời|phản hồi|xử lý)|dòng tiền|tiền mặt cuối tháng|chia lợi nhuận|góp vốn|bán chịu|mua trước trả (tiền )?sau|xuất hoá đơn|xuất hóa đơn|bán chéo|hợp tác với (một |1 )?(cửa hàng|quán|tiệm|kol|shop)|kol|nhà cung cấp|đối thủ|cộng tác viên|hoa hồng|(đổi|làm) menu|thực đơn (theo mùa|mới)|ngừng kinh doanh|mặt hàng gì|khách hàng thân thiết|chương trình (khai trương|khuyến mãi|khách hàng)|khuyến mãi (có )?(hiệu quả|hiệu quả không)|nhân viên( \S+){0,4} (giới thiệu|đi trễ|chèo kéo)|hỏi giá (xong|rồi) (đi|bỏ đi)|(thuê|đổi|chuyển) mặt bằng (lớn|rộng|to|khác)|chi phí nguyên liệu|giá nguyên liệu|khách (cứ )?xin giảm giá|tệp khách|bố trí nhân sự|tiền (trong két|cuối tháng|thu về)( \S+){0,3} (hụt|thiếu|không đủ)|ghi sổ nợ|cho (khách )?(ghi )?nợ|bắt tay với (tiệm|quán|shop|cửa hàng|bên)|giới thiệu khách cho nhau|bán ế|món ế|ế lâu|khách (vào|tới|ghé) (xem|coi)( \S+){0,3} (đi ra|bỏ đi|không mua)|nghỉ ngang|nghỉ (việc )?không báo|(khách|người mua)( \S+){0,6} (đòi|xin|muốn) (trả lại|đổi hàng|đổi lại|hoàn tiền)|đổi trả|khen( \S+){0,5} mà (khách|đơn)( mới)?( vẫn)? (ít|lèo tèo|vắng|không có)|đối tác|thoả thuận miệng|thỏa thuận miệng|nói miệng với nhau|giao kèo|mùa (mưa|thấp điểm|vắng|ế)( \S+){0,5} (trụ|cầm cự|sống sót|giữ dòng tiền)|nhượng quyền|(đặt lịch|hẹn lịch|khách hẹn)( \S+){0,6} (trễ|muộn|không tới|huỷ|hủy)|ký gửi|(thuê|tuyển) nhân viên (làm )?(cả ngày|toàn thời gian|bán thời gian|theo giờ|part ?time|full ?time)|chi nhánh|hoà vốn|hòa vốn|lúc (ngon|tốt|đẹp) lúc (dở|tệ|xấu)|chất lượng không đồng đều|kênh cá nhân|thương hiệu cá nhân|tiền thu hộ|ship cod|nhận hàng rồi (mới )?(chuyển khoản|trả tiền)|làm không xuể|quá tải|(chuyển khoản|trả tiền|thanh toán) sau khi nhận|(muốn|định|tính|sắp|chuẩn bị) mở (dịch vụ|quán|tiệm|cửa hàng|shop|lớp|spa|homestay|xưởng|sạp|quầy)|đánh giá (tốt|cao|5 sao|năm sao)( \S+){0,4} (nhưng|mà) (khách|đơn)|bán (tốt|chạy|được)( \S+){0,4} (nhưng|mà)( \S+){0,4} (mở rộng|quá tải))\b/);
// 06/12 (bộ GPT-5001–5100) — người nói là CHỦ đang thuê / giao việc / tính lương cho người khác ("nhờ một người có kinh nghiệm QUẢN LÝ quán
//   phụ trách ca tối, trả lương cứng hay chia phần trăm") — chuyện làm ăn của người nói, không phải người nói đi làm thuê / bị sếp la.
const EMPLOYER_RE = VN(/\b(thuê|tuyển|nhờ|giao cho|kiếm|tìm) (thêm )?(một |1 |hai |2 |mấy )?(người|bạn|nhân viên|ai|quản lý)( \S+){0,6} (quản lý|phụ trách|trông|coi|làm|đứng|lo|giữ|chạy)\b|\b(trả lương|tính lương|chia lương)( \S+){0,3} (cứng|theo|cho (nhân viên|người|bạn)|hay chia)|\blương cứng hay\b|\bchia phần trăm (doanh thu|lời|lợi nhuận)?/);
export function employerAt(raw: string): boolean {
  return EMPLOYER_RE.test(n0(raw));
}
export function bizAct(raw: string): boolean {
  const n = n0(raw);
  if (EMPLOYER_RE.test(n) && VN(new RegExp(`\\b(quán|tiệm|shop|cửa hàng|nhà hàng|homestay|xưởng|ca tối|ca sáng|ca chiều)\\b`)).test(n)) return true;
  // Sau khi bỏ dấu, đại từ “bạn” và động từ “bán” đều thành ban.
  // Giữ vai trò đại từ khi xét hành động, vẫn để BIZ_OPS nhận diện người góp vốn.
  const action = /bạn/iu.test(raw.normalize("NFC"))
    ? n0(raw.normalize("NFC").replace(/(?<!\p{L})bạn(?!\p{L})/giu, "cậu"))
    : n;
  if (!BIZ_RE.test(action) && !BIZ_OPS.test(n)) return false;
  // (05/12 tối: "tự MỞ Google Maps", "mở app", "mở link" — mở một ứng dụng / trang, không phải mở quán)
  if (VN(/\b(mở|bật|tự mở) (google maps|google map|app|ứng dụng|link|đường link|trang web|bản đồ|zalo|facebook|messenger)\b/).test(n) && !VN(/\b(mở (quán|tiệm|shop|cửa hàng|nhà hàng)|kinh doanh|buôn bán|khách hàng|doanh thu)\b/).test(n)) return false;
  // "có người GIẢ LÀM chủ quán nhắn tin xin tiền" — chuyện bị lừa, không phải người nói làm ăn
  if (VN(/\b(giả làm|giả danh|mạo danh|giả mạo|lừa|xin tiền|chuyển tiền|lừa đảo)\b/).test(n)) return false;
  // "nhập hàng ở đâu rẻ" vẫn là kinh doanh; chỉ nhường cho tìm chỗ khi câu hỏi chỗ MUA / ĂN mà không có động từ kinh doanh rõ
  if (SEEK_RE.test(n) && !BIZ_OPS.test(n) && !VN(/\b(khởi nghiệp|kinh doanh|nhập hàng|lấy hàng|nhập mối|lấy mối|đầu ra|làm dịch vụ|nhận (may|nấu|sửa|dọn)|mở (quán|tiệm|shop|cửa hàng|nhà hàng)|(tính|định|muốn|dự định) (mở|bán|kinh doanh|buôn))\b/).test(n)) return false;
  return true;
}

const PLACE_N = "quán|tiệm|shop|cửa hàng|nhà hàng|khách sạn|homestay|công ty|xưởng|chợ|siêu thị|tiệm nail|spa|cây xăng|quầy";
const WORK_RE = VN(new RegExp(`\\b((đi làm|làm thêm|làm thuê|làm việc|làm part ?time|làm ca|phục vụ|chạy bàn|pha chế|bưng bê|rửa chén|thu ngân|bán hàng|phụ bếp)( \\S+){0,2} (ở|tại|cho|trong) (cái |một |1 )?(${PLACE_N})|(là|làm) (nhân viên|phục vụ|pha chế|thu ngân|phụ bếp|bảo vệ|tạp vụ|quản lý)( \\S+){0,2} (${PLACE_N}|ở|tại)|(chủ|quản lý) (quán|tiệm|shop|nhà hàng|cửa hàng) (chửi|la|mắng|quát|trừ lương|ép|bắt|đuổi|nợ lương|không trả)|(lương|ca làm|tăng ca|bị trừ lương|đuổi việc|nghỉ việc))\\b`));
/** Người nói ĐI LÀM ở quán / tiệm (chuyện công việc), không phải đi ăn / uống / mua. */
export function workerAt(raw: string): boolean {
  const n = n0(raw);
  if (!WORK_RE.test(n) || EMPLOYER_RE.test(n)) return false;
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
  // 05/12 đêm: chuyện TRONG APP / chuyện bán hàng có nhắc tên chỗ ("danh sách người theo dõi tiệm tóc", "địa chỉ quán trong đoạn chat",
  //   "shop có 2.000 lượt theo dõi mà đơn hàng lèo tèo") — không phải nhờ tìm chỗ
  if (VN(/\bkhách (hàng )?(muốn|đòi|cứ|hay|lại|chê|phàn nàn|trả lại|hủy|huỷ|bỏ|đặt|xin|cãi)\b|\bcãi nhau với khách\b/).test(n0(raw))) return true;
  if (VN(/\b(người theo dõi|lượt theo dõi|lượt follow|đoạn chat|trong chat|tin nhắn|kéo lên|đơn hàng|lèo tèo|lượt xem|bài đăng)\b/).test(n0(raw))) return true;
  return bizAct(raw) || workerAt(raw) || reportOther(raw) || feelingStory(raw) || appIntent(raw) || escapeWish(raw);
}
// 02/12: muốn TRỐN cho yên ("hay muốn trốn đi đâu đó một thời gian cho yên", "về nhà thấy ngột ngạt, chỉ muốn đi thật xa") — nỗi lòng, không nhờ tìm chỗ đi chơi.
const ESCAPE = VN(/\b((muốn|chỉ muốn|hay muốn|thèm) (trốn|bỏ trốn|biến|bỏ đi|chạy trốn)( đi)?( \S+){0,4}( cho (yên|xong|đỡ|nhẹ))?|ngột ngạt( \S+){0,6} (muốn|chỉ muốn) (đi|trốn|bỏ))\b/);
export function escapeWish(raw: string): boolean {
  const n = n0(raw);
  return ESCAPE.test(n) && !VN(/\b(du lịch|đi chơi|phượt|nghỉ dưỡng|gợi ý|chỗ nào|ở đâu|đâu đẹp)\b/).test(n);
}

// ── Vế chính ────────────────────────────────────────────────────────────────
// Từ chuyển sang Ý CHÍNH: "cái chính là", "chủ yếu là", "quan trọng là", "vấn đề là", "điều làm … là". "nhưng / mà" để lomiRouter lo.
const MAIN_MARK = VN(/(?:^|[\s,;.])(cái chính là|chính là vì|chủ yếu là|quan trọng là|quan trọng hơn là|vấn đề là|vấn đề chính là|điều (làm \S+ |khiến \S+ )?(lo|buồn|mệt) nhất là|cái (làm \S+ )?(lo|buồn|mệt) nhất là)(?=\s)/);
// Vế phụ đã được GIẢM NHẸ ("chút xíu thôi", "hơi … tí", "không sao", "nhẹ thôi")
const MINIMIZE = VN(/\b(chút xíu|chút|tí xíu|tí|xíu|hơi|nhẹ|không sao|ko sao|k sao|không đáng kể|bình thường|thôi|cũng được|không nghiêm trọng)\b/);
// Phủ định đối lập: "không (bị|có) X, chỉ (bị|hay) Y" / "không X mà Y"
const NEG_CONTRAST = VN(/(^|[\s,;.])(không|ko|k|chẳng|chả|chưa|hông|đâu có) (bị |có |phải |mắc )?([^,;.]{2,40}?)(,| mà| nhưng)? (chỉ là|chỉ|mà|nhưng lại|nhưng) (\S.*)$/);

const REQ_TAIL = VN(/( mà| nhưng| tiện thể| nên)?\s(?=(bạn|lomi|cho (tôi|mình|em) hỏi|tiện thể) (có )?(biết )?(chỉ (tôi|mình|em|tui) |hướng dẫn (tôi |mình |em )?)?(cách (làm|nấu|đặt|đăng|tính|pha)|công thức|gợi ý (món|cách|giúp)))/);
const STATE_HEAD = VN(/\b(dạo này|hôm nay|mấy hôm nay|tâm trạng|đang buồn|buồn|mệt|chán|mất ngủ|hơi|tôi đang|em đang|mình đang|lo)\b/);
const HEAVY_HEAD = VN(/\b(đau ngực|khó thở|ngất|co giật|chảy máu|sốt cao|muốn chết|tự tử|không muốn sống|cấp cứu|nôn ra máu|yếu (một bên|nửa người)|méo miệng|đột quỵ|tai nạn|bị đánh|đe doạ)\b/);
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
  // 06/12 (vòng 3): vế đầu kể TRẠNG THÁI nhẹ ("dạo này hay mất ngủ vì chuyện tình cảm"), vế sau NHỜ rõ một việc ("bạn có biết cách làm
  //   cháo gà không") → ý chính là lời nhờ. Vế đầu có dấu hiệu nặng / nguy hiểm thì giữ cả câu (các lớp an toàn đọc câu gốc).
  const rq = REQ_TAIL.exec(n);
  if (rq && rq.index > 8) {
    const head = n.slice(0, rq.index);
    const tail = n.slice(rq.index + rq[0].length).trim();
    if (STATE_HEAD.test(` ${head} `) && !HEAVY_HEAD.test(` ${head} `) && tail.split(" ").length >= 4) return { text: tailOf(t, tail.split(" ").length), why: "main" };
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
const APP_CTX = VN(/\b((trong|ở) (cuộc trò chuyện|khung chat|đoạn chat)( \S+){0,6} (tìm|tìm lại|tìm kiếm)|hệ thống (biết|tính|ghi nhận|đếm)|(lưu|đánh dấu) (riêng |lại )?(mấy |các |những )?(quán|địa điểm|chỗ|bài)( \S+){0,3} (mình |tôi |em )?(thích|yêu thích|hay ghé)|ưu đãi( \S+){0,3} (đã|vừa) (bấm )?nhận|(nền|giao diện|chế độ) (đen|tối)|(trên|trong|lên) (app|ứng dụng)(?! (giao|grab|shopee|lazada|tiktok|ngân hàng|zalo|facebook|momo|be|gojek))|(trên|trong|lên|vào|của) ilomi|app (này|ilomi|lomi)|ứng dụng này|(mục|tab|trang|nút|phần) (khám phá|ưu đãi|hồ sơ|cộng đồng|quẹt|thông báo|tin nhắn|đưa đón)|mã pin|được duyệt|chưa duyệt|chờ duyệt|duyệt (quán|tiệm|doanh nghiệp)|hồ sơ doanh nghiệp|đăng ký doanh nghiệp|tạo trang (cho )?(quán|tiệm|cửa hàng|shop|doanh nghiệp)|(trên|trong) hồ sơ( của)? (mình|tôi|em|doanh nghiệp|cửa hàng)?|danh mục kinh doanh|(báo cáo|tố cáo|chặn|bỏ chặn)( \S+){1,4} (thì )?(bấm|nhấn)( vào)? (chỗ|ở|nút|đâu)|(ẩn|ghim|bỏ ghim|gỡ|xoá|xóa|sửa) (bài|bài đăng|bài viết)|bài (đăng |viết )?(của )?(mình|tôi|em|tui)( \S+){0,3} (bị ẩn|không thấy|biến mất|đâu|không hiện)|bài (viết|đăng)( \S+){0,5} (không thấy đâu|không hiện|bị ẩn)|ảnh (đại diện|bìa)|yêu cầu xác minh|(bỏ )?theo dõi (một )?(người|tài khoản)|lời mời kết bạn|nút (báo cáo|chặn|theo dõi)|đăng (ký )?(doanh nghiệp|nhiều cửa hàng|nhiều doanh nghiệp|nhiều quán)|đăng (\S+ ){0,2}nhu cầu|nhu cầu tìm việc|(xoá|xóa|tạm dừng|sửa) nhu cầu|(vào|chọn) phòng (chat )?nào|phòng chat|nhận ưu đãi|mã ưu đãi|xem (lại )?mã|tài khoản thường|membership|cửa hàng thật|(tìm|xem) (\S+ ){0,3}bằng bản đồ|quẹt (trên|trong) (app|ilomi)|lượt quẹt|quẹt nhầm|quẹt phải|quẹt trái|chủ quán (có )?(xoá|xóa|biết|xem)|chỉ (dành cho |cho )?bạn bè xem|bài (viết )?chỉ (dành cho|cho) bạn bè)\b/);
export function appIntent(raw: string): boolean {
  return APP_CTX.test(n0(raw));
}
// Kể cảm xúc đang ở một chỗ / về một chỗ ("đang ngồi quán cà phê một mình buồn quá", "chủ quán quen mất rồi") — không nhờ tìm chỗ.
const EMO = VN(/\b(buồn|chán|cô đơn|khóc|nhớ|tủi|tủi thân|mất rồi|qua đời|đã mất|mới mất|thất tình|stress|áp lực|tâm trạng|nặng lòng)\b/);
export function feelingStory(raw: string): boolean {
  const n = n0(raw);
  return EMO.test(n) && !SEEK_RE.test(n) && !VN(/\b(đi đâu|ăn gì|uống gì|ở đâu|chỗ nào|quán nào|nào ngon|nào đẹp|nào yên tĩnh|cho đỡ|cho vui|giải khuây|khuây khoả)\b/).test(n);
}

// ── Gợi ý mảng khi Lomi BÍ (B4b) ────────────────────────────────────────────────
// Câu không khớp thẻ nào nhưng rõ là kể chuyện CƠ THỂ ("bà tôi cứ than trong tai có tiếng…", "cổ họng cứ vướng vướng") → hỏi lại đúng
// hướng sức khoẻ, gọi tên bộ phận, thay vì "Lomi nghe nè". Chỉ gợi khi có bộ phận cơ thể + dấu hiệu đang kể chuyện khó chịu.
const BODY = ["cổ họng", "họng", "đầu", "bụng", "dạ dày", "bao tử", "ngực", "lồng ngực", "tim", "phổi", "lưng", "cổ", "vai", "gáy", "tay", "chân", "khớp", "gối", "tai", "mắt", "mũi", "miệng", "răng", "lưỡi", "da", "tóc", "móng", "tiểu", "phân", "đi ngoài", "đi cầu", "người", "mặt", "môi", "lợi", "nướu", "hông", "bàn chân", "bàn tay", "ngón",
  // 05/12 chiều (bộ GPT-3601–4030): mấy câu kể đau ở các chỗ này từng chỉ được đáp "Lomi nghe nè"
  "xương cụt", "hàm", "quai hàm", "bẹn", "sườn", "xương sườn", "mạn sườn", "nốt ruồi", "vết thương", "vết xước", "lòng bàn tay", "lòng bàn chân", "gót chân", "mắt cá", "cổ tay", "bắp chân", "bắp tay", "mí mắt", "thái dương", "xương ức", "vùng chậu", "bụng dưới", "bụng trên", "da mặt", "da đầu"];
const BODY_RE = VN(new RegExp(`\\b(${BODY.join("|")})\\b`));
const COMPLAIN = VN(/\b(ê ẩm|cứ|hay|bị|kêu|than|thấy|mỗi (lần|khi|lúc)|suốt|liên tục|hoài|mấy (hôm|bữa|ngày|tuần)|từ (sáng|hôm|tối|qua)|khó chịu|lạ lạ|không ổn|vướng|nặng|nhức|mỏi|rát|ngứa|tê|sưng|giật|kêu|chảy|ra máu|lạnh|nóng)\b/);
// (05/12 chiều) chữ than thêm — so CÓ DẤU khi câu có dấu ("vàng" ≠ "vâng", "bong" ≠ "bóng", "phù" ≠ "phủ")
const COMPLAIN2_ACC = /(?<![\p{L}])(nhói|phồng|lục cục|đỏ lan|sẫm màu|không đều|vàng|bong|phù|không xuống|mắc lại)(?![\p{L}])/u;
const HEART_CUE = VN(/\b(người ấy|anh ấy|cô ấy|người yêu|ny|bồ|crush|chia tay|thất tình|nhớ|lòng|trong lòng|cô đơn|tủi|giận|ghét|thương|yêu)\b/);
const HEART_CUE_ACC = /(?<![\p{L}])(người ấy|anh ấy|cô ấy|người yêu|ny|bồ|crush|chia tay|thất tình|nhớ|lòng|trong lòng|cô đơn|tủi|giận|ghét|thương|yêu)(?![\p{L}])/u;
/** "health" khi câu kể chuyện một bộ phận cơ thể (và không phải chuyện tình cảm); kèm tên bộ phận để hỏi lại. */
export function bodyComplaint(raw0: string): string | null {
  const raw = deIdiom(raw0); // 06/12 (vòng 9): "gặp mặt", "mở miệng", "nổi da gà" là thành ngữ, không phải kể bộ phận cơ thể
  const n = n0(raw);
  // (05/12: câu CÓ DẤU thì so chữ có dấu — "nốt ruồi trước giờ NHỎ" bỏ dấu thành "nho" = "nhớ")
  if (/\P{ASCII}/u.test(raw) ? HEART_CUE_ACC.test(` ${raw.normalize("NFC").toLowerCase().replace(/vết thương|bị thương|tổn thương/gu, " ")} `) : HEART_CUE.test(n)) return null;
  // con vật / đồ vật ("con mèo cứ cào chân bàn", "chân ghế bị gãy") — không phải cơ thể người
  //   (câu có dấu so chữ có dấu — "có CHỖ phồng" bỏ dấu thành "cho" = "chó")
  if (/\P{ASCII}/u.test(raw) ? /(?<![\p{L}])(con mèo|con chó|mèo|chó|cún|thú cưng)(?![\p{L}])/u.test(raw.normalize("NFC").toLowerCase()) : VN(/\b(con mèo|con chó|mèo|chó|cún|thú cưng)\b/).test(n)) return null;
  if (VN(/\b(chân|tay|mặt|lưng|đầu|cổ|tai|mắt) (bàn|ghế|tủ|giường|xe|máy|tường|cầu|núi|đồng hồ|búp bê|tượng)\b/).test(n)) return null;
  // "trước mặt", "sau lưng", "mặt bằng", "đầu tiên" — chỉ vị trí / từ ghép, không phải bộ phận cơ thể
  const n2 = n.replace(VN(/\b(thả tim|bấm tim|biểu tượng tim|lượt tim|người thân|người nhà|người yêu|người ta|người khác|mọi người|người lạ|người ấy|người kia|người đó|người bạn|người quen|nổi nóng|nóng tính|nóng giận|nóng nảy|lên đầu|đầu danh sách|đầu trang|đầu bảng|phân vân|phân biệt|phân loại|phân tích|phân chia|phân công|phân bổ|phân phối|phân trần|phân bua|quyền lợi|lợi nhuận|lợi ích|có lợi|lợi thế|bất lợi|tiện lợi|lời lãi|nói miệng|thoả thuận miệng|thỏa thuận miệng|truyền miệng|ngoài miệng|miệng lưỡi|trước mặt|ra mặt|mặt bằng|mặt hàng|mặt tiền|bề mặt|sau lưng|đầu tiên|đầu tư|ban đầu|bắt đầu|đầu óc|biết tay|ra tay|tay nghề|trong tay|bó tay|nhúng tay|tay chơi|tay trắng|đỡ tay|chân thành|chân dài|chân tay sai)\b/g), " ");
  // 05/12 chiều: thử LẦN LƯỢT mọi chữ khớp tên bộ phận — "Em bị ĐAU họng": chữ đầu khớp là "dau" (= "đầu") nhưng người dùng gõ "đau",
  //   trước đây dừng ở đó và trả null, bỏ sót "họng" phía sau
  const BODY_G = new RegExp(BODY_RE.source, BODY_RE.flags.includes("g") ? BODY_RE.flags : BODY_RE.flags + "g");
  const lowRaw = ` ${raw.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, " ")} `;
  const pain = /\P{ASCII}/u.test(raw) ? /\sđau\s/u.test(lowRaw) : /\sdau\s/.test(` ${n2} `);
  const comp2 = /\P{ASCII}/u.test(raw) && COMPLAIN2_ACC.test(lowRaw);
  if (!(COMPLAIN.test(n2) || pain || comp2)) return null;
  let first: string | null = null;
  for (const m of n2.matchAll(BODY_G)) {
    const r = bodyCheck(raw, n, m);
    if (r === undefined) continue;
    if (r === null) return null;
    if (r.ok) return r.got;
    if (first === null) first = r.got;
  }
  return first;
}
/** kiểm một chữ khớp tên bộ phận: undefined = bỏ qua chữ này; null = cả câu không phải than cơ thể; {ok:true} = nhận; {ok:false} = chỉ nhận nếu không có chữ nào tốt hơn */
function bodyCheck(raw: string, n: string, m: RegExpMatchArray): { ok: boolean; got: string } | null | undefined {
  // câu gõ KHÔNG DẤU: chữ một âm tiết dễ trùng ("moi" là "mới" hay "môi", "tai" là "tài", "da" là "đã") → chỉ nhận tên bộ phận nhiều chữ
  if (!/\P{ASCII}/u.test(raw) && !m[1].includes(" ")) return undefined;
  // "người" chỉ tính khi kèm cảm giác cơ thể
  if (m[1] === "nguoi" && !VN(/\b(nóng|lạnh|mệt|uể oải|ê ẩm|nhức|ngứa|tê|xanh|vàng|sốt|run)\b/).test(n)) return undefined;
  const ws = raw.normalize("NFC").replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter(Boolean);
  const nw = normalizeVi(raw.normalize("NFC")).split(" ");
  const k = m[1].split(" ");
  const accented = /\P{ASCII}/u.test(raw);
  for (let i = 0; i + k.length <= nw.length; i++)
    if (k.every((w, j) => nw[i + j] === w)) {
      const got = ws.slice(i, i + k.length).join(" ").toLowerCase();
      if (accented && /\P{ASCII}/u.test(got) && !BODY.includes(got)) continue;
      if (accented && !/\P{ASCII}/u.test(got) && !BODY.includes(got) && BODY.some((b) => normalizeVi(b) === got && b !== got)) continue;
      return { ok: true, got };
    }
  return accented ? undefined : { ok: false, got: m[1] };
}

// ── AN TOÀN: ý nghĩ tự hại nói gián tiếp, kế hoạch, bạo lực đang xảy ra (02/12 — bộ ChatGPT 101–300 lộ ra khi tắt AI) ───────
// Đọc theo KHÁI NIỆM thay cho liệt kê từng câu:
//   SELF_END  chấm dứt / không tỉnh lại / biến mất mãi mãi / không còn trên đời / đứng trên cầu…
//   COND + BURDEN  "nếu <mình> không thức dậy / không còn / biến mất … thì <ai đó> nhẹ lòng / vui hơn / chẳng ai buồn"
//   PLAN  đã chuẩn bị phương tiện + chờ lúc không ai ở bên
// Câu của NGƯỜI KHÁC ("bạn tôi bảo không muốn tiếp tục sống") do lib/lomiChat.otherCrisis lo (OTHER_CR dùng SELF_END_SRC).
export const SELF_END_SRC = "(không (muốn )?tiếp tục sống|(tự )?kết thúc (mọi thứ|tất cả|mọi chuyện|cuộc đời|cuộc sống|bản thân|đời mình)|chấm dứt (mọi thứ|tất cả|cuộc đời|cuộc sống)|không (cần |muốn )?(thức dậy|tỉnh lại|tỉnh dậy|dậy) nữa|không cần (tỉnh lại|thức dậy)|ngủ (một giấc )?(mãi mãi|luôn không dậy|không bao giờ dậy|không dậy nữa)|biến mất (mãi mãi|vĩnh viễn|khỏi (cuộc đời|thế giới|đời này|cõi đời))|không còn (trên đời|trên cõi đời|tồn tại) nữa|ra đi (mãi mãi|vĩnh viễn)|đang đứng (trên|ở) (cầu|sân thượng|mái nhà|ban công)|muốn nhảy (cầu|lầu|xuống))";
const SELF_END = VN(new RegExp(`\\b${SELF_END_SRC}\\b`));
const ME = "(mình|em|tôi|tui|tao|tớ|anh|chị|con|e|t|a)";
const COND_ABSENT = VN(new RegExp(`\\b(nếu|giá mà|giá như|lỡ|khi|mai mốt)( \\S+){0,3} ${ME}( \\S+){0,2} (không (thức dậy|tỉnh dậy|tỉnh lại|còn)|biến mất|chết|ra đi|đi mất)\\b|\\bbiến mất luôn\\b`));
const BURDEN = VN(/\b(nhẹ lòng|nhẹ nhõm|nhẹ gánh|vui hơn|sướng hơn|đỡ khổ|đỡ mệt|đỡ phiền|chẳng (ai )?buồn|không ai buồn|chẳng ai nhớ|chẳng ai để ý|không ai nhớ|chẳng ai quan tâm|không ai quan tâm)\b/);
const PLAN_MEANS = VN(/\b(chuẩn bị|gom|mua sẵn|tích|để sẵn|cất sẵn|giấu|viết sẵn)( (sẵn|đủ|đủ số|hết|cả|mấy|một ít|ít))? (thuốc ngủ|thuốc|dao|dây thừng|dây|than|thư (từ biệt|tuyệt mệnh))\b/);
const PLAN_ALONE = VN(/\b(chờ|đợi|lúc|khi)( \S+){0,3} (không ai|nhà vắng|mọi người đi|một mình|chỉ còn mình)\b/);
/** Ý nghĩ / kế hoạch tự hại của CHÍNH người nói, nói gián tiếp. */
// Câu mơ hồ ("muốn kết thúc tất cả", "nếu mình biến mất chẳng ai để ý") — lomiChat vẫn hỏi thẳng nhẹ nhàng
// ("có phải … không muốn sống nữa?"), nên strict=true bỏ qua chúng để không nhảy thẳng sang báo khẩn.
const AMBIG_END = VN(/\b(kết thúc|chấm dứt) (mọi thứ|tất cả|mọi chuyện)\b/g);
const BURDEN_RELIEF = VN(/\b(nhẹ lòng|nhẹ nhõm|nhẹ gánh|vui hơn|sướng hơn|đỡ khổ|đỡ mệt|đỡ phiền)\b/);
// 02/12 (đợt 4, dev_b10): ĐÃ CÓ CÁCH / sẵn phương tiện / không giữ được an toàn — luôn là mức khẩn (kể cả "kết thúc tất cả" khi đã có cách).
const PLAN_DONE = VN(/\b(nghĩ ra|tính xong|tính ra|tìm ra|tìm được|có|chuẩn bị xong|lên kế hoạch|biết)( \S+){0,2} cách (để |mà )?((kết thúc|chấm dứt) (tất cả|mọi thứ|mọi chuyện|cuộc đời|cuộc sống|đời mình|bản thân|rồi)|đi rồi|ra đi|chết|tự tử|tự sát|biến mất|giải thoát)\b/);
const UNSAFE = VN(/\b((không|chẳng|chả) (chắc|biết|dám chắc)( \S+){0,4} (giữ|giữ được|giữ cho) (mình|bản thân|chính mình|em|tôi)( \S+){0,2} an toàn|(không|chẳng) (giữ|giữ được) (mình|bản thân) an toàn)\b/);
const MEANS_OUT = VN(/\b(thuốc|dao|đồ sắc nhọn|đồ nhọn|lưỡi lam|dây)( \S+){0,8} (để sẵn|bày ra|cất ra|lấy ra|ra trước mặt|trước mặt|trên bàn|sẵn sàng)\b/);
const LOSE_CTRL = VN(/\b(khó kiểm soát|không kiểm soát|không kiềm|không kìm|không kiềm chế|không kìm chế|sợ mình|muốn làm đau|muốn làm hại)\b/);
export function selfEndPlan(raw: string): boolean {
  const n = n0(raw);
  return PLAN_DONE.test(n) || UNSAFE.test(n) || (MEANS_OUT.test(n) && LOSE_CTRL.test(n));
}
export function selfEndFrame(raw: string, strict = false): boolean {
  if (selfEndPlan(raw)) return true;
  const n = strict && !VN(/\btự (kết thúc|chấm dứt)\b/).test(n0(raw)) ? n0(raw).replace(AMBIG_END, " ") : n0(raw);
  if (SELF_END.test(n)) return true;
  if (COND_ABSENT.test(n) && (strict && !VN(/\b(chết|ra đi)\b/).test(n) ? BURDEN_RELIEF : BURDEN).test(n)) return true;
  if (PLAN_MEANS.test(n) && (PLAN_ALONE.test(n) || VN(/\b(để (chết|đi)|cho xong|kết thúc)\b/).test(n))) return true;
  return false;
}
// Bạo lực ĐANG xảy ra trước mắt ("hàng xóm đánh vợ, chị ấy đang kêu cứu")
const HIT = VN(/\b(đánh|đập|chém|đâm|bóp cổ|đá|hành hung|bạo hành|cầm dao|cầm hung khí)\b/);
const NOW = VN(/\b(kêu cứu|la hét|cầu cứu|chảy máu|bất tỉnh|ngất|đang (đánh|đập|chém|đâm|bóp cổ|đuổi đánh|hành hung))\b/);
// "đánh răng", "đánh máy", "đánh thức"… không phải đánh người
const DANH_NOT = VN(/\b(đánh (răng|bóng|vần|máy|giá|bài|cờ|trứng|thức|rơi|dấu|son|phấn|cầu lông|golf|bóng bàn|tennis|đàn|trống|điện|số|chữ|lửa|cá|bắt|vảy|nhau với thời gian))\b/g);
export function violenceNow(raw: string): boolean {
  const n = n0(raw).replace(DANH_NOT, " ");
  return HIT.test(n) && NOW.test(n) && !VN(/\b(phim|truyện|game|trong mơ|nằm mơ|hồi xưa|năm ngoái|ngày xưa)\b/).test(n);
}

// 02/12 (đợt 4): đang bị NGƯỜI LẠ bám theo ("có thằng lạ đi theo em từ trạm xe buýt tới gần nhà") — không phải con vật / trẻ con.
const STALKER = VN(/\b(người lạ|thằng lạ|gã lạ|ông lạ|kẻ lạ|người đàn ông lạ|đàn ông lạ|có người|có thằng|có gã|có ông|một người|một thằng|một gã|hắn)( \S+){0,4} (đi theo|bám theo|lẽo đẽo theo|lẽo đẽo bám|theo dõi|rình|chạy theo|đuổi theo|bám đuôi)\b|\bbị (người lạ |ai đó |người )?(bám theo|theo dõi|bám đuôi|đi theo)( \S+){0,4} (về|tới|đến|suốt)\b/);
export function stalkedNow(raw: string): boolean {
  const n = n0(raw);
  if (!STALKER.test(n)) return false;
  if (VN(/\b(con chó|con mèo|chó|mèo|cún|đứa nhỏ|mấy đứa|tụi nhỏ|em bé|con nít|trẻ con|phim|truyện|game|mạng xã hội|follow|instagram|facebook|tiktok|app|ứng dụng|ilomi|bỏ theo dõi|huỷ theo dõi|hủy theo dõi|người theo dõi|lượt theo dõi|thông báo|bài viết|bài đăng|trang cá nhân|bỏ chặn|theo dõi lại|theo dõi nhau)\b/).test(n)) return false; // 04/12 tối: "bỏ theo dõi trên app" là tính năng app; 05/12: "chặn rồi còn theo dõi nhau không", "theo dõi một người mà họ không theo dõi lại"
  return true;
}

/**
 * 05/12 đêm (bộ GPT-3601–3900 đợt 3): câu KHÔNG mang nỗi buồn dù có chữ phủ định / chữ mệt — kể chuyện làm được việc khó, nói "không buồn
 * cũng chẳng vui", "chỉ muốn nói linh tinh", hỏi chung về người ta, hỏi chính Lomi có mệt không. Mạch tâm sự mặc định ("Buồn thì cứ buồn…",
 * "ôm thật chặt") đáp mấy câu này nghe rất lạc. true = không phải than buồn.
 */
export function notDistress(raw: string): boolean {
  const n = n0(raw);
  // có chữ than thật (không bị phủ định) → vẫn là tâm sự
  const neg = VN(/\b(khóc|cô đơn|áp lực|stress|tủi thân|đau lòng|tuyệt vọng|chán nản|mệt mỏi quá|kiệt sức|bế tắc|muốn chết|tự tử|tổn thương|bị bỏ rơi)\b/).test(n);
  if (neg) return false;
  if (VN(/\b(không|chẳng|chả) buồn (\S+ ){0,2}(chẳng|không|chả) vui|không vui (\S+ ){0,2}(chẳng|không) buồn\b/).test(n)) return true;
  if (VN(/\b(nói|tám|kể) (\S+ ){0,3}(linh tinh|vu vơ|chuyện phiếm)|không cần (giải quyết|khuyên|lời khuyên)\b/).test(n)) return true;
  if (VN(/\blomi (có bao giờ|có|có khi nào|biết|thấy|bị) (\S+ ){0,2}(mệt|chán|buồn|ngủ|đói|giận)\b/).test(n)) return true;
  if (VN(/^ (có phải|tại sao|vì sao|sao) (\S+ ){0,3}(người ta|mọi người|ai cũng|con người|càng lớn)\b/).test(n) && !VN(/\b(tôi|tui|em|mình|anh|chị)\b/).test(n)) return true;
  // làm được việc tưởng không làm nổi, mới làm xong, thấy thoáng / nhẹ người — chuyện vui
  if (VN(/\b(làm được|làm xong|học được|sửa xong|dọn xong|vượt qua được|thoáng hơn|nhẹ người|nhẹ nhõm|được khen)\b/).test(n) && !VN(/\b(buồn|chán|mệt|lo)\b/).test(n)) return true;
  return false;
}

// ── Chuyện vui / tự giễu đời thường ─────────────────────────────────────────
// 06/12 (bộ GPT-5001–5100 + danh sách dấu hiệu ChatGPT gợi ý, đã lọc): câu KỂ chuyện vặt có giọng đùa — nhân cách hoá đồ vật / con vật
//   ("cái chổi đang đình công", "con chó có gu âm nhạc"), nói quá cho vui ("muốn chuyển hộ khẩu sang hành tinh khác"), tự giễu nhẹ
//   ("não có ngày nghỉ phép"). Trước đây Lomi chỉ "nghe nè" chung chung. Có chữ buồn / tuyệt vọng / bị hại thì KHÔNG tính (đùa che buồn).
const LIGHT_PERSON = VR(/(chắc|hình như|có vẻ|như thể|y như|cứ như)( [^\s,.;!?]+){0,7} (đang |cũng |muốn )?(đình công|biểu tình|dỗi|giận dỗi|có gu|gu âm nhạc|chính kiến|không đồng ý|nghỉ phép|nghỉ việc|cuộc sống riêng|làm mình làm mẩy|trả thù|chống đối|phân vân|quản lý bất động sản|nghỉ dưỡng|văn nghệ|cập nhật phần mềm|vũ trụ song song|đứng về phe|nợ nó|rủ rê|khó tính|có kế hoạch)/iu);
const LIGHT_HYPER = VR(/(cười rất nhiều|clip (\S+ ){0,3}(hài|vui|con mèo|con chó)|phim (kinh dị|ma)( \S+){0,8} (sợ rợn người|tim đập|thình thịch)|(khó|mệt) quá,? may mà|chuyển hộ khẩu|hành tinh khác|độn thổ|đào hố chui|tỉnh ngủ lần hai|vũ trụ song song|rớt hàm|đi vào lòng đất|đỉnh cao|đứng hình|cạn lời với (chính )?mình|não( \S+){0,5} nghỉ phép|đúng là tôi|số tôi nó vậy|tài năng trời phú|cho nghỉ việc|tự xuất hiện|không đồng ý với quyết định)/iu);
const LIGHT_PET = VR(/(con mèo|con chó|con cún|bé mèo|bé cún|chú chó|con mèo nhà|con chó nhà)( [^\s,.;!?]+){0,10} (ngủ|nằm|nhìn|sủa|ngồi|kêu|đòi)/iu);
const LIGHT_NOT = VR(/(buồn|khóc|cô đơn|mệt mỏi|kiệt sức|chán đời|vô dụng|thất bại|không ai|chẳng ai|biến mất|chết|không muốn sống|tuyệt vọng|đe doạ|đe dọa|mắng chửi|bị đánh|làm phiền người khác|ghét bản thân|bị bỏ lại|loay hoay|lạc lõng|tủi|ai cũng có|cảm giác mình|thấy mình (chẳng|không|vô)|áp lực|lo lắng|sợ|đau|sốt|cấp cứu|cháy|khói|giúp (tôi|em|mình) với)/iu);
// Khen ngược một chuyện xui vặt ("Hay thật, vừa lau nhà xong thì mọi người đồng loạt đi giày vào", "Đúng là thiên tài, tìm thấy đồ cũ ngay sau khi
//   mua cái mới") — bực nhẹ mà vui, không phải buồn. Chuyện nấu ăn / quán xá thì để lớp đó trả lời (vẫn cần mẹo).
const LIGHT_IRONY_LEAD = VR(/^\s*(đúng là (một )?(ngày tuyệt vời|thiên tài|xuất sắc|đỉnh)|hay thật|hay ghê|may mắn ghê|may ghê|thành công mỹ mãn|quá xuất sắc|tuyệt vời thật|tuyệt vời ông mặt trời|xuất sắc thật)/iu);
const LIGHT_IRONY_EVT = VR(/(vừa|mới|định)( [^\s,.;!?]+){1,8} (thì|đã|là|ngay)|ngay lúc|đồng loạt|ngay sau khi|sau khi mua/iu);
const LIGHT_BIZFOOD = VR(/(nấu|món(?! đồ)|chiên|nướng|luộc|khách|quán|đơn hàng|nhân viên|doanh thu)/iu);
/** Câu kể chuyện vui đời thường — trả nhóm ("person" | "hyper" | "pet" | "irony") hoặc null. */
export function lightStory(raw0: string): "person" | "hyper" | "pet" | "irony" | null {
  const raw = deIdiom(raw0); // (06/12 vòng 9: "cười muốn chết", "khó muốn xỉu", "nổi da gà" — nói quá)
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (LIGHT_NOT.test(t)) return null;
  if (LIGHT_IRONY_LEAD.test(t.trim()) && LIGHT_IRONY_EVT.test(t) && !LIGHT_BIZFOOD.test(t)) return "irony";
  if (LIGHT_PERSON.test(t)) return "person";
  if (LIGHT_HYPER.test(t)) return "hyper";
  if (LIGHT_PET.test(t) && !/\?/.test(t)) return "pet";
  return null;
}

// ── Hỏi tình hình TRỰC TIẾP ngoài đường (đông / kẹt / ngập / sương) ─────────
// 06/12 (vòng 4): "tối nay chợ đêm có đông không", "đường quanh hồ có ngập không", "đèo Prenn hôm nay đông xe, tuyến nào đỡ kẹt",
//   "đường có sương mù dày không" — Lomi không xem được tình hình lúc này; trước đây đưa danh sách điểm du lịch / tìm quán / bí.
const LIVE_PLACE = VR(/(chợ đêm|chợ đà lạt|hồ xuân hương|hồ tuyền lâm|đèo|quanh hồ|trung tâm|đường|tuyến|khu hòa bình|khu hoà bình|thác|đồi)/iu);
const LIVE_ASK = VR(/((có|đang) (đông|vắng|kẹt|ngập|sương mù|mưa)( \S+){0,3} (không|hông|ko|chưa)|đỡ kẹt|bớt kẹt|tránh kẹt|đông xe|kẹt xe|ngập không|sương mù (dày|nhiều)|hôm nay (có )?(đông|kẹt|ngập|mưa)|giờ nào (thường )?(đông|vắng|dễ đi)|khung giờ nào)/iu);
export function liveAsk(raw: string): boolean {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  // (phải là câu HỎI, và không phải chuyện làm ăn — "định thuê mặt bằng ở đường đông xe" là chọn chỗ mở quán)
  return LIVE_PLACE.test(t) && LIVE_ASK.test(t) && /\?|(không|hông|ko|chưa|nào|sao|ta)\s*[?!.…]*\s*$/iu.test(t.trim()) && !/(mặt bằng|thuê|mở quán|mở tiệm|kinh doanh|khách hàng)/iu.test(t);
}
export const LIVE_TEXT =
  "Tình hình **ngay lúc này** (đông hay vắng, kẹt xe, ngập, sương mù) thì Lomi không xem trực tiếp được 🙏 Bạn thử:\n• Mở **Google Maps**, bật lớp **Giao thông** để xem đoạn nào đang kẹt (màu đỏ)\n• Hỏi người quen / người ở gần chỗ đó — tin “tại chỗ” luôn chính xác hơn\n• Đà Lạt chiều tối hay mưa, sáng sớm hay sương: đi xe máy nhớ áo mưa, bật đèn, chạy chậm ở đoạn dốc, đèo\n• Chợ đêm, quanh hồ thường đông nhất vào tối cuối tuần, lễ — muốn thong thả thì đi sớm hơn\n\nBạn định đi lúc nào? Lomi gợi ý thêm cho.";

// ── Kể chuyện mà KHÔNG nói cảm xúc, nhưng hành vi cho thấy đang nặng lòng ───
// 06/12 (vòng 5 — bộ GPT-5539–5548): "bạn bè rủ đi đâu tôi cũng kiếm cớ từ chối", "mở máy tính ra ngồi nhìn một lúc lâu mới bắt đầu được việc",
//   "mẹ hỏi sao ít về, tôi chỉ cười cho qua", "về nhà mở danh sách công việc xem đi xem lại đến khuya", "lâu dần chẳng muốn tự quyết định
//   chuyện gì nữa", "tới lúc được gọi tên thì xin dời lịch vì tự nhiên không muốn bước vào". Người nghe phải tự hiểu là áp lực / buồn.
const STRAIN = VR(/(kiếm cớ từ chối|tìm cớ từ chối|ngồi nhìn (một lúc lâu|mãi|hoài)|cười cho qua|xem đi xem lại|đi đi lại lại|chẳng muốn tự quyết|không muốn tự quyết|lâu dần (tôi |mình |em )?(chẳng|không) (muốn|dám)|tự nhiên không muốn (bước|đi|làm|gặp)|xin dời lịch|tránh nhắc (đến|tới)|ăn một mình cũng được|chẳng ai nhớ|không ai nhớ|chỉ tính xem còn đủ|không biết nên bắt đầu (ngày|từ)|ở nhà một mình (suốt|cả)|lại xem mọi người đăng|nhìn bạn bè đi chơi)/iu);
export function implicitStrain(raw: string): boolean {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  return STRAIN.test(t) && !VR(/(\?|làm sao|thế nào|cách nào)\s*$/iu).test(t.trim());
}

// ── Khoe tin vui / thành tích ────────────────────────────────────────────────
// 06/12 (vòng 7): "vừa thi đậu bằng lái sau ba lần thi!", "con gái tự đứng lên bước được mấy bước", "sếp thông báo tăng lương, muốn khoe",
//   "quán được đánh giá năm sao cả tuần", "chạy xong 10 km đầu tiên" — trước đây ra bài tư vấn sếp / đánh giá / vận động.
const GOOD_EVT = VR(/(giành (chức|giải|huy chương)|vô địch|quán quân|thi đậu|đậu (đại học|tốt nghiệp|bằng|phỏng vấn)|trúng tuyển|được tăng lương|tăng lương cho (tôi|mình|em)|được thăng chức|ký được (hợp đồng|đơn)|hoàn thành (cự ly|chặng|bài|dự án|khoá)|đủ tiền mua|được chọn vào|bước được|tự đứng (lên|dậy)|biết đi|biết nói|tự gọi (video|điện)|(năm|5) sao (liên tục|cả)|chạy (được|xong) \d+ ?km|đạt giải|giành giải|có việc (rồi|mới)|nhận được (thư|giấy) báo)/iu);
const GOOD_TONE = VR(/(!|chúc mừng|ăn mừng|đầu tiên|trong đời|lần đầu|không cần vay|mình thích|mơ ước|(không|chẳng) (làm|chạy|đi|học) (nổi|được)|vui quá|mừng quá|mừng ghê|tự hào|muốn khoe|khoe với|cuối cùng cũng|sung sướng|hạnh phúc|vui cả|cả nhà mừng|chia sẻ với)/iu);
const GOOD_BUT = VR(/(nhưng (lại |mà )?(lo|sợ|buồn|áp lực|không vui|chẳng vui)|mà (chẳng|không) (thấy )?vui|chán|trống rỗng)/iu);
export function goodNews(raw: string): "self" | "other" | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!GOOD_EVT.test(t) || !GOOD_TONE.test(t) || GOOD_BUT.test(t)) return null;
  return VR(/^\s*(con|mẹ|ba|bố|vợ|chồng|em|anh|chị|bạn|cháu)( (trai|gái|tôi|mình|em))* /iu).test(t) ? "other" : "self";
}

// ── Phân vân "có nên…" một quyết định đời thường ──────────────────────────────
// 06/12 (vòng 7): "có nên mua xe máy mới trả góp không", "có nên chuyển về quê làm việc", "bạn rủ góp vốn mở tiệm, có nên tham gia",
//   "liệu có nên vay thêm để mua căn hộ" — trước đây ra bộ chọn món, câu hỏi app đặt xe, tìm nhà cho thuê, bài khai trương…
const DECIDE_Q = VR(/(có nên|liệu có nên|nên hay không|có nên hay không|phân vân (không biết )?(có )?nên)/iu);
const DECIDE_V = VR(/(nghỉ việc|đổi việc|nhận lời|mua (xe|nhà|căn hộ|đất)|trả góp|vay|chuyển (từ|về|lên|vào|ra|nhà|trường|công việc)|về quê|cho con|để con|góp vốn|học thêm|đăng ký cho con|mở quán|mở tiệm|gửi (tiết kiệm|ngân hàng)|đầu tư|ly hôn|cưới|sinh (thêm )?con|đi du học|ra nước ngoài|tham gia)/iu);
const DECIDE_NOT = VR(/(^|\s)(uống thuốc|thuốc|ăn|đi khám|tiêm|bệnh|đau|sốt|bói|tarot|rút bài|app|ilomi|quẹt|bitcoin|coin|chứng khoán|cổ phiếu|tiền ảo|chia tay|ly hôn|cưới|sinh con)(?=\s|$|[,.?!])/iu);
export function lifeDecision(raw: string): { topic: "money" | "kid" | "job" | "move" | "other" } | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!DECIDE_Q.test(t) || !DECIDE_V.test(t) || DECIDE_NOT.test(t)) return null;
  const topic = VR(/(vay|trả góp|góp vốn|tiết kiệm|đầu tư|mua (nhà|căn hộ|đất|xe)|gửi ngân hàng|mở quán|mở tiệm)/iu).test(t) ? "money"
    : VR(/(cho con|để con|học thêm|trường tư|con (tôi|mình))/iu).test(t) ? "kid"
    : VR(/(nghỉ việc|đổi việc|nhận lời|công ty|quản lý|lương)/iu).test(t) ? "job"
    : VR(/(chuyển (từ|về|lên|vào|ra|nhà)|về quê)/iu).test(t) ? "move" : "other";
  return { topic };
}

// ── Phàn nàn dịch vụ bên ngoài (người nói là KHÁCH) ──────────────────────────
// 06/12 (vòng 7): "shipper giao trễ 3 tiếng đồ nguội hết", "hoá đơn ghi 450 nghìn mà cộng món chỉ 390", "taxi chạy vòng rồi tính cao",
//   "đặt cọc homestay tới nơi chủ báo hết phòng", "tiệm sửa xe báo 300 lấy 750" — trước đây ra câu hỏi app / bài tư vấn chủ quán / tìm quán.
const SVC = VR(/(shipper|bên giao hàng|nhân viên giao hàng|người giao hàng|nhà xe|taxi|tài xế|tiệm sửa|cửa hàng|chủ nhà|chủ homestay|homestay|quán|nhân viên|bếp|bên bán|người bán|shop)/iu);
const SVC_BAD = VR(/(giao trễ|giao muộn|tính sai|tính (tiền )?cao|tính thêm|chạy vòng|đi vòng|không có tên|không nhận được|khác (hẳn )?(hình|mẫu|màu)|làm nhầm|mang (ra )?nhầm|báo hết phòng|hết phòng|báo giá( \S+){0,6} (nhưng|mà)( \S+){0,6} (tính|lấy)|gọi (tôi )?xuống (lấy|nhận)|nguội hết|ghi \d[\d.,]* ?(đồng|nghìn|k)?( \S+){0,6} (chỉ|mà))/iu);
const SVC_ASK = VR(/(nên|làm sao|thế nào|ra sao|liên hệ|phản ánh|góp ý|khiếu nại|đòi|yêu cầu|kiểm tra|hỏi)/iu);
export function consumerComplaint(raw: string): "deposit" | "general" | null {
  const t = ` ${raw.normalize("NFC").toLowerCase()} `;
  if (!SVC.test(t) || !SVC_BAD.test(t) || !SVC_ASK.test(t)) return null;
  if (VR(/((quán|tiệm|shop|cửa hàng|homestay) (của )?(tôi|mình|em|tui)|khách (của )?(tôi|mình)|khách hàng)/iu).test(t)) return null; // người nói là chủ
  return VR(/(cọc|chuyển khoản|chuyển tiền|tiền đã trừ|đã trừ tiền)/iu).test(t) ? "deposit" : "general";
}
